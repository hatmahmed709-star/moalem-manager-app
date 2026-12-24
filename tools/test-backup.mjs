import fs from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";
import path from "node:path";
import { webcrypto } from "node:crypto";
import { fileURLToPath } from "node:url";

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const app=fs.readFileSync(path.join(root,"app.js"),"utf8");
const android=fs.readFileSync(path.join(root,"android/app/src/main/java/com/alkadisiya/moalem/MainActivity.java"),"utf8");

function extractDeclaration(source, marker) {
  let start=source.indexOf(marker);
  assert.notEqual(start,-1,"Missing declaration: "+marker);
  if (source.slice(Math.max(0,start-6),start)==="async ") start-=6;
  const paramsOpen=source.indexOf("(",start);
  assert.notEqual(paramsOpen,-1,"Missing parameter list: "+marker);
  let paramsDepth=0,paramsString="",paramsEscaped=false,paramsClose=-1;
  for(let i=paramsOpen;i<source.length;i++){
    const c=source[i];
    if(paramsString){if(paramsEscaped)paramsEscaped=false;else if(c==="\\\\")paramsEscaped=true;else if(c===paramsString)paramsString="";continue;}
    if(c==="'"||c==='"'||c==="\\x60"){paramsString=c;continue;}
    if(c==="(")paramsDepth++;
    if(c===")"&&--paramsDepth===0){paramsClose=i;break;}
  }
  assert.notEqual(paramsClose,-1,"Unclosed parameter list: "+marker);
  const open=source.indexOf("{",paramsClose+1);
  assert.notEqual(open,-1,"Missing function body: "+marker);
  let depth=0,inString="",escaped=false;
  for(let i=open;i<source.length;i++){
    const c=source[i];
    if(inString){if(escaped)escaped=false;else if(c==="\\\\")escaped=true;else if(c===inString)inString="";continue;}
    if(c==="'"||c==='"'||c==="\x60"){inString=c;continue;}
    if(c==="{")depth++;
    if(c==="}"&&--depth===0)return source.slice(start,i+1);
  }
  throw new Error("Unclosed declaration: "+marker);
}
function extractConstObject(source,name){
  const marker="const "+name+" =";
  const start=source.indexOf(marker);
  assert.notEqual(start,-1,"Missing constant "+name);
  const open=source.indexOf("{",start);
  let depth=0,inString="",escaped=false;
  for(let i=open;i<source.length;i++){
    const c=source[i];
    if(inString){if(escaped)escaped=false;else if(c==="\\\\")escaped=true;else if(c===inString)inString="";continue;}
    if(c==="'"||c==='"'||c==="\x60"){inString=c;continue;}
    if(c==="{")depth++;
    if(c==="}"&&--depth===0)return source.slice(start,i+1)+";";
  }
  throw new Error("Unclosed constant "+name);
}
const declarations=[
  extractConstObject(app,"DEFAULT_STATE"),
  ...["bytesToBase64","base64ToBytes","backupKey","createPlainBackupPayload","createEncryptedBackupPayload","validateBackupState","extractBackupState","mergeRestoredState","stableStateStringify"].map(name=>extractDeclaration(app,"function "+name))
];
const sandbox={structuredClone,crypto:webcrypto,TextEncoder,TextDecoder,btoa,atob,DEFAULT_STATE:undefined,state:{settings:{telegramBotToken:"KEEP-ME",geminiApiKey:"KEEP-API"},security:{pin:"never-export"}},Object,Array,Error};
vm.createContext(sandbox);
vm.runInContext(declarations[0],sandbox);
vm.runInContext("globalThis.__DEFAULT_STATE = DEFAULT_STATE;",sandbox);
vm.runInContext(declarations.slice(1).join("\n"),sandbox);

const saveSandbox={nativeSaveResolver:null,nativeSaveTimeout:null,window:{Android:{saveTextFile(filename,content){saveSandbox.nativeCalls.push({filename,content});}}},nativeCalls:[],timeoutCallback:null,timeoutDelay:0,timeoutCleared:false,setTimeout(callback,delay){saveSandbox.timeoutCallback=callback;saveSandbox.timeoutDelay=delay;return 1;},clearTimeout(id){saveSandbox.timeoutCleared=id===1;},toast(message){saveSandbox.lastToast=message;},console};
vm.createContext(saveSandbox);
vm.runInContext(extractDeclaration(app,"function saveNativeTextFile"),saveSandbox);
vm.runInContext("window.__backupSaveResult=success=>{if(nativeSaveResolver){const finish=nativeSaveResolver;nativeSaveResolver=null;finish(!!success);}};",saveSandbox);
const firstSave=vm.runInContext('saveNativeTextFile("first.json","first-content")',saveSandbox);
const secondSave=await vm.runInContext('saveNativeTextFile("second.json","second-content")',saveSandbox);
assert.equal(secondSave,false,"A concurrent backup save must be rejected");
assert.equal(saveSandbox.nativeCalls.length,1,"Only one native save request may be in flight");
assert.equal(saveSandbox.nativeCalls[0].filename,"first.json","The first save request must remain intact");
assert.equal(typeof saveSandbox.nativeSaveResolver,"function","Rejecting a duplicate must not clear the first resolver");
vm.runInContext('window.__backupSaveResult(true)',saveSandbox);
assert.equal(await firstSave,true,"The first native save must resolve from its own callback");
assert.equal(saveSandbox.nativeSaveResolver,null,"The completed save resolver must be cleared");
assert.equal(saveSandbox.timeoutCleared,true,"A completed native save must clear its timeout");
const timedSave=vm.runInContext('saveNativeTextFile("timeout.json","timeout-content")',saveSandbox);
assert.equal(saveSandbox.timeoutDelay,60000,"Native save must have a bounded timeout");
saveSandbox.timeoutCallback();
assert.equal(await timedSave,false,"A native save without callback must fail after timeout");
assert.equal(typeof saveSandbox.nativeSaveResolver,"function","Timed-out Android picker must retain its lock until its late callback arrives");
assert.match(saveSandbox.lastToast,/تأخر رد نافذة الحفظ/,"Timeout must explain that native save completion is still pending");
const afterTimeoutDuplicate=await vm.runInContext('saveNativeTextFile("after-timeout.json","must-not-overlap")',saveSandbox);
assert.equal(afterTimeoutDuplicate,false,"A timed-out native picker must not permit a concurrent save");
vm.runInContext("window.__backupSaveResult(false)",saveSandbox);
assert.equal(saveSandbox.nativeSaveResolver,null,"A late Android callback must release the timed-out save lock");

const storageValues=new Map([["moalem_manager_v1","{broken-json-preserve-me"]]);
let failWrites=false;
const storageSandbox={
  structuredClone,
  DEFAULT_STATE:sandbox.__DEFAULT_STATE,
  activeDbKey:"moalem_manager_v1",
  activeSafetyKey:"moalem_manager_safety_v2",
  lastPersistedState:{},lastPersistedStateKey:"moalem_manager_v1",
  state:null,
  window:{},
  localStorage:{
    getItem:key=>storageValues.has(key)?storageValues.get(key):null,
    setItem:(key,value)=>{if(failWrites)throw new Error("quota-exceeded");storageValues.set(key,String(value));}
  },
  console:{error(){},warn(){}},
  Object,Array,Error,JSON,
  applySettings(){},refreshBadge(){},toast(message){storageSandbox.lastToast=message;}
};
storageSandbox.window=storageSandbox.window;
vm.createContext(storageSandbox);
vm.runInContext(extractConstObject(app,"DEFAULT_STATE"),storageSandbox);
vm.runInContext("globalThis.__DEFAULT_STATE = DEFAULT_STATE;",storageSandbox);
vm.runInContext(extractDeclaration(app,"function loadState"),storageSandbox);
vm.runInContext(extractDeclaration(app,"function persist"),storageSandbox);
const originalCorrupt=storageValues.get("moalem_manager_v1");
storageSandbox.state=storageSandbox.loadState();storageSandbox.lastPersistedState=structuredClone(storageSandbox.state);
assert.equal(storageSandbox.window.__moalemStorageRecoveryRequired,true,"Malformed stored JSON must enter recovery mode");
assert.equal(storageValues.get("moalem_manager_v1"),originalCorrupt,"Malformed source bytes must remain untouched");
assert.equal(storageSandbox.persist(),false,"Ordinary writes must be blocked during recovery");
assert.equal(storageValues.get("moalem_manager_v1"),originalCorrupt,"Blocked writes must not overwrite malformed source");
assert.match(storageSandbox.lastToast,/استعد نسخة احتياطية/,"Blocked writes must explain the recovery requirement");
storageSandbox.state={...structuredClone(storageSandbox.__DEFAULT_STATE),students:[{id:"restored-1",fullName:"تلميذ مستعاد"}]};
assert.equal(storageSandbox.persist({allowRecovery:true}),true,"Explicit verified recovery must permit the replacement write");
assert.equal(storageSandbox.window.__moalemStorageRecoveryRequired,false,"Successful recovery write must clear the recovery flag");
assert.equal(JSON.parse(storageValues.get("moalem_manager_v1")).students[0].id,"restored-1","Recovery must persist restored state");
storageSandbox.window.__moalemStorageRecoveryRequired=true;
storageSandbox.state={...storageSandbox.state,students:[{id:"not-written"}]};
failWrites=true;
assert.equal(storageSandbox.persist({allowRecovery:true}),false,"Storage quota failure must reject recovery persistence");
assert.equal(storageSandbox.window.__moalemStorageRecoveryRequired,true,"Failed recovery write must retain recovery mode");
failWrites=false;

// A successful localStorage write is the restore commit point. Failures in
// rendering, badge refresh, or cloud notification must not report rollback.
const durableValues=new Map();
const durableSandbox={
  structuredClone,DEFAULT_STATE:sandbox.__DEFAULT_STATE,activeDbKey:"restore-transaction",lastPersistedState:{},lastPersistedStateKey:"restore-transaction",
  state:{...structuredClone(sandbox.__DEFAULT_STATE),students:[{id:"before",fullName:"قبل"}],security:{pin:"legacy"}},
  window:{MoalemCloud:{markPending(){throw new Error("cloud-refresh-failed");}}},
  localStorage:{setItem(key,value){durableValues.set(key,String(value));},getItem(key){return durableValues.get(key)||null;}},
  applySettings(){throw new Error("ui-refresh-failed");},
  refreshBadge(){throw new Error("badge-refresh-failed");},
  console:{error(){},warn(){}},Object,Array,Error,JSON,
  uid:p=>p+"_durable",sanitizeAuditText:value=>String(value||"").slice(0,240),syncNativeBellSchedule(){throw new Error("native-refresh-failed");}
};
vm.createContext(durableSandbox);
vm.runInContext(extractConstObject(app,"DEFAULT_STATE"),durableSandbox);
vm.runInContext(extractDeclaration(app,"function persist"),durableSandbox);
vm.runInContext(extractDeclaration(app,"function mergeRestoredState"),durableSandbox);
vm.runInContext(extractDeclaration(app,"function commitImportedBackup"),durableSandbox);
const importedForDurableCommit={...structuredClone(sandbox.__DEFAULT_STATE),students:[{id:"after",fullName:"بعد"}]};
assert.equal(durableSandbox.commitImportedBackup(importedForDurableCommit,"durable.json"),true,"Post-write UI/cloud errors must not convert a committed restore into failure");
assert.equal(durableSandbox.state.students[0].id,"after","In-memory state must retain the committed restore");
assert.equal(JSON.parse(durableValues.get("restore-transaction")).students[0].id,"after","Local storage must contain the same committed restore");
assert.equal(durableSandbox.state.operations[0].action,"استعادة نسخة احتياطية","Audit entry must be committed with restored data");

// If the actual storage write fails, the old in-memory state and stored bytes
// must remain unchanged and no native notification refresh may run.
const failedValues=new Map([["restore-transaction",JSON.stringify({sentinel:"original"})]]);
const failedSandbox={
  structuredClone,DEFAULT_STATE:sandbox.__DEFAULT_STATE,activeDbKey:"restore-transaction",lastPersistedState:{},lastPersistedStateKey:"restore-transaction",
  state:{...structuredClone(sandbox.__DEFAULT_STATE),students:[{id:"before-fail"}],operations:[]},
  window:{},localStorage:{setItem(){throw new Error("quota-exceeded");},getItem:key=>failedValues.get(key)},
  applySettings(){},refreshBadge(){},toast(){},console:{error(){},warn(){}},
  Object,Array,Error,JSON,uid:p=>p+"_failed",mergeRestoredState:sandbox.mergeRestoredState,
  syncNativeBellSchedule(){throw new Error("must-not-run");}
};
vm.createContext(failedSandbox);
vm.runInContext(extractDeclaration(app,"function persist"),failedSandbox);
vm.runInContext(extractDeclaration(app,"function commitImportedBackup"),failedSandbox);
const failedBefore=failedSandbox.state;
assert.equal(failedSandbox.commitImportedBackup(importedForDurableCommit,"failed.json"),false,"A real storage write failure must reject restore");
assert.equal(failedSandbox.state,failedBefore,"A failed storage write must preserve the previous in-memory state");
assert.equal(failedValues.get("restore-transaction"),JSON.stringify({sentinel:"original"}),"A failed storage write must preserve the previous stored bytes");

// Safety snapshot index: one malformed entry must not hide valid restore points.
const snapshotValues=new Map();
const snapshotSandbox={
  activeSafetyKey:"safety-index",state:{...structuredClone(sandbox.__DEFAULT_STATE),students:[{id:"new-state"}]},
  localStorage:{getItem:key=>snapshotValues.has(key)?snapshotValues.get(key):null,setItem:(key,value)=>snapshotValues.set(key,String(value))},
  structuredClone,uid:(prefix)=>prefix+"_"+Math.random().toString(36).slice(2),
  activeAccountId:"account-A",activeDbKey:"db-account-A",activeSafetyKey:"safety-index",
  console:{error(){},warn(){}},Object,Array,Error,JSON,Date,Math,String
};
vm.createContext(snapshotSandbox);
vm.runInContext(extractDeclaration(app,"function stableStateStringify"),snapshotSandbox);
vm.runInContext(extractDeclaration(app,"function safetySnapshotChecksum"),snapshotSandbox);
vm.runInContext(extractDeclaration(app,"function safetySnapshotEntryIsValid"),snapshotSandbox);
vm.runInContext(extractDeclaration(app,"function readSafetySnapshotIndex"),snapshotSandbox);
vm.runInContext(extractDeclaration(app,"function safetySnapshot("),snapshotSandbox);
assert.equal(snapshotSandbox.readSafetySnapshotIndex().snapshots.length,0,"Missing safety index should be treated as empty");
const goodPoint={id:"good-1",at:"2026-12-20T10:00:00.000Z",reason:"سليمة",data:structuredClone(sandbox.__DEFAULT_STATE)};
const secondGoodPoint={id:"good-2",at:"2026-12-19T10:00:00.000Z",reason:"سليمة ثانية",data:structuredClone(sandbox.__DEFAULT_STATE)};
const badChecksumPoint={id:"bad-checksum",at:"2026-12-18T10:00:00.000Z",reason:"بصمة تالفة",data:structuredClone(sandbox.__DEFAULT_STATE),schemaVersion:1,checksum:"00000000"};
snapshotValues.set("safety-index",JSON.stringify([goodPoint,null,{id:"bad-shape",at:"not-a-date",data:{}},badChecksumPoint,secondGoodPoint]));
const partiallyDamaged=snapshotSandbox.readSafetySnapshotIndex();
assert.equal(partiallyDamaged.snapshots.length,2,"Valid snapshots must remain accessible beside malformed entries");
assert.equal(partiallyDamaged.corruptCount,3,"Malformed and checksum-invalid entries must be counted and isolated");
assert.equal(snapshotSandbox.safetySnapshot("نقطة اختبار"),true,"A valid JSON index with isolated corrupt entries should still accept a new snapshot");
const afterSnapshotWrite=JSON.parse(snapshotValues.get("safety-index"));
assert.equal(afterSnapshotWrite.length,3,"Safety snapshot index must contain only valid points and the new point");
assert.equal(afterSnapshotWrite[0].schemaVersion,1,"New safety points must carry a supported schema version");
assert.equal(afterSnapshotWrite[1].id,"good-1","Newest valid previous point must survive rotation");
assert.equal(afterSnapshotWrite[2].id,"good-2","Second newest valid previous point must survive rotation");
const quarantinedEntries=JSON.parse(snapshotValues.get("safety-index_corrupt"));
assert.equal(quarantinedEntries.length,3,"Malformed raw entries and checksum-invalid snapshots must be preserved in the quarantine store");
assert.equal(quarantinedEntries[0],null,"Null malformed entries must remain recoverable in quarantine");
assert.equal(snapshotSandbox.readSafetySnapshotIndex().corruptCount,3,"Quarantined entries must remain visible in the corruption count");

// Keep the five newest valid points even when corrupt entries are mixed in.
const sixValid=Array.from({length:6},(_,i)=>({id:"valid-"+i,at:new Date(Date.UTC(2026,11,20-i)).toISOString(),reason:"سليمة",data:structuredClone(sandbox.__DEFAULT_STATE)}));
snapshotValues.set("safety-index",JSON.stringify([...sixValid,null,{id:"broken",at:"bad-date",data:{}}]));
assert.equal(snapshotSandbox.safetySnapshot("تدوير مع نسخ تالفة"),true,"Rotation should succeed after safely quarantining malformed entries");
const retainedFive=JSON.parse(snapshotValues.get("safety-index"));
assert.equal(retainedFive.length,5,"Exactly five valid safety points should remain after rotation");
assert.ok(retainedFive[0].id.startsWith("safe_"),"The new point must be first in the rotated index");
assert.deepEqual(retainedFive.slice(1).map(item=>item.id),["valid-0","valid-1","valid-2","valid-3"],"The newest five valid points must be retained in descending recency order");
assert.equal(JSON.parse(snapshotValues.get("safety-index_corrupt")).length,4,"Malformed entries must be preserved without duplicating previously quarantined values");

// Duplicate IDs are ambiguous: neither entry is restorable, and both are retained in quarantine.
const duplicateA={...retainedFive[1],id:"duplicate-snapshot-id",reason:"نسخة مكررة أ"};
const duplicateB={...retainedFive[2],id:"duplicate-snapshot-id",reason:"نسخة مكررة ب"};
snapshotValues.set("safety-index",JSON.stringify([retainedFive[0],duplicateA,duplicateB,retainedFive[3]]));
const duplicateIndex=snapshotSandbox.readSafetySnapshotIndex();
assert.deepEqual(duplicateIndex.snapshots.map(item=>item.id),[retainedFive[0].id,retainedFive[3].id],"Duplicate IDs must be excluded while unique valid snapshots remain available");
assert.equal(duplicateIndex.corruptCount,6,"Both ambiguous entries and existing quarantined evidence must be counted");
assert.equal(snapshotSandbox.safetySnapshot("عزل معرفات نقاط الاستعادة المكررة"),true,"Rotation should preserve unique points and quarantine duplicate IDs");
const afterDuplicateRotation=JSON.parse(snapshotValues.get("safety-index"));
assert.equal(afterDuplicateRotation.length,3,"Rotation must keep the new point and the two unique valid previous points");
assert.ok(afterDuplicateRotation.every(item=>item.id!=="duplicate-snapshot-id"),"No ambiguous duplicate ID may remain restorable");
const duplicateQuarantine=JSON.parse(snapshotValues.get("safety-index_corrupt"));
assert.equal(duplicateQuarantine.length,6,"Both duplicate raw snapshots must be preserved in quarantine");
assert.equal(duplicateQuarantine.filter(item=>item?.id==="duplicate-snapshot-id").length,2,"Both colliding entries must remain distinguishable in quarantine");
assert.equal(snapshotSandbox.readSafetySnapshotIndex().snapshots.length,3,"The index should expose only unique, valid snapshots after rotation");

// An unreadable quarantine must stop rotation before modifying the valid index.
const beforeQuarantineFailure=snapshotValues.get("safety-index");
snapshotValues.set("safety-index_corrupt","{bad-quarantine");
assert.equal(snapshotSandbox.safetySnapshot("يجب عدم تجاوز الحجر التالف"),false,"An unreadable quarantine must block rotation");
assert.equal(snapshotValues.get("safety-index"),beforeQuarantineFailure,"A failed quarantine read must leave the valid snapshot index unchanged");
snapshotValues.delete("safety-index_corrupt");
// If the active account context changes while a snapshot is being prepared,
// the captured snapshot must not be written to either account's safety index.
const snapshotIndexBeforeContextSwitch=snapshotValues.get("safety-index");
const originalSnapshotState=snapshotSandbox.state;
const originalSnapshotAccount=snapshotSandbox.activeAccountId;
const originalSnapshotDbKey=snapshotSandbox.activeDbKey;
const originalSnapshotSafetyKey=snapshotSandbox.activeSafetyKey;
const originalReadSnapshotIndex=snapshotSandbox.readSafetySnapshotIndex;
snapshotSandbox.readSafetySnapshotIndex=()=>{snapshotSandbox.activeAccountId="account-B";snapshotSandbox.activeDbKey="db-account-B";snapshotSandbox.activeSafetyKey="safety-index-B";snapshotSandbox.state={...structuredClone(sandbox.__DEFAULT_STATE),students:[{id:"account-B-state"}]};return {unreadable:false,rawEntries:[]};};
assert.equal(snapshotSandbox.safetySnapshot("يجب رفض تبديل الحساب أثناء النسخ"),false,"Snapshot creation must abort if account context changes before write");
assert.equal(snapshotValues.get("safety-index"),snapshotIndexBeforeContextSwitch,"A context change must not write into the previously captured safety index");
assert.equal(snapshotValues.has("safety-index-B"),false,"A snapshot prepared for account A must never be written into account B's index");
snapshotSandbox.activeAccountId=originalSnapshotAccount;snapshotSandbox.activeDbKey=originalSnapshotDbKey;snapshotSandbox.activeSafetyKey=originalSnapshotSafetyKey;snapshotSandbox.state=originalSnapshotState;snapshotSandbox.readSafetySnapshotIndex=originalReadSnapshotIndex;
const wholeIndexCorrupt="{broken-snapshot-index";
snapshotValues.set("safety-index",wholeIndexCorrupt);
assert.equal(snapshotSandbox.readSafetySnapshotIndex().unreadable,true,"Malformed snapshot index JSON must be reported as unreadable");
assert.equal(snapshotSandbox.safetySnapshot("يجب ألا تكتب"),false,"Snapshot creation must stop rather than overwrite an unreadable index");
assert.equal(snapshotValues.get("safety-index"),wholeIndexCorrupt,"Unreadable snapshot index bytes must remain untouched");
assert.ok(app.includes("snapshotIndex.unreadable"),"Safety UI must disclose an unreadable snapshot index");
assert.ok(app.includes("snapshotIndex.corruptCount"),"Safety UI must disclose isolated corrupt snapshot entries");

// Account-scoped local storage and safety snapshots must never cross accounts.
const accountStore=new Map();
const accountHarness={
  DB_KEY:"moalem_manager_v1",SAFETY_KEY:"moalem_manager_safety_v2",LEGACY_OWNER_KEY:"moalem_manager_legacy_owner_v1",
  activeDbKey:"moalem_manager_v1",activeSafetyKey:"moalem_manager_safety_v2",activeAccountId:null,lastPersistedState:structuredClone(sandbox.__DEFAULT_STATE),lastPersistedStateKey:"moalem_manager_v1",
  state:structuredClone(sandbox.__DEFAULT_STATE),accountHadLocalData:false,
  localStorage:{getItem:key=>accountStore.has(key)?accountStore.get(key):null,setItem:(key,value)=>accountStore.set(key,String(value))},
  window:{MoalemCloud:{setActiveUserId(id){accountHarness.cloudAccountId=String(id);}}},
  loadState(key){const raw=accountStore.get(key);return raw?JSON.parse(raw):structuredClone(sandbox.__DEFAULT_STATE);},
  hasMeaningfulLocalData:()=>true,applySettings(){},automaticSnapshotLastError:"previous-account-error",structuredClone,uid:p=>p+"_account_test",
  console:{error(){},warn(){}},Object,Array,Date,JSON,Error
};
const accountAState={...structuredClone(sandbox.__DEFAULT_STATE),students:[{id:"account-A-student",fullName:"تلميذ الحساب A"}]};
const accountBState={...structuredClone(sandbox.__DEFAULT_STATE),students:[{id:"account-B-student",fullName:"تلميذ الحساب B"}]};
accountStore.set("moalem_manager_v1_user_account-A",JSON.stringify(accountAState));
accountStore.set("moalem_manager_v1_user_account-B",JSON.stringify(accountBState));
const accountASnapshot={id:"A-snapshot",at:"2026-12-20T10:00:00.000Z",reason:"A",data:structuredClone(accountAState)};
const accountBSnapshot={id:"B-snapshot",at:"2026-12-20T11:00:00.000Z",reason:"B",data:structuredClone(accountBState)};
accountStore.set("moalem_manager_safety_v2_user_account-A",JSON.stringify([accountASnapshot]));
accountStore.set("moalem_manager_safety_v2_user_account-B",JSON.stringify([accountBSnapshot]));
vm.createContext(accountHarness);
vm.runInContext(extractDeclaration(app,"function activateAccount"),accountHarness);
vm.runInContext(extractDeclaration(app,"function stableStateStringify"),accountHarness);
vm.runInContext(extractDeclaration(app,"function safetySnapshotChecksum"),accountHarness);
vm.runInContext(extractDeclaration(app,"function safetySnapshotEntryIsValid"),accountHarness);
vm.runInContext(extractDeclaration(app,"function readSafetySnapshotIndex"),accountHarness);
vm.runInContext(extractDeclaration(app,"function safetySnapshot("),accountHarness);
accountHarness.activateAccount({id:"account-A"});
assert.equal(accountHarness.automaticSnapshotLastError,"","Switching accounts must clear the previous account's transient automatic-backup error");
assert.equal(accountHarness.activeDbKey,"moalem_manager_v1_user_account-A");
assert.equal(accountHarness.activeSafetyKey,"moalem_manager_safety_v2_user_account-A");
assert.equal(accountHarness.state.students[0].id,"account-A-student");
assert.equal(accountHarness.readSafetySnapshotIndex().snapshots[0].id,"A-snapshot");
assert.equal(accountHarness.safetySnapshot("نسخة للحساب A"),true);
const accountASnapshotsAfterWrite=JSON.parse(accountStore.get("moalem_manager_safety_v2_user_account-A"));
assert.equal(accountASnapshotsAfterWrite[0].reason,"نسخة للحساب A");
assert.equal(JSON.parse(accountStore.get("moalem_manager_safety_v2_user_account-B"))[0].id,"B-snapshot","Writing account A safety point must not modify account B");
accountHarness.activateAccount({id:"account-B"});
assert.equal(accountHarness.activeDbKey,"moalem_manager_v1_user_account-B");
assert.equal(accountHarness.activeSafetyKey,"moalem_manager_safety_v2_user_account-B");
assert.equal(accountHarness.state.students[0].id,"account-B-student");
assert.equal(accountHarness.readSafetySnapshotIndex().snapshots[0].id,"B-snapshot","Account B must see only its own safety snapshots");
assert.equal(accountHarness.safetySnapshot("نسخة للحساب B"),true);
assert.equal(JSON.parse(accountStore.get("moalem_manager_safety_v2_user_account-A"))[0].reason,"نسخة للحساب A","Writing account B safety point must not modify account A");
accountHarness.activateAccount({id:"account-A"});
assert.equal(accountHarness.state.students[0].id,"account-A-student","Switching back must restore account A local state");
assert.equal(accountHarness.readSafetySnapshotIndex().snapshots[0].reason,"نسخة للحساب A","Switching back must restore account A safety index");
// A second device starts with no local safety index even when the same cloud account signs in.
const secondDeviceStore=new Map([["moalem_manager_v1_user_account-A",JSON.stringify(accountAState)]]);
const secondDeviceHarness={...accountHarness,activeDbKey:"moalem_manager_v1",activeSafetyKey:"moalem_manager_safety_v2",activeAccountId:null,localStorage:{getItem:key=>secondDeviceStore.has(key)?secondDeviceStore.get(key):null,setItem:(key,value)=>secondDeviceStore.set(key,String(value))},window:{MoalemCloud:{setActiveUserId(){}}},loadState(key){const raw=secondDeviceStore.get(key);return raw?JSON.parse(raw):structuredClone(sandbox.__DEFAULT_STATE);},hasMeaningfulLocalData:()=>true};
vm.createContext(secondDeviceHarness);
vm.runInContext(extractDeclaration(app,"function activateAccount"),secondDeviceHarness);
vm.runInContext(extractDeclaration(app,"function safetySnapshotChecksum"),secondDeviceHarness);
vm.runInContext(extractDeclaration(app,"function safetySnapshotEntryIsValid"),secondDeviceHarness);
vm.runInContext(extractDeclaration(app,"function readSafetySnapshotIndex"),secondDeviceHarness);
secondDeviceHarness.activateAccount({id:"account-A"});
assert.equal(secondDeviceHarness.state.students[0].id,"account-A-student","Cloud-synced account data can be loaded independently on another device");
assert.equal(secondDeviceHarness.readSafetySnapshotIndex().snapshots.length,0,"Local safety snapshots from another device must not be presented as available here");

// Signing out must detach all active storage handles from the previous account.
const signedOutStore=new Map([
  ["moalem_manager_v1_user_account-A",JSON.stringify(accountAState)],
  ["moalem_manager_safety_v2_user_account-A",JSON.stringify([accountASnapshot])],
  ["moalem_manager_v1",JSON.stringify({...structuredClone(sandbox.__DEFAULT_STATE),students:[{id:"legacy-owner-data"}]})]
]);
const signedOutHarness={
  DB_KEY:"moalem_manager_v1",SAFETY_KEY:"moalem_manager_safety_v2",
  activeAccountId:"account-A",accountEntryPromise:Promise.resolve(),activeDbKey:"moalem_manager_v1_user_account-A",activeSafetyKey:"moalem_manager_safety_v2_user_account-A",
  state:structuredClone(accountAState),lastPersistedState:structuredClone(accountAState),lastPersistedStateKey:"moalem_manager_v1_user_account-A",accountHadLocalData:true,automaticSnapshotLastError:"previous error",structuredClone,
  DEFAULT_STATE:structuredClone(sandbox.__DEFAULT_STATE),
  localStorage:{getItem:key=>signedOutStore.has(key)?signedOutStore.get(key):null,setItem:(key,value)=>signedOutStore.set(key,String(value))},
  loadState(key){const raw=signedOutStore.get(key);return raw?JSON.parse(raw):structuredClone(signedOutHarness.DEFAULT_STATE);},
  hasMeaningfulLocalData(value){return Array.isArray(value.students)&&value.students.length>0;}
};
vm.createContext(signedOutHarness);
vm.runInContext(extractDeclaration(app,"function resetSignedOutAccountContext"),signedOutHarness);
signedOutHarness.resetSignedOutAccountContext();
assert.equal(signedOutHarness.activeAccountId,null,"Sign-out must clear the active account ID");
assert.equal(signedOutHarness.accountEntryPromise,null,"Sign-out must release the previous account entry promise");
assert.equal(signedOutHarness.activeDbKey,"moalem_manager_v1_signed_out","Delayed saves after sign-out must use an isolated signed-out store");
assert.equal(signedOutHarness.activeSafetyKey,"moalem_manager_safety_v2_signed_out","Delayed safety snapshots after sign-out must use an isolated index");
assert.equal(signedOutHarness.state.students.length,0,"The previous account's in-memory student records must not remain active after sign-out");
assert.equal(signedOutHarness.accountHadLocalData,false,"Signed-out state must not inherit the previous account's local-data flag");
assert.equal(signedOutHarness.automaticSnapshotLastError,"","Previous account backup errors must not leak into the signed-out session");
signedOutStore.set(signedOutHarness.activeDbKey,JSON.stringify({students:[{id:"signed-out-write"}]}));
assert.equal(JSON.parse(signedOutStore.get("moalem_manager_v1_user_account-A")).students[0].id,"account-A-student","A delayed signed-out write must never overwrite the previous account's data");
assert.equal(JSON.parse(signedOutStore.get("moalem_manager_v1")).students[0].id,"legacy-owner-data","Sign-out must not expose or overwrite the legacy shared database");
assert.ok(app.includes("resetSignedOutAccountContext();"),"SIGNED_OUT auth events must reset the active account context");

const validWithLegacySecret={...structuredClone(storageSandbox.__DEFAULT_STATE),students:[{id:"valid-stored",fullName:"بيانات سليمة"}],security:{pin:"legacy"}};
const validRaw=JSON.stringify(validWithLegacySecret);
storageValues.set("moalem_manager_v1",validRaw);
failWrites=true;
const validDespiteSanitizationFailure=storageSandbox.loadState();
assert.equal(validDespiteSanitizationFailure.students[0].id,"valid-stored","Valid stored data must load even if legacy sanitization cannot write");
assert.equal(storageSandbox.window.__moalemStorageRecoveryRequired,false,"A failed legacy cleanup write must not falsely trigger corruption recovery");
assert.equal(storageValues.get("moalem_manager_v1"),validRaw,"Failed legacy cleanup must leave the original valid data untouched");
failWrites=false;
storageValues.set("moalem_manager_v1","");
const emptyRawState=storageSandbox.loadState();
assert.equal(storageSandbox.window.__moalemStorageRecoveryRequired,true,"An existing empty storage value must be treated as malformed, not as a fresh install");
assert.equal(storageValues.get("moalem_manager_v1"),"","Empty malformed storage must remain untouched");

const sample={...structuredClone(sandbox.__DEFAULT_STATE),settings:{...sandbox.__DEFAULT_STATE.settings,telegramBotToken:"secret-token",geminiApiKey:"secret-key"},students:[{id:"s1",fullName:"تلميذ تجريبي"}],classes:[{id:"c1",grade:"الأول"}],grades:[{id:"g1",studentId:"s1",score:8}],security:{pin:"123456"}};
const plain=sandbox.createPlainBackupPayload(sample,"2026-12-24T00:00:00.000Z");
assert.equal(plain.format,"moalem-json-backup");
assert.equal(plain.schemaVersion,1);
assert.equal(plain.ownerId,null,"An offline backup must explicitly identify that it has no signed-in owner");
assert.equal(plain.state.students.length,1);
assert.equal(Object.hasOwn(plain.state,"security"),false);
for(const key of ["telegramBotToken","geminiApiKey","backendPassword","serviceRoleKey"])assert.equal(Object.hasOwn(plain.state.settings,key),false,"Sensitive setting leaked: "+key);
assert.equal(sample.settings.telegramBotToken,"secret-token","Export must not mutate live state");

const encryptedState=sandbox.createEncryptedBackupPayload(sample);
const salt=webcrypto.getRandomValues(new Uint8Array(16)),iv=webcrypto.getRandomValues(new Uint8Array(12));
const key=await sandbox.backupKey("correct horse battery staple",salt);
const encryptedBytes=new Uint8Array(await webcrypto.subtle.encrypt({name:"AES-GCM",iv},key,new TextEncoder().encode(JSON.stringify(encryptedState))));
const decryptedPayload=JSON.parse(new TextDecoder().decode(await webcrypto.subtle.decrypt({name:"AES-GCM",iv},key,encryptedBytes)));
assert.equal(sandbox.extractBackupState(decryptedPayload).students[0].id,"s1","Versioned encrypted payload must validate after decryption");
const decrypted=await webcrypto.subtle.decrypt({name:"AES-GCM",iv},await sandbox.backupKey("correct horse battery staple",salt),encryptedBytes);
assert.deepEqual(sandbox.extractBackupState(JSON.parse(new TextDecoder().decode(decrypted))).students.map(x=>x.id),["s1"],"Encrypted backup must round-trip");
await assert.rejects(async()=>webcrypto.subtle.decrypt({name:"AES-GCM",iv},await sandbox.backupKey("wrong password",salt),encryptedBytes),{name:"OperationError"},"Wrong password must fail authentication");
const tampered=new Uint8Array(encryptedBytes);tampered[tampered.length-1]^=1;
await assert.rejects(async()=>webcrypto.subtle.decrypt({name:"AES-GCM",iv},await sandbox.backupKey("correct horse battery staple",salt),tampered),{name:"OperationError"},"Tampered ciphertext must fail authentication");
assert.equal(sandbox.base64ToBytes(sandbox.bytesToBase64(salt)).length,16,"Base64 salt encoding must round-trip");
assert.equal(encryptedState.format,"moalem-encrypted-payload");
assert.equal(encryptedState.schemaVersion,1);
assert.equal(encryptedState.ownerId,null,"Encrypted backups must preserve the account ownership metadata");
assert.equal(encryptedState.state.students[0].id,"s1");
assert.equal(Object.hasOwn(encryptedState.state,"security"),false);
assert.equal(Object.hasOwn(encryptedState.state.settings,"telegramBotToken"),false);
assert.equal(sandbox.extractBackupState(encryptedState).students[0].id,"s1");
assert.throws(()=>sandbox.extractBackupState({...encryptedState,schemaVersion:99}),/unsupported-version/);
assert.throws(()=>sandbox.base64ToBytes("%%%="),/invalid-base64/);
assert.throws(()=>sandbox.base64ToBytes("AA=A"),/invalid-base64/);
assert.equal(sandbox.base64ToBytes(sandbox.bytesToBase64(new Uint8Array([0,1,2,253,254,255]))).join(","),"0,1,2,253,254,255");

assert.equal(sandbox.validateBackupState(sample).students.length,1);
assert.throws(()=>sandbox.validateBackupState(null),/invalid-state/);
assert.throws(()=>sandbox.validateBackupState({settings:{},students:{}}),/invalid-state/);
assert.throws(()=>sandbox.validateBackupState({...sample,grades:{}}),/invalid-collection:grades/);
assert.throws(()=>sandbox.validateBackupState({...sample,students:[{id:"dup"},{id:"dup"}]}),/duplicate-id:students/);
assert.throws(()=>sandbox.validateBackupState({...sample,classes:[{id:"c1"},{id:"c1"}]}),/duplicate-id:classes/);
assert.throws(()=>sandbox.validateBackupState({...sample,subjects:[{id:"x"},{id:"x"}]}),/duplicate-id:subjects/);
assert.throws(()=>sandbox.validateBackupState({...sample,students:[null]}),/invalid-row:students/);
assert.throws(()=>sandbox.extractBackupState({format:"moalem-json-backup",schemaVersion:99,state:sample}),/unsupported-version/);
assert.throws(()=>sandbox.extractBackupState({format:"moalem-encrypted-v1"}),/encrypted-envelope-not-opened/);
assert.equal(sandbox.extractBackupState(plain).students[0].id,"s1");
assert.equal(sandbox.extractBackupState(sample).students[0].id,"s1","Legacy unwrapped encrypted payloads must remain importable");

const current={settings:{...sandbox.__DEFAULT_STATE.settings,telegramBotToken:"current-token",geminiApiKey:"current-api",backendPassword:"current-password",serviceRoleKey:"current-role"},security:{pin:"local"}};
const restored=sandbox.mergeRestoredState(sample,current);
assert.equal(restored.students[0].id,"s1");
assert.equal(restored.settings.telegramBotToken,"current-token");
assert.equal(restored.settings.geminiApiKey,"current-api");
assert.equal(restored.settings.backendPassword,"current-password");
assert.equal(restored.settings.serviceRoleKey,"current-role");
assert.equal(Object.hasOwn(restored,"security"),false);

for(const fragment of [
  'setType("application/json")',
  'Intent.ACTION_CREATE_DOCUMENT',
  'output.write(pendingFileContent.getBytes(StandardCharsets.UTF_8))',
  'pendingFileContent = null',
  'reportBackupSave(saved)',
  'window.__backupSaveResult('
])assert.ok(android.includes(fragment),"Android backup save bridge missing: "+fragment);
assert.ok(app.includes('file.size>50*1024*1024'),"Import size guard missing");
assert.ok(app.includes('parsed.iterations!==210000'),"Encrypted backup KDF policy guard missing");
assert.ok(app.includes('name:"AES-GCM"'),"AES-GCM encryption/decryption missing");
assert.ok(app.includes("window.__moalemStorageRecoveryRequired"),"Corrupted-storage recovery guard missing");
assert.ok(app.includes("persist({allowRecovery:recoveryMode})"),"Verified recovery write path missing");
assert.ok(app.includes("if(!recoveryMode && !await exportBackup(state))"),"Normal restore must require a successful safety export of the captured pre-restore state");
assert.ok(app.includes("تعذر قراءة التخزين الحالي"),"Recovery confirmation must disclose preserved corrupt data");
assert.ok(app.includes('PBKDF2-SHA256'),"PBKDF2 envelope marker missing");


const restoreIndexStore=new Map();
const restoreHarness={
  state:{...structuredClone(sandbox.__DEFAULT_STATE),students:[{id:"current",fullName:"الحالي"}],operations:[],settings:{...sandbox.__DEFAULT_STATE.settings,telegramBotToken:"keep-secret"}},
  activeAccountId:"account-A",activeDbKey:"db-account-A",activeSafetyKey:"restore-index",
  localStorage:{getItem:key=>restoreIndexStore.get(key)??null,setItem:(key,value)=>restoreIndexStore.set(key,String(value))},
  validateBackupState:sandbox.validateBackupState,mergeRestoredState:sandbox.mergeRestoredState,
  structuredClone,uid:p=>p+"_test",sanitizeAuditText:value=>String(value||"").slice(0,240),safetySnapshot:()=>true,confirm:()=>true,
  persist:()=>false,syncNativeBellSchedule(){},toast:message=>{restoreHarness.lastToast=message;},console,
  stableStateStringify:sandbox.stableStateStringify
};
vm.createContext(restoreHarness);
for(const marker of ["function stableStateStringify","function safetySnapshotChecksum","function safetySnapshotEntryIsValid","function readSafetySnapshotIndex","function restoreSafetySnapshot"])vm.runInContext(extractDeclaration(app,marker),restoreHarness);
const oldRestoreState=restoreHarness.state;
const snapshotData={...structuredClone(sandbox.__DEFAULT_STATE),students:[{id:"restored",fullName:"المستعاد"}]};
const snapshot={id:"snapshot-A",schemaVersion:1,ownerId:"account-A",reason:"اختبار",at:"2026-12-24T10:00:00.000Z",data:snapshotData};
snapshot.checksum=restoreHarness.safetySnapshotChecksum(snapshotData);
restoreIndexStore.set("restore-index",JSON.stringify([snapshot]));
assert.equal(restoreHarness.restoreSafetySnapshot(snapshot),false,"Failed persistence must reject internal snapshot restore");
assert.equal(restoreHarness.state,oldRestoreState,"Failed snapshot restore must roll back the in-memory state");
restoreHarness.persist=()=>true;
assert.equal(restoreHarness.restoreSafetySnapshot(snapshot),true,"A validated snapshot should restore when persistence succeeds");
assert.equal(restoreHarness.state.students[0].id,"restored");
assert.equal(restoreHarness.state.settings.telegramBotToken,"keep-secret","Snapshot restore must preserve current account secrets");
assert.equal(restoreHarness.state.operations[0].action,"استعادة نقطة أمان داخلية");

// Foreign-owner and checksum failures must be rejected before the safety pre-restore write.
const beforeForeignRestore=restoreHarness.state;
const foreignSnapshot={...snapshot,id:"foreign",ownerId:"account-B"};
foreignSnapshot.checksum=restoreHarness.safetySnapshotChecksum(foreignSnapshot.data);
restoreIndexStore.set("restore-index",JSON.stringify([foreignSnapshot]));
assert.equal(restoreHarness.restoreSafetySnapshot(foreignSnapshot),false,"A safety snapshot owned by another account must be rejected");
assert.equal(restoreHarness.state,beforeForeignRestore,"Foreign snapshot rejection must not mutate live state");
const corruptSnapshot={...snapshot,id:"corrupt",data:{...snapshotData,students:[{id:"tampered"}]}};
restoreIndexStore.set("restore-index",JSON.stringify([corruptSnapshot]));
assert.equal(restoreHarness.restoreSafetySnapshot(corruptSnapshot),false,"A snapshot with a mismatched integrity checksum must be rejected");
const staleSnapshot={...snapshot,id:"stale"};
restoreIndexStore.set("restore-index",JSON.stringify([snapshot]));
assert.equal(restoreHarness.restoreSafetySnapshot(staleSnapshot),false,"A snapshot reference absent from the active account index must be rejected");

// Legacy ownerless snapshots remain recoverable only after an explicit warning.
const legacySnapshot={id:"legacy-safe",reason:"قديمة",at:"2026-12-20T10:00:00.000Z",data:snapshotData};
restoreIndexStore.set("restore-index",JSON.stringify([legacySnapshot]));
let legacyWarning=false;restoreHarness.confirm=message=>{legacyWarning=message.includes("قديمة");return false;};
assert.equal(restoreHarness.restoreSafetySnapshot(legacySnapshot),false,"Declining the legacy ownership warning must stop restoration");
assert.equal(legacyWarning,true,"Legacy snapshots must display an explicit ownership warning");

const rolloverHarness={
  state:{...structuredClone(sandbox.__DEFAULT_STATE),settings:{...sandbox.__DEFAULT_STATE.settings,academicYear:"2026–2027"},classes:[{id:"c1",grade:"الأول"},{id:"c2",grade:"الثاني"}],students:[{id:"p1",classId:"c1",repeated:false},{id:"p2",classId:"c1",repeated:true}],schoolArchives:[],operations:[],notifications:[],schedule:{mon:1},scheduleHistory:[{id:"h1"}]},
  structuredClone,GRADES:["الأول","الثاني","الثالث","الرابع","الخامس","السادس"],
  byId:(rows,id)=>rows.find(x=>x.id===id),uid:p=>p+"_test",
  confirm:()=>true,safetySnapshot:()=>false,persist:()=>true,
  toast:message=>{rolloverHarness.lastToast=message;},console,syncNativeBellSchedule(){},renderSchoolYear(){}
};
vm.createContext(rolloverHarness);
vm.runInContext(extractDeclaration(app,"function rollAcademicYear"),rolloverHarness);
const beforeFailedRollover=rolloverHarness.state;
assert.equal(rolloverHarness.rollAcademicYear("2027–2028",false),false,"Rollover must abort when safety snapshot creation fails");
assert.equal(rolloverHarness.state,beforeFailedRollover,"Aborted rollover must not mutate school data");
rolloverHarness.safetySnapshot=()=>true;
rolloverHarness.persist=()=>false;
assert.equal(rolloverHarness.rollAcademicYear("2027–2028",false),false,"Rollover must reject failed persistence");
assert.equal(rolloverHarness.state,beforeFailedRollover,"Failed rollover persistence must roll back in-memory state");
rolloverHarness.persist=()=>true;
assert.equal(rolloverHarness.rollAcademicYear("2027–2028",false),true,"Rollover should commit after successful safety snapshot and persistence");
assert.equal(rolloverHarness.state.settings.academicYear,"2027–2028");
assert.equal(rolloverHarness.state.schoolArchives.length,1);
assert.equal(rolloverHarness.state.students.length,2);
assert.equal(rolloverHarness.state.students[0].classId,"c2");
assert.equal(rolloverHarness.state.schedule.mon,undefined,"Schedule must clear when keepSchedule is false");
assert.equal(rolloverHarness.state.operations[0].action,"ترحيل السنة الدراسية");
const durableRolloverState={...structuredClone(sandbox.__DEFAULT_STATE),settings:{...sandbox.__DEFAULT_STATE.settings,academicYear:"2027–2028"},classes:[{id:"c1",grade:"الأول"},{id:"c2",grade:"الثاني"},{id:"c3",grade:"الثالث"}],students:[{id:"durable-pupil",classId:"c1",repeated:false}],schoolArchives:[],operations:[],notifications:[],schedule:{},scheduleHistory:[]};
rolloverHarness.state=durableRolloverState;
let persistedAcademicYear="";
rolloverHarness.persist=()=>{persistedAcademicYear=rolloverHarness.state.settings.academicYear;return true;};
rolloverHarness.syncNativeBellSchedule=()=>{throw new Error("native-notification-unavailable");};
rolloverHarness.renderSchoolYear=()=>{throw new Error("view-refresh-unavailable");};
rolloverHarness.console={warn(){},error(){}};
assert.equal(rolloverHarness.rollAcademicYear("2028–2029",true),true,"Post-commit native/UI refresh failures must not reverse a durable rollover");
assert.equal(persistedAcademicYear,"2028–2029","The durable store must contain the new academic year after rollover");
assert.equal(rolloverHarness.state.settings.academicYear,"2028–2029","In-memory state must remain aligned with durable state after post-commit failures");

const scheduleHarness={Date,Intl};
vm.createContext(scheduleHarness);
vm.runInContext(extractDeclaration(app,"function getAutomaticSnapshotNextLabel"),scheduleHarness);
const dayMs=86400000,now=Date.parse("2026-12-25T12:00:00.000Z");
assert.equal(scheduleHarness.getAutomaticSnapshotNextLabel("معطل",now,now),"النسخ التلقائي معطل","Disabled backup must never show a next run");
assert.equal(scheduleHarness.getAutomaticSnapshotNextLabel("يومي",0,now),"بانتظار أول نسخة تلقائية","A missing successful timestamp must not invent a next run");
assert.match(scheduleHarness.getAutomaticSnapshotNextLabel("يومي",now-2*dayMs,now),/مستحقة الآن/,"An overdue daily snapshot must be shown as due, not as a past appointment");
assert.notEqual(scheduleHarness.getAutomaticSnapshotNextLabel("أسبوعي",now-2*dayMs,now),"مستحقة الآن؛ ستُنشأ عند فتح التطبيق أو عودته للواجهة","A future weekly run must not be marked overdue");

const frequencyHarness={
  state:{settings:{backupFrequency:"أسبوعي"}},
  logOperation(action,details){frequencyHarness.lastLog={action,details};return frequencyHarness.persistResult;},
  persistResult:true
};
vm.createContext(frequencyHarness);
vm.runInContext(extractDeclaration(app,"function updateBackupFrequency"),frequencyHarness);
assert.equal(frequencyHarness.updateBackupFrequency("يومي"),true,"A valid frequency change must commit after audit persistence");
assert.equal(frequencyHarness.state.settings.backupFrequency,"يومي","A committed frequency must update the saved setting");
assert.equal(frequencyHarness.lastLog.action,"تغيير تكرار النسخ الداخلية","A frequency change must be audited");
assert.equal(frequencyHarness.lastLog.details,"يومي","The audit record must include the selected frequency");
frequencyHarness.persistResult=false;
assert.equal(frequencyHarness.updateBackupFrequency("معطل"),false,"A frequency change must fail when its audit/persistence step fails");
assert.equal(frequencyHarness.state.settings.backupFrequency,"يومي","A failed frequency change must restore the previous setting");
assert.equal(frequencyHarness.updateBackupFrequency("غير صالح"),false,"Unknown frequency values must be rejected");
assert.equal(frequencyHarness.state.settings.backupFrequency,"يومي","An invalid frequency must not mutate settings");

const autoSnapshotHarness={
  state:{settings:{backupFrequency:"يومي",lastAutoSnapshotAt:""}},
  automaticSnapshotLastError:"",
  safetySnapshot:()=>true,
  persist:()=>false,
  Date
};
vm.createContext(autoSnapshotHarness);
vm.runInContext(extractDeclaration(app,"function ensureAutomaticSafetySnapshot"),autoSnapshotHarness);
const initialAutoTimestamp=autoSnapshotHarness.state.settings.lastAutoSnapshotAt;
assert.equal(autoSnapshotHarness.ensureAutomaticSafetySnapshot(),false,"Automatic snapshot scheduling must report a failed timestamp persistence");
assert.equal(autoSnapshotHarness.state.settings.lastAutoSnapshotAt,initialAutoTimestamp,"Failed automatic snapshot scheduling must roll back its timestamp");
assert.match(autoSnapshotHarness.automaticSnapshotLastError,/تعذر حفظ موعد النسخ القادم/,"Automatic snapshot persistence failure must remain visible");
autoSnapshotHarness.persist=()=>true;
assert.equal(autoSnapshotHarness.ensureAutomaticSafetySnapshot(),true,"Automatic snapshot scheduling must succeed after persistence recovers");
assert.ok(autoSnapshotHarness.state.settings.lastAutoSnapshotAt,"Successful automatic snapshot scheduling must save its timestamp");
assert.equal(autoSnapshotHarness.automaticSnapshotLastError,"","Successful automatic snapshot scheduling must clear the previous error");
let disabledSnapshotCalls=0;
autoSnapshotHarness.state.settings.backupFrequency="معطل";
autoSnapshotHarness.safetySnapshot=()=>{disabledSnapshotCalls++;return true;};
assert.equal(autoSnapshotHarness.ensureAutomaticSafetySnapshot(),false,"Disabled automatic snapshots must not create a safety point");
assert.equal(disabledSnapshotCalls,0,"Disabled automatic snapshots must skip snapshot creation entirely");



const importedCommitHarness={
  activeAccountId:"account-A",activeDbKey:"db-account-A",
  state:{...structuredClone(sandbox.__DEFAULT_STATE),students:[{id:"before-import",fullName:"قبل الاستيراد"}],operations:[],settings:{...sandbox.__DEFAULT_STATE.settings,telegramBotToken:"preserve-token"}},
  mergeRestoredState:sandbox.mergeRestoredState,structuredClone,uid:p=>p+"_import_test",sanitizeAuditText:value=>String(value||"").slice(0,240),
  persist:()=>false,syncNativeBellSchedule(){},toast(){},console
};
vm.createContext(importedCommitHarness);
vm.runInContext(extractDeclaration(app,"function commitImportedBackup"),importedCommitHarness);
const preImportState=importedCommitHarness.state;
assert.equal(importedCommitHarness.commitImportedBackup({...structuredClone(sandbox.__DEFAULT_STATE),students:[{id:"after-import",fullName:"بعد الاستيراد"}]},"backup.json"),false,"Imported backup commit must fail when persistence fails");
assert.equal(importedCommitHarness.state,preImportState,"Failed imported backup commit must restore the previous in-memory state");
importedCommitHarness.persist=()=>true;
assert.equal(importedCommitHarness.commitImportedBackup({...structuredClone(sandbox.__DEFAULT_STATE),students:[{id:"after-import",fullName:"بعد الاستيراد"}]},"backup.json"),true,"Imported backup commit must succeed after persistence");
assert.equal(importedCommitHarness.state.students[0].id,"after-import");
assert.equal(importedCommitHarness.state.settings.telegramBotToken,"preserve-token","Import must retain current account secrets");
assert.equal(importedCommitHarness.state.operations[0].action,"استعادة نسخة احتياطية","Audit event must be committed in the same state write");
assert.equal(importedCommitHarness.state.operations[0].details,"backup.json");
const beforeWrongOwnerCommit=importedCommitHarness.state;
importedCommitHarness.activeAccountId="account-B";
importedCommitHarness.activeDbKey="db-account-B";
assert.equal(importedCommitHarness.commitImportedBackup({...structuredClone(sandbox.__DEFAULT_STATE),students:[{id:"wrong-owner"}]},"wrong-owner.json",false,{accountId:"account-A",dbKey:"db-account-A"}),false,"Commit boundary must reject a restore whose initiating account is no longer active");
assert.equal(importedCommitHarness.state,beforeWrongOwnerCommit,"Rejected wrong-account commit must leave the new account state untouched");

// Exercise the real import orchestration: a failed pre-restore safety export
// must stop before commit; a confirmed export permits the validated restore.
const importFlowHarness={
  structuredClone,DEFAULT_STATE:sandbox.__DEFAULT_STATE,
  state:{...structuredClone(sandbox.__DEFAULT_STATE),students:[{id:"flow-before",fullName:"قبل"}],operations:[],settings:{...sandbox.__DEFAULT_STATE.settings}},
  window:{},activeAccountId:null,activeDbKey:"active-db",confirm:()=>true,
  exportBackup:async()=>false,commitCount:0,navigations:0,
  persist:()=>true,uid:p=>p+"_flow",sanitizeAuditText:value=>String(value||"").slice(0,240),syncNativeBellSchedule(){throw new Error("native refresh unavailable");},
  toast(message){importFlowHarness.lastToast=message;},navigate(){importFlowHarness.navigations++;},
  console:{error(){},warn(){}},Object,Array,Error,JSON,TextDecoder,TextEncoder,atob,btoa,
  requestSecret:async()=>null,crypto:webcrypto
};
vm.createContext(importFlowHarness);
vm.runInContext(extractConstObject(app,"DEFAULT_STATE"),importFlowHarness);
vm.runInContext(extractDeclaration(app,"function bytesToBase64"),importFlowHarness);
vm.runInContext(extractDeclaration(app,"function base64ToBytes"),importFlowHarness);
vm.runInContext(extractDeclaration(app,"async function backupKey"),importFlowHarness);
vm.runInContext(extractDeclaration(app,"function validateBackupState"),importFlowHarness);
vm.runInContext(extractDeclaration(app,"function extractBackupState"),importFlowHarness);
vm.runInContext(extractDeclaration(app,"function mergeRestoredState"),importFlowHarness);
vm.runInContext(extractDeclaration(app,"function commitImportedBackup"),importFlowHarness);
vm.runInContext(extractDeclaration(app,"async function importBackup"),importFlowHarness);
const flowPayload={format:"moalem-json-backup",schemaVersion:1,state:{...structuredClone(sandbox.__DEFAULT_STATE),students:[{id:"flow-after",fullName:"بعد"}]}};
const makeImportEvent=()=>({target:{files:[{size:JSON.stringify(flowPayload).length,name:"flow.json",text:async()=>JSON.stringify(flowPayload)}],value:"selected"}});
const beforeBlockedImport=importFlowHarness.state;
const blockedEvent=makeImportEvent();
await importFlowHarness.importBackup(blockedEvent);
assert.equal(importFlowHarness.state,beforeBlockedImport,"Restore must not commit if pre-restore safety export fails");
assert.equal(importFlowHarness.navigations,0,"Failed safety export must not navigate away");
assert.equal(blockedEvent.target.value,"","Import file input must reset after a blocked attempt");
importFlowHarness.exportBackup=async()=>true;
const successfulEvent=makeImportEvent();
await importFlowHarness.importBackup(successfulEvent);
assert.equal(importFlowHarness.state.students[0].id,"flow-after","Successful safety export must allow validated restore commit");
assert.equal(importFlowHarness.state.operations[0].action,"استعادة نسخة احتياطية","Import flow must write its audit event atomically");
assert.equal(importFlowHarness.navigations,1,"Successful restore must navigate to the home screen");
assert.equal(successfulEvent.target.value,"","Import file input must reset after success");

// Account changes during any asynchronous import stage must cancel before commit.
importFlowHarness.activeAccountId="account-A";
importFlowHarness.activeDbKey="db-account-A";
importFlowHarness.confirm=()=>{importFlowHarness.confirmCalls=(importFlowHarness.confirmCalls||0)+1;return true;};
importFlowHarness.exportBackup=async()=>{importFlowHarness.exportCalls=(importFlowHarness.exportCalls||0)+1;return true;};
const beforeReadRace=importFlowHarness.state;
const readRaceEvent={target:{files:[{size:10,name:"account-a.json",text:async()=>{importFlowHarness.activeAccountId="account-B";importFlowHarness.activeDbKey="db-account-B";return JSON.stringify(flowPayload);}}],value:"selected"}};
await importFlowHarness.importBackup(readRaceEvent);
assert.equal(importFlowHarness.state,beforeReadRace,"Account switch while reading a backup must not commit into the new account");
assert.equal(importFlowHarness.confirmCalls||0,0,"Account switch during file read must stop before confirmation");
assert.equal(importFlowHarness.exportCalls||0,0,"Account switch during file read must stop before creating a safety export");
assert.match(importFlowHarness.lastToast,/تغير الحساب/,"Account switch during file read must explain why restore was cancelled");
assert.equal(readRaceEvent.target.value,"","File input must reset after account-switch cancellation");

// A switch while the pre-restore safety export is awaiting completion is also fatal.
importFlowHarness.activeAccountId="account-A";
importFlowHarness.activeDbKey="db-account-A";
importFlowHarness.exportBackup=async(source)=>{assert.equal(source,importFlowHarness.state,"Safety export must receive the exact state captured for this restore");importFlowHarness.activeAccountId="account-B";importFlowHarness.activeDbKey="db-account-B";return true;};
const beforeExportRace=importFlowHarness.state;
const exportRaceEvent={target:{files:[{size:10,name:"account-a.json",text:async()=>JSON.stringify(flowPayload)}],value:"selected"}};
await importFlowHarness.importBackup(exportRaceEvent);
assert.equal(importFlowHarness.state,beforeExportRace,"Account switch during safety export must abort before imported data is committed");
assert.match(importFlowHarness.lastToast,/تغير الحساب/,"Account switch during safety export must be reported");
assert.equal(exportRaceEvent.target.value,"","File input must reset after export-race cancellation");

// A backup explicitly owned by account B must never replace account A data.
importFlowHarness.activeAccountId="account-A";
importFlowHarness.activeDbKey="db-account-A";
importFlowHarness.exportCalls=0;
importFlowHarness.exportBackup=async()=>{importFlowHarness.exportCalls++;return true;};
const beforeOwnerMismatch=importFlowHarness.state;
const foreignPayload={...flowPayload,ownerId:"account-B"};
const ownerMismatchEvent={target:{files:[{size:10,name:"account-b.json",text:async()=>JSON.stringify(foreignPayload)}],value:"selected"}};
await importFlowHarness.importBackup(ownerMismatchEvent);
assert.equal(importFlowHarness.state,beforeOwnerMismatch,"A backup owned by account B must not replace account A state");
assert.equal(importFlowHarness.exportCalls,0,"Owner mismatch must be rejected before making a safety export");
assert.match(importFlowHarness.lastToast,/تخص حساباً آخر/,"Owner mismatch must explain the rejection");
assert.equal(ownerMismatchEvent.target.value,"","File input must reset after owner-mismatch rejection");

// Offline exports carry ownerId:null. They may be restored into a signed-in
// account only after an explicit ownership warning, unlike foreign account IDs.
importFlowHarness.confirmations=[];
importFlowHarness.confirm=message=>{importFlowHarness.confirmations.push(message);return true;};
const offlinePayload={...flowPayload,ownerId:null,state:{...flowPayload.state,students:[{id:"offline-unbound",fullName:"نسخة محلية"}]}};
const offlineEvent={target:{files:[{size:10,name:"offline.json",text:async()=>JSON.stringify(offlinePayload)}],value:"selected"}};
const beforeOfflineRestore=importFlowHarness.state;
await importFlowHarness.importBackup(offlineEvent);
assert.notEqual(importFlowHarness.state,beforeOfflineRestore,"Confirmed unbound offline backup must restore into the active account");
assert.equal(importFlowHarness.state.students[0].id,"offline-unbound","Confirmed offline backup must restore its student data");
assert.ok(importFlowHarness.confirmations.some(message=>message.includes("أُنشئت دون ربط بحساب")),"Unbound offline backup must display an ownership warning");
assert.equal(offlineEvent.target.value,"","Offline backup input must reset after restore");

// Declining the unbound-backup warning must stop before safety export or commit.
importFlowHarness.confirm=()=>false;
const beforeDeclinedOffline=importFlowHarness.state;
const exportsBeforeDecline=importFlowHarness.exportCalls;
const declinedOfflineEvent={target:{files:[{size:10,name:"offline-declined.json",text:async()=>JSON.stringify(offlinePayload)}],value:"selected"}};
await importFlowHarness.importBackup(declinedOfflineEvent);
assert.equal(importFlowHarness.state,beforeDeclinedOffline,"Declined unbound backup must not mutate state");
assert.equal(importFlowHarness.exportCalls,exportsBeforeDecline,"Declined unbound backup must stop before safety export");
assert.match(importFlowHarness.lastToast,/أُلغيت الاستعادة/,"Declining unbound backup must report cancellation");
assert.equal(declinedOfflineEvent.target.value,"","Declined offline backup input must reset");

// Legacy schema-v1 files without ownerId remain importable after a clear warning.
importFlowHarness.confirmations=[];
importFlowHarness.confirm=message=>{importFlowHarness.confirmations.push(message);return true;};
const legacyPayload={...flowPayload,state:{...flowPayload.state,students:[{id:"legacy-unbound",fullName:"نسخة قديمة"}]}};
delete legacyPayload.ownerId;
const legacyEvent={target:{files:[{size:10,name:"legacy-v1.json",text:async()=>JSON.stringify(legacyPayload)}],value:"selected"}};
await importFlowHarness.importBackup(legacyEvent);
assert.equal(importFlowHarness.state.students[0].id,"legacy-unbound","Legacy schema-v1 backup without ownerId must remain restorable");
assert.ok(importFlowHarness.confirmations.some(message=>message.includes("نسخة قديمة")),"Legacy backup without ownerId must display the legacy ownership warning");
assert.equal(legacyEvent.target.value,"","Legacy backup input must reset after restore");

const resetImportHarness=()=>{
  importFlowHarness.activeAccountId="account-A";
  importFlowHarness.activeDbKey="db-account-A";
  importFlowHarness.confirm=()=>true;
  importFlowHarness.exportBackup=async()=>true;
  importFlowHarness.requestSecret=async()=>"correct horse battery staple";
  importFlowHarness.persist=()=>true;
};
const importStateSnapshot=()=>structuredClone(importFlowHarness.state);
const runRejectedImport=async(file,expectedMessage)=>{
  resetImportHarness();
  const before=importStateSnapshot();
  const event={target:{files:[file],value:"selected"}};
  await importFlowHarness.importBackup(event);
  assert.equal(JSON.stringify(importFlowHarness.state),JSON.stringify(before),"A rejected or unreadable backup must preserve every current data field");
  assert.equal(event.target.value,"","Rejected import must reset the file input");
  if(expectedMessage)assert.match(importFlowHarness.lastToast,expectedMessage,"Rejected import must provide a useful error message");
};
const jsonFile=(payload,name="invalid.json")=>({size:typeof payload==="string"?payload.length:JSON.stringify(payload).length,name,text:async()=>typeof payload==="string"?payload:JSON.stringify(payload)});
await runRejectedImport({size:50*1024*1024+1,name:"too-large.json",text:async()=>"{}"},/يتجاوز الحد المسموح/);
await runRejectedImport(jsonFile("{broken-json"),/تعذرت الاستعادة/);
await runRejectedImport(jsonFile({format:"moalem-json-backup",schemaVersion:99,state:flowPayload.state}),/إصدار النسخة غير مدعوم/);
await runRejectedImport(jsonFile({format:"moalem-encrypted-v1",algorithm:"AES-256-GCM",kdf:"PBKDF2-SHA256",iterations:210000,salt:"!",iv:"!",data:"!"}),/تعذرت الاستعادة/);
await runRejectedImport({size:20,name:"unreadable.json",text:async()=>{throw new Error("read-failed");}},/تعذرت الاستعادة/);

// A valid AES-GCM envelope opened with the wrong password must never reach
// confirmation, safety export, or the commit boundary.
resetImportHarness();
const importSalt=new Uint8Array(16).fill(7),importIv=new Uint8Array(12).fill(9);
const importEncryptionKey=await sandbox.backupKey("correct horse battery staple",importSalt);
const importCipher=new Uint8Array(await webcrypto.subtle.encrypt({name:"AES-GCM",iv:importIv},importEncryptionKey,new TextEncoder().encode(JSON.stringify(flowPayload))));
const encryptedEnvelope={format:"moalem-encrypted-v1",algorithm:"AES-256-GCM",kdf:"PBKDF2-SHA256",iterations:210000,salt:sandbox.bytesToBase64(importSalt),iv:sandbox.bytesToBase64(importIv),data:sandbox.bytesToBase64(importCipher)};
const beforeWrongPassword=importStateSnapshot();
let wrongPasswordConfirmations=0,wrongPasswordExports=0;
importFlowHarness.confirm=()=>{wrongPasswordConfirmations++;return true;};
importFlowHarness.exportBackup=async()=>{wrongPasswordExports++;return true;};
importFlowHarness.requestSecret=async()=>"incorrect password";
const wrongPasswordEvent={target:{files:[{size:JSON.stringify(encryptedEnvelope).length,name:"encrypted.json",text:async()=>JSON.stringify(encryptedEnvelope)}],value:"selected"}};
await importFlowHarness.importBackup(wrongPasswordEvent);
assert.equal(JSON.stringify(importFlowHarness.state),JSON.stringify(beforeWrongPassword),"Wrong encrypted-backup password must leave current state unchanged");
assert.equal(wrongPasswordConfirmations,0,"Wrong password must fail before restore confirmation");
assert.equal(wrongPasswordExports,0,"Wrong password must fail before creating a safety export");
assert.equal(wrongPasswordEvent.target.value,"","Wrong-password import must reset the file input");
assert.match(importFlowHarness.lastToast,/تعذرت الاستعادة/,"Wrong password must produce a restore failure message");

// If persistence fails after validation and the safety export, commit must
// roll back the in-memory state and must not navigate to the restored app.
resetImportHarness();
const beforeFailedRestoreWrite=importStateSnapshot();
const navigationsBeforeFailedRestoreWrite=importFlowHarness.navigations;
importFlowHarness.persist=()=>false;
const failedWriteEvent={target:{files:[{size:JSON.stringify(flowPayload).length,name:"write-failure.json",text:async()=>JSON.stringify(flowPayload)}],value:"selected"}};
await importFlowHarness.importBackup(failedWriteEvent);
assert.equal(JSON.stringify(importFlowHarness.state),JSON.stringify(beforeFailedRestoreWrite),"A failed restore storage write must roll back the complete in-memory state");
assert.equal(importFlowHarness.navigations,navigationsBeforeFailedRestoreWrite,"A failed restore write must not navigate");
assert.equal(failedWriteEvent.target.value,"","Failed restore write must reset the file input");
assert.match(importFlowHarness.lastToast,/تعذرت كتابة النسخة المستعادة/,"A failed restore write must explain that the original data was retained");

// Account changes while the password prompt is open must be caught before
// decrypting or committing the backup into a different account.
resetImportHarness();
const beforePasswordRace=importStateSnapshot();
importFlowHarness.requestSecret=async()=>"correct horse battery staple";
importFlowHarness.backupKey=async(password,requestedSalt)=>{const key=await sandbox.backupKey(password,requestedSalt);importFlowHarness.activeAccountId="account-B";importFlowHarness.activeDbKey="db-account-B";return key;};
const passwordRaceEvent={target:{files:[{size:JSON.stringify(encryptedEnvelope).length,name:"password-race.json",text:async()=>JSON.stringify(encryptedEnvelope)}],value:"selected"}};
await importFlowHarness.importBackup(passwordRaceEvent);
assert.equal(JSON.stringify(importFlowHarness.state),JSON.stringify(beforePasswordRace),"Account switch during password entry must not mutate the destination account");
assert.match(importFlowHarness.lastToast,/تغير الحساب/,"Account switch during password entry must be reported");
assert.equal(passwordRaceEvent.target.value,"","Password-race import must reset the file input");


assert.ok(app.includes("ownerId: (typeof activeAccountId !== \"undefined\" && activeAccountId) ? String(activeAccountId) : null"),"New backup exports must include their owner account ID");
assert.ok(app.includes("if(backupEnvelope.ownerId!==null && backupEnvelope.ownerId!==currentOwnerId)throw new Error(\"account-mismatch\")"),"Import must reject backups belonging to a different account");
assert.ok(app.includes("هذه نسخة قديمة لا تحتوي على معرّف الحساب"),"Legacy unbound backups must require explicit user confirmation");
assert.ok(app.includes("const importAccountId=activeAccountId,importDbKey=activeDbKey"),"Import must capture its initiating account and storage key");
assert.ok(app.includes("if(!importContextIsCurrent())throw new Error(\"account-changed\")"),"Import must revalidate its account context after asynchronous work");
assert.ok(app.includes("async function exportBackup(sourceState = state)"),"Safety export must accept the captured pre-restore state");
assert.ok(app.includes("const exportState=structuredClone(sourceState)"),"Export must snapshot its source before awaiting password entry");

console.log("Backup regression tests passed: plain export sanitization, AES-GCM round-trip, wrong-password and tamper rejection, base64 encoding, malformed/unsupported schemas, duplicate IDs, collection types, legacy import, secret preservation, Android bridge contracts, atomic snapshot restore rollback, imported backup commit/rollback with atomic audit logging, and academic-year rollover abort/rollback/commit.");
