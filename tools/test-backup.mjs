import fs from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const app=fs.readFileSync(path.join(root,"app.js"),"utf8");
const android=fs.readFileSync(path.join(root,"android/app/src/main/java/com/alkadisiya/moalem/MainActivity.java"),"utf8");

function extractDeclaration(source, marker) {
  const start=source.indexOf(marker);
  assert.notEqual(start,-1,"Missing declaration: "+marker);
  const open=source.indexOf("{",start);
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
  ...["createPlainBackupPayload","createEncryptedBackupPayload","validateBackupState","extractBackupState","mergeRestoredState"].map(name=>extractDeclaration(app,"function "+name))
];
const sandbox={structuredClone,DEFAULT_STATE:undefined,state:{settings:{telegramBotToken:"KEEP-ME",geminiApiKey:"KEEP-API"},security:{pin:"never-export"}},Object,Array,Error};
vm.createContext(sandbox);
vm.runInContext(declarations[0],sandbox);
vm.runInContext("globalThis.__DEFAULT_STATE = DEFAULT_STATE;",sandbox);
vm.runInContext(declarations.slice(1).join("\n"),sandbox);

const sample={...structuredClone(sandbox.__DEFAULT_STATE),settings:{...sandbox.__DEFAULT_STATE.settings,telegramBotToken:"secret-token",geminiApiKey:"secret-key"},students:[{id:"s1",fullName:"تلميذ تجريبي"}],classes:[{id:"c1",grade:"الأول"}],grades:[{id:"g1",studentId:"s1",score:8}],security:{pin:"123456"}};
const plain=sandbox.createPlainBackupPayload(sample,"2026-12-24T00:00:00.000Z");
assert.equal(plain.format,"moalem-json-backup");
assert.equal(plain.schemaVersion,1);
assert.equal(plain.state.students.length,1);
assert.equal(Object.hasOwn(plain.state,"security"),false);
for(const key of ["telegramBotToken","geminiApiKey","backendPassword","serviceRoleKey"])assert.equal(Object.hasOwn(plain.state.settings,key),false,"Sensitive setting leaked: "+key);
assert.equal(sample.settings.telegramBotToken,"secret-token","Export must not mutate live state");

const encryptedState=sandbox.createEncryptedBackupPayload(sample);
assert.equal(encryptedState.students[0].id,"s1");
assert.equal(Object.hasOwn(encryptedState,"security"),false);
assert.equal(Object.hasOwn(encryptedState.settings,"telegramBotToken"),false);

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
assert.ok(app.includes('PBKDF2-SHA256'),"PBKDF2 envelope marker missing");

console.log("Backup regression tests passed: plain export sanitization, encrypted payload sanitization, malformed/unsupported schemas, duplicate IDs, collection types, legacy import, secret preservation, and Android bridge contracts.");
