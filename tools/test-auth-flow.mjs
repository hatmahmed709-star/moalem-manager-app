import fs from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const cloudSource=fs.readFileSync(path.join(root,"cloud-auth-sync.js"),"utf8");
const appSource=fs.readFileSync(path.join(root,"app.js"),"utf8");
const swSource=fs.readFileSync(path.join(root,"sw.js"),"utf8");
const nativeSource=fs.readFileSync(path.join(root,"android/app/src/main/java/com/alkadisiya/moalem/MainActivity.java"),"utf8");

function extractFunction(source,marker){
  const start=source.indexOf(marker);
  assert.notEqual(start,-1,"Missing function: "+marker);
  const signatureStart=source.indexOf("(",start);
  let parenDepth=0,signatureQuote="",signatureEscaped=false,signatureEnd=-1;
  for(let i=signatureStart;i<source.length;i++){
    const c=source[i];
    if(signatureQuote){
      if(signatureEscaped)signatureEscaped=false;
      else if(c===String.fromCharCode(92))signatureEscaped=true;
      else if(c===signatureQuote)signatureQuote="";
      continue;
    }
    if(c===String.fromCharCode(34)||c===String.fromCharCode(39)){signatureQuote=c;continue;}
    if(c==="(")parenDepth++;
    else if(c===")"&&--parenDepth===0){signatureEnd=i;break;}
  }
  const open=source.indexOf("{",signatureEnd);
  let depth=0,quote="",escaped=false;
  for(let i=open;i<source.length;i++){
    const c=source[i];
    if(quote){
      if(escaped)escaped=false;
      else if(c===String.fromCharCode(92))escaped=true;
      else if(c===quote)quote="";
      continue;
    }
    if(c===String.fromCharCode(34)||c===String.fromCharCode(39)||c===String.fromCharCode(96)){quote=c;continue;}
    if(c==="{")depth++;
    if(c==="}"&&--depth===0)return source.slice(start,i+1);
  }
  throw new Error("Unclosed function: "+marker);
}
function createGoogleSandbox(){
  const listeners=new Map(),timers=new Map(),storedValues=new Map();
  let timerId=0,androidCalls=0,lastForceAccountSelection=null;
  const window={
    Android:{signInWithGoogle(force){androidCalls++;lastForceAccountSelection=force===true;}},
    addEventListener(type,callback){if(!listeners.has(type))listeners.set(type,new Set());listeners.get(type).add(callback);},
    removeEventListener(type,callback){listeners.get(type)?.delete(callback);},
    emit(type,detail){for(const callback of [...(listeners.get(type)||[])])callback({detail});},
    listenerCount(){return [...listeners.values()].reduce((sum,set)=>sum+set.size,0);}
  };
  const sandbox={
    GOOGLE_ACCOUNT_PICKER_KEY:"moalem_google_force_account_picker_v1",
    window,
    localStorage:{getItem(key){return storedValues.has(key)?storedValues.get(key):null;},setItem(key,value){storedValues.set(key,String(value));},removeItem(key){storedValues.delete(key);}},
    nativeGoogleSignInPromise:null,
    setTimeout(callback,delay){const id=++timerId;timers.set(id,{callback,delay});return id;},
    clearTimeout(id){timers.delete(id);},
    get androidCalls(){return androidCalls;},
    get lastForceAccountSelection(){return lastForceAccountSelection},
    getStoredValue(key){return storedValues.get(key)||null;},
    timers
  };
  vm.createContext(sandbox);
  vm.runInContext(extractFunction(cloudSource,"function signInWithGoogle(forceAccountSelection = false)"),sandbox);
  return sandbox;
}

const google=createGoogleSandbox();
const first=google.signInWithGoogle();
const duplicate=google.signInWithGoogle();
assert.strictEqual(first,duplicate,"Concurrent Google taps must share one in-flight request");
assert.equal(google.androidCalls,1,"Only one native Credential Manager request may start");
assert.equal(google.window.listenerCount(),2,"Success and error listeners must be registered before opening Google");
google.window.emit("moalem-native-google-signed-in",{user:{id:"google-user-1"}});
const signedInUser=await first;
assert.equal(signedInUser.id,"google-user-1","Successful Google result must resolve the pending sign-in");
assert.equal(google.window.listenerCount(),0,"Successful sign-in must remove temporary event listeners");
assert.equal(google.nativeGoogleSignInPromise,null,"Successful sign-in must release the in-flight guard");
assert.equal(google.timers.size,0,"Successful sign-in must clear its timeout");

const switchRequest=google.signInWithGoogle(true);
assert.equal(google.lastForceAccountSelection,true,"Explicit account switching must ask Android to show all device Google accounts");
google.window.emit("moalem-native-google-signed-in",{user:{id:"google-user-2"}});
assert.equal((await switchRequest).id,"google-user-2","A selected alternate Google account must complete the switch");

const failed=google.signInWithGoogle();
google.window.emit("moalem-auth-error",{message:"اختيار الحساب أُلغي"});
await assert.rejects(failed,/اختيار الحساب أُلغي/,"Native cancellation/error must reject the pending sign-in");
assert.equal(google.window.listenerCount(),0,"Failed sign-in must remove temporary event listeners");
assert.equal(google.nativeGoogleSignInPromise,null,"Failed sign-in must release the in-flight guard");

const timed=google.signInWithGoogle();
const timeout=[...google.timers.values()][0];
assert.equal(timeout.delay,120000,"Native sign-in must have a bounded timeout");
timeout.callback();
await assert.rejects(timed,/انتهت مهلة تسجيل الدخول/,"A missing native callback must not leave the button locked forever");
assert.equal(google.window.listenerCount(),0,"Timeout must remove temporary event listeners");

google.window.Android.signInWithGoogle=()=>{throw new Error("bridge failure");};
const bridgeFailure=google.signInWithGoogle();
await assert.rejects(bridgeFailure,/bridge failure/,"Synchronous Android bridge errors must reject");
assert.equal(google.window.listenerCount(),0,"Bridge failure must remove temporary event listeners");

const webSandbox={
  nativeGoogleSignInPromise:null,
  REDIRECT_URL:"com.alkadisiya.moalem://auth/callback",
  window:{location:{href:""}},
  getClient(){return {auth:{signInWithOAuth:async()=>({data:{url:"https://accounts.google.test/authorize"},error:null})}};}
};
vm.createContext(webSandbox);
vm.runInContext(extractFunction(cloudSource,"function signInWithGoogle(forceAccountSelection = false)"),webSandbox);
await webSandbox.signInWithGoogle();
assert.equal(webSandbox.window.location.href,"https://accounts.google.test/authorize","Browser OAuth fallback must still redirect");

function deferred(){
  let resolve;
  const promise=new Promise(done=>{resolve=done;});
  return {promise,resolve};
}

function createAccountSandbox(syncPromise){
  const sandbox={
    activeAccountId:null,
    appStarted:false,
    accountEntryPromise:null,
    accountHadLocalData:false,
    startCount:0,
    loadingCount:0,
    lastAuthMessage:"",
    activateAccount(user){sandbox.activeAccountId=String(user.id);sandbox.accountHadLocalData=!!user.hasLocal;},
    startApp(){sandbox.startCount++;sandbox.appStarted=true;},
    renderAuthScreen(mode,message){if(mode==="loading")sandbox.loadingCount++;sandbox.lastAuthMessage=message||"";},
    window:{MoalemCloud:{syncNow(){sandbox.syncCount++;return syncPromise;}}},
    syncCount:0
  };
  vm.createContext(sandbox);
  vm.runInContext(extractFunction(appSource,"function enterAccount(user)"),sandbox);
  return sandbox;
}

const cachedSync=Promise.resolve({state:"تمت مزامنة البيانات"});
const cachedAccount=createAccountSandbox(cachedSync);
const cachedEntry=cachedAccount.enterAccount({id:"account-A",hasLocal:true});
assert.equal(cachedAccount.startCount,1,"A returning account must display its local data immediately");
assert.equal(cachedAccount.loadingCount,0,"A returning account must not wait behind the loading screen");
await Promise.resolve();
assert.equal(cachedAccount.syncCount,1,"Cloud reconciliation must still start in the background");
await cachedEntry;

const initialSync=deferred();
const freshAccount=createAccountSandbox(initialSync.promise);
const freshEntry=freshAccount.enterAccount({id:"account-B",hasLocal:false});
assert.equal(freshAccount.loadingCount,1,"A fresh account must show the restoration screen");
assert.equal(freshAccount.startCount,0,"A fresh account must not show empty data before its first cloud read");
initialSync.resolve({state:"تمت مزامنة البيانات"});
await freshEntry;
assert.equal(freshAccount.startCount,1,"A fresh account must open after its first sync completes");

const switchedSync=deferred();
const switchedAccount=createAccountSandbox(switchedSync.promise);
const switchedEntry=switchedAccount.enterAccount({id:"account-C",hasLocal:false});
switchedAccount.activeAccountId="account-D";
switchedSync.resolve({state:"تمت مزامنة البيانات"});
await switchedEntry;
assert.equal(switchedAccount.startCount,0,"A delayed response for a previous account must not open that account's data");

const unavailableFresh=createAccountSandbox(Promise.resolve({state:"محفوظ محلياً — بانتظار الإنترنت",lastError:"لا يوجد اتصال"}));
await unavailableFresh.enterAccount({id:"account-E",hasLocal:false});
assert.equal(unavailableFresh.startCount,0,"A fresh account must not open an empty app when cloud restoration is unavailable");
assert.match(unavailableFresh.lastAuthMessage,/اتصل بالإنترنت|لم نتمكن من استعادة|تعذر استعادة بيانات الحساب/,"The login screen must explain why first-time restoration is waiting");

const storageSandbox={
  activeAccountId:"account-A",
  LEGACY_OWNER_KEY:"legacy-owner",
  localStorage:{getItem(key){return key==="legacy-owner"?"account-A":null;}}
};
vm.createContext(storageSandbox);
vm.runInContext(extractFunction(appSource,"function curriculumStorageKey("),storageSandbox);
vm.runInContext(extractFunction(appSource,"function canReadLegacyCurriculumFile("),storageSandbox);
assert.equal(storageSandbox.curriculumStorageKey("book-1","account-A"),"account-A|book-1","Account A curriculum files must use an account-scoped key");
assert.equal(storageSandbox.curriculumStorageKey("book-1","account-B"),"account-B|book-1","Account B must not share Account A's local curriculum file key");
assert.notEqual(storageSandbox.curriculumStorageKey("book-1","account-A"),storageSandbox.curriculumStorageKey("book-1","account-B"),"Identical document IDs must remain isolated across accounts");
assert.equal(storageSandbox.canReadLegacyCurriculumFile("account-A"),true,"Legacy unscoped files may migrate only to their recorded owner");
assert.equal(storageSandbox.canReadLegacyCurriculumFile("account-B"),false,"A different account must never read the legacy owner's unscoped files");
assert(appSource.includes('getCurriculumFile(id,ownerId=activeAccountId)')&&appSource.includes('putCurriculumFile(id,file,ownerId=activeAccountId)')&&appSource.includes('curriculumStorageKey(documentId,ownerId)'),"PDF and extracted page text storage must consistently use the account namespace");
assert(cloudSource.includes('getCurriculumFile(id, userId)')&&cloudSource.includes('putCurriculumFile(id, data, userId)')&&cloudSource.includes('getCurriculumFile(id, session.user.id)'),"Cloud file upload and download must pass the authenticated owner ID");
assert(cloudSource.includes("if (activeUserId !== userId) return { total: docs.length, failed, cancelled: true };")&&cloudSource.includes("if (activeUserId !== userId) break;"),"A cloud account switch must stop pending curriculum uploads and downloads before processing another file");
assert(cloudSource.includes("if (activeUserId === userId) {\n      clearSyncRetry(true);\n      window.MoalemApp?.markCloudInitialized?.();\n      emitStatus("),"A stale account sync must not update the active account's visible sync status");
assert(cloudSource.includes("if (activeUserId === userId) {\n      emitStatus({\n        state: \"يوجد تعارض يحتاج مراجعة\""),"A stale account conflict must remain stored under its owner without appearing in another account's UI");
assert(cloudSource.includes("if (!session || !session.user || activeUserId !== session.user.id) return;"),"Conflict status lookup must ignore a session that no longer owns the active account");
assert(cloudSource.includes("let requestUserId = null;")&&cloudSource.includes("if (!requestUserId || activeUserId === requestUserId) {\n        emitStatus({"),"A delayed sync error from a previous account must not overwrite the active account's status");
function createSessionSandbox({session,online=true,getError=null,refreshResult=null,cached=session}){
  let refreshCalls=0;
  const sandbox={
    navigator:{onLine:online},
    readCachedSession(){return cached;},
    getClient(){return {auth:{
      async getSession(){return {data:{session},error:getError};},
      async refreshSession(input){refreshCalls++;sandbox.refreshedInput=input;return refreshResult;}
    }};},
    get refreshCalls(){return refreshCalls;}
  };
  vm.createContext(sandbox);
  vm.runInContext(extractFunction(cloudSource,"function isRetryableAuthError("),sandbox);
  vm.runInContext(extractFunction(cloudSource,"async function currentSession()"),sandbox);
  return sandbox;
}
const nowSeconds=Math.floor(Date.now()/1000);
const validSession={user:{id:"user-valid"},access_token:"valid",refresh_token:"refresh-valid",expires_at:nowSeconds+3600};
const validSessionSandbox=createSessionSandbox({session:validSession});
assert.equal((await validSessionSandbox.currentSession()).user.id,"user-valid","A valid session must be returned without a needless refresh");
assert.equal(validSessionSandbox.refreshCalls,0,"A session with ample lifetime must not make a refresh network request");
const expiringSession={...validSession,expires_at:nowSeconds+30};
const refreshedSession={...validSession,access_token:"fresh-access",expires_at:nowSeconds+3600};
const refreshSandbox=createSessionSandbox({session:expiringSession,refreshResult:{data:{session:refreshedSession},error:null}});
assert.equal((await refreshSandbox.currentSession()).access_token,"fresh-access","A near-expiry session must be refreshed before cloud requests");
assert.equal(refreshSandbox.refreshCalls,1,"Near-expiry session must perform exactly one refresh");
assert.equal(refreshSandbox.refreshedInput.access_token,"valid","The refresh request must use the current session");
const transientRefreshError=Object.assign(new Error("Failed to fetch"),{name:"AuthRetryableFetchError"});
const transientRefreshSandbox=createSessionSandbox({session:expiringSession,refreshResult:{data:{session:null},error:transientRefreshError}});
assert.equal((await transientRefreshSandbox.currentSession()).access_token,"valid","A temporary refresh network failure must preserve the cached identity for local use");
assert.equal(transientRefreshSandbox.refreshCalls,1,"A temporary refresh failure must not enter an immediate retry loop");
const offlineSandbox=createSessionSandbox({session:expiringSession,online:false});
assert.equal((await offlineSandbox.currentSession()).access_token,"valid","Offline mode must keep the cached session without trying to refresh");
assert.equal(offlineSandbox.refreshCalls,0,"Offline mode must not attempt token refresh");
const networkError=Object.assign(new Error("Failed to fetch"),{name:"AuthRetryableFetchError"});
const cachedFallback=createSessionSandbox({session:null,getError:networkError,cached:validSession});
assert.equal((await cachedFallback.currentSession()).user.id,"user-valid","A transient session network failure must preserve the cached identity");
const invalidRefresh=Object.assign(new Error("Invalid Refresh Token"),{name:"AuthApiError"});
const invalidRefreshSandbox=createSessionSandbox({session:expiringSession,refreshResult:{data:{session:null},error:invalidRefresh}});
await assert.rejects(invalidRefreshSandbox.currentSession(),/Invalid Refresh Token/,"A rejected refresh token must surface an actionable authentication error");
assert.equal(invalidRefreshSandbox.refreshCalls,1,"An invalid refresh token must not trigger an unbounded retry");

function createRetrySandbox(online=true){
  const timers=new Map();let timerId=0;
  const sandbox={
    activeUserId:"user-A",navigator:{onLine:online},syncRetryTimer:null,syncRetryAttempt:0,syncing:false,syncRequested:false,
    syncCalls:0,timers,debounceClears:0,
    PENDING_PREFIX:"moalem_sync_pending_v1_",
    getMeta(){return null;},
    localStorage:{getItem(){return null;}},
    emitStatus(){},
    setTimeout(callback,delay){const id=++timerId;timers.set(id,{callback,delay});return id;},
    clearTimeout(id){timers.delete(id);},
    clearSyncDebounce(){sandbox.debounceClears++;},
    syncNow(){sandbox.syncCalls++;return Promise.resolve();}
  };
  vm.createContext(sandbox);
  vm.runInContext(extractFunction(cloudSource,"function clearSyncRetry("),sandbox);
  vm.runInContext(extractFunction(cloudSource,"function scheduleSyncRetry("),sandbox);
  vm.runInContext(extractFunction(cloudSource,"function setActiveUserId("),sandbox);
  return sandbox;
}
const retrySandbox=createRetrySandbox();
retrySandbox.scheduleSyncRetry("user-A");
assert.equal([...retrySandbox.timers.values()][0].delay,5000,"The first transient network retry must wait five seconds");
const firstRetry=[...retrySandbox.timers.entries()][0];
retrySandbox.timers.delete(firstRetry[0]);firstRetry[1].callback();
assert.equal(retrySandbox.syncCalls,1,"A scheduled retry must resume sync for the same active account");
retrySandbox.scheduleSyncRetry("user-A");
assert.equal([...retrySandbox.timers.values()][0].delay,15000,"Repeated network failures must use bounded exponential backoff");
const staleRetry=[...retrySandbox.timers.entries()][0];
retrySandbox.timers.delete(staleRetry[0]);retrySandbox.activeUserId="user-B";staleRetry[1].callback();
assert.equal(retrySandbox.syncCalls,1,"A delayed retry must never sync after the active account changes");
retrySandbox.scheduleSyncRetry("user-B");
assert.equal(retrySandbox.timers.size,1,"The new account must be able to schedule its own retry after switching");
retrySandbox.setActiveUserId(null);
assert.equal(retrySandbox.debounceClears,1,"Signing out must cancel the pending sync debounce timer");
assert.equal(retrySandbox.timers.size,0,"Signing out must cancel the previous account's pending retry timer");
assert.equal(retrySandbox.syncRetryAttempt,0,"Signing out must reset retry backoff for the next account");
const offlineRetrySandbox=createRetrySandbox(false);
offlineRetrySandbox.scheduleSyncRetry("user-A");
assert.equal(offlineRetrySandbox.timers.size,0,"Offline state must not create a network retry timer");

const pendingValues=new Map();let pendingStatus=null;
const pendingSandbox={
  activeUserId:"user-A",navigator:{onLine:false},syncTimer:null,syncRetryTimer:null,syncRetryAttempt:2,
  PENDING_PREFIX:"moalem_sync_pending_v1_",PENDING_VERSION_KEY:"moalem_sync_pending_version_v1_",
  localStorage:{getItem:key=>pendingValues.has(key)?pendingValues.get(key):null,setItem:(key,value)=>pendingValues.set(key,String(value))},
  userKey:(prefix,id)=>prefix+id,emitStatus:status=>{pendingStatus=status;},
  setTimeout(){return 1;},clearTimeout(){},syncNow(){}
};
vm.createContext(pendingSandbox);
vm.runInContext(extractFunction(cloudSource,"function clearSyncRetry("),pendingSandbox);
vm.runInContext(extractFunction(cloudSource,"function markPending()"),pendingSandbox);
pendingSandbox.markPending();
assert.equal(pendingValues.get("moalem_sync_pending_version_v1_user-A"),"1","An offline edit must increment the local pending generation");
assert.equal(pendingValues.get("moalem_sync_pending_v1_user-A"),"1","An offline edit must remain queued for later synchronization");
assert.match(pendingStatus.state,/محفوظ محلياً — بانتظار الإنترنت/,"An offline edit must immediately report local-only persistence");
assert.equal(pendingSandbox.syncRetryAttempt,0,"A fresh edit must reset stale retry backoff and use the short local-change debounce");

assert(cloudSource.includes('window.addEventListener("offline"')&&cloudSource.includes("غير متصل بالإنترنت — البيانات محفوظة على الجهاز"),"The application must explicitly publish its offline state");
assert(cloudSource.includes('window.addEventListener("online"')&&cloudSource.includes("عاد الاتصال — جارٍ استئناف المزامنة"),"The application must resume synchronization when connectivity returns");
assert(cloudSource.includes("if (!offline) scheduleSyncRetry(userId);"),"Failed curriculum transfers must retry only while online");
assert(cloudSource.includes('if (navigator.onLine === false) {\n      throw new Error("هذا الكتاب غير محفوظ على هذا الجهاز.'),"A curriculum PDF that is not cached locally must show a clear offline download requirement");
assert(appSource.indexOf('localStorage.setItem(activeDbKey, JSON.stringify(state));')<appSource.indexOf('window.MoalemCloud?.markPending();'),"Local school data must be persisted before a cloud sync is queued");
assert(appSource.includes("requestAnimationFrame")&&appSource.includes('busy(true, "جارٍ تجهيز اختيار حساب Google...")'),"Google login must show progress and yield a frame before opening the native chooser");
assert(appSource.includes("moalem-google-auth-progress"),"The login screen must display native Google authentication progress stages");
assert(nativeSource.includes("reportNativeGoogleProgress")&&nativeSource.includes("جارٍ البحث عن حساب Google محفوظ")&&nativeSource.includes("تم استلام الحساب، جارٍ تأكيده مع الخادم"),"Android must report Google chooser and token stages to the login screen");
assert(appSource.includes("const freshUser = await cloud.refreshUser();")&&appSource.includes("renderAccount(cachedUser, requestVersion);")&&appSource.includes("if (!isCurrentAccountRequest(requestVersion)) return;"),"Account details must render from the cached session before refreshing, while rejecting stale account requests");
assert(appSource.includes("cloud.signInWithGoogle(!!displayedAccountUser)")&&appSource.includes("تبديل حساب Google"),"The connected-account settings button must request the full account chooser when switching an existing account");
assert(nativeSource.includes("signInWithGoogle(boolean forceAccountSelection)")&&nativeSource.includes("requestGoogleCredential(manager, !forceAccountSelection)"),"Android account switching must include Google accounts not previously authorized for this app");
assert(nativeSource.includes("clearCredentialStateAsync")&&nativeSource.includes("new ClearCredentialStateRequest()"),"Native logout must clear the Credential Manager provider session");
assert(cloudSource.includes("await clearNativeGoogleCredentialState();"),"A successful Supabase logout must notify Credential Manager before finishing the logout flow");
const logoutOrder=[],logoutValues=new Map();
const logoutSandbox={GOOGLE_ACCOUNT_PICKER_KEY:"moalem_google_force_account_picker_v1",localStorage:{getItem(key){return logoutValues.get(key)||null;},setItem(key,value){logoutValues.set(key,String(value));},removeItem(key){logoutValues.delete(key);}},getClient(){return {auth:{async signOut(){logoutOrder.push("supabase");return {error:null};}}};},async clearNativeGoogleCredentialState(){logoutOrder.push("credential-manager");return false;}};
vm.createContext(logoutSandbox);
vm.runInContext(extractFunction(cloudSource,"async function signOut()"),logoutSandbox);
await logoutSandbox.signOut();
assert.deepEqual(logoutOrder,["supabase","credential-manager"],"Supabase logout must complete before best-effort Google provider cleanup");
assert.equal(logoutSandbox.localStorage.getItem("moalem_google_force_account_picker_v1"),"1","Successful logout must persist a request to show all Google accounts on the next login");
const relogin=createGoogleSandbox();
relogin.localStorage.setItem("moalem_google_force_account_picker_v1","1");
const reloginRequest=relogin.signInWithGoogle();
assert.equal(relogin.lastForceAccountSelection,true,"The first Google login after logout must force the full account chooser");
relogin.window.emit("moalem-native-google-signed-in",{user:{id:"google-user-after-logout"}});
await reloginRequest;
assert.equal(relogin.getStoredValue("moalem_google_force_account_picker_v1"),null,"The forced account chooser flag must clear only after a successful Google sign-in");


function createSyncStatusSandbox(activeUserId){
  const values=new Map(),events=[];
  const sandbox={
    activeUserId,
    META_PREFIX:"moalem_sync_meta_v1_",
    PENDING_PREFIX:"moalem_sync_pending_v1_",
    PENDING_VERSION_KEY:"moalem_sync_pending_version_v1_",
    CONFLICT_PREFIX:"moalem_sync_conflict_v1_",
    marked:0,
    events,
    clearSyncRetry(){},
    userKey(prefix,userId){return prefix+String(userId);},
    getMeta(){return {initialized:false,revision:0,lastSuccessAt:""};},
    localStorage:{
      getItem(key){return values.has(key)?values.get(key):null;},
      setItem(key,value){values.set(key,String(value));},
      removeItem(key){values.delete(key);}
    },
    window:{MoalemApp:{markCloudInitialized(){sandbox.marked++;}}},
    emitStatus(patch){events.push(patch);}
  };
  vm.createContext(sandbox);
  vm.runInContext(extractFunction(cloudSource,"function setMeta("),sandbox);
  vm.runInContext(extractFunction(cloudSource,"function storeConflict("),sandbox);
  return sandbox;
}
const staleStatus=createSyncStatusSandbox("account-B");
staleStatus.setMeta("account-A",{initialized:true,revision:2},0);
assert.equal(staleStatus.events.length,0,"Account A completion must not emit a status into account B's UI");
assert.equal(staleStatus.marked,0,"Account A completion must not mark account B's local data as cloud-initialized");
const staleConflict=staleStatus.storeConflict("account-A",{students:[{id:"A"}]},{revision:3,server_payload:{students:[]}});
assert.equal(staleStatus.events.length,0,"Account A conflict must not appear in account B's UI");
assert(staleStatus.localStorage.getItem("moalem_sync_conflict_v1_account-A"),"Account A conflict must remain preserved under its own storage key");
assert.equal(staleStatus.localStorage.getItem("moalem_sync_conflict_v1_account-B"),null,"Account A conflict must not be copied into account B's key");
const activeStatus=createSyncStatusSandbox("account-A");
activeStatus.setMeta("account-A",{initialized:true,revision:2},0);
assert.equal(activeStatus.events.length,1,"The active account must still receive its own sync status");
assert.equal(activeStatus.marked,1,"The active account must still be marked cloud-initialized after successful sync");
const unknownGenerationStatus=createSyncStatusSandbox("account-A");
unknownGenerationStatus.localStorage.setItem("moalem_sync_pending_v1_account-A","1");
unknownGenerationStatus.localStorage.setItem("moalem_sync_pending_version_v1_account-A","4");
unknownGenerationStatus.setMeta("account-A",{initialized:true,revision:3});
assert.equal(unknownGenerationStatus.localStorage.getItem("moalem_sync_pending_v1_account-A"),"1","A sync completion without a captured generation must never clear pending local edits");
assert.equal(unknownGenerationStatus.events.at(-1).pending,true,"Unknown-generation completion must continue to report pending work");

const unchangedGenerationStatus=createSyncStatusSandbox("account-A");
unchangedGenerationStatus.localStorage.setItem("moalem_sync_pending_v1_account-A","1");
unchangedGenerationStatus.localStorage.setItem("moalem_sync_pending_version_v1_account-A","4");
unchangedGenerationStatus.setMeta("account-A",{initialized:true,revision:4},4);
assert.equal(unchangedGenerationStatus.localStorage.getItem("moalem_sync_pending_v1_account-A"),null,"A confirmed sync of the exact current generation may clear its pending flag");

const newerGenerationStatus=createSyncStatusSandbox("account-A");
newerGenerationStatus.localStorage.setItem("moalem_sync_pending_v1_account-A","1");
newerGenerationStatus.localStorage.setItem("moalem_sync_pending_version_v1_account-A","5");
newerGenerationStatus.setMeta("account-A",{initialized:true,revision:4},4);
assert.equal(newerGenerationStatus.localStorage.getItem("moalem_sync_pending_v1_account-A"),"1","An edit made during an in-flight sync must remain queued when the older generation completes");
assert.equal(newerGenerationStatus.events.at(-1).pending,true,"A newer local generation must remain visibly pending");




// Local persistence must survive a fresh WebView/JS runtime without network.
function createReloadSandbox(storage, initialState=null){
  let pendingCalls=0;
  const sandbox={
    activeDbKey:"moalem_manager_v1_user-A",
    activeSafetyKey:"moalem_manager_safety_v2_user-A",
    state:initialState||null,
    DEFAULT_STATE:{version:10,settings:{},students:[],attendance:{},grades:[],classes:[],subjects:[]},
    window:{MoalemCloud:{markPending(){pendingCalls++;}}},
    localStorage:{
      getItem(key){return storage.has(key)?storage.get(key):null;},
      setItem(key,value){storage.set(key,String(value));},
      removeItem(key){storage.delete(key);}
    },
    structuredClone,
    console,
    applySettings(){},
    refreshBadge(){},
    toast(){},
    get pendingCalls(){return pendingCalls;}
  };
  vm.createContext(sandbox);
  vm.runInContext(extractFunction(appSource,"function loadState("),sandbox);
  vm.runInContext(extractFunction(appSource,"function persist(options = {})"),sandbox);
  return sandbox;
}
const reloadStorage=new Map();
const firstRuntime=createReloadSandbox(reloadStorage,{
  version:10,settings:{themeKey:"royal-blue"},
  students:[{id:"pupil-001",name:"تلميذ اختبار"}],
  attendance:{"2026-12-24":{"pupil-001":"حاضر"}},
  grades:[{id:"grade-001",studentId:"pupil-001",score:8}]
});
assert.equal(firstRuntime.persist(),true,"A local edit must persist successfully before any cloud operation");
assert.equal(firstRuntime.pendingCalls,1,"A successful local save must queue cloud sync only after storage succeeds");
const secondRuntime=createReloadSandbox(reloadStorage);
secondRuntime.state=secondRuntime.loadState();
assert.equal(secondRuntime.state.students[0].id,"pupil-001","A new runtime must restore the same pupil record from local storage");
assert.equal(secondRuntime.state.attendance["2026-12-24"]["pupil-001"],"حاضر","Attendance must survive an application reload");
assert.equal(secondRuntime.state.grades[0].score,8,"Assessment records must survive an application reload");
assert.equal(secondRuntime.state.settings.themeKey,"royal-blue","User settings must survive an application reload");

// Exercise the actual service-worker fetch handler: an uncached offline script
// must not receive index.html, while an offline navigation may use the shell.
const swHandlers={};
const swCache=new Map([["./index.html",new Response("<html>cached shell</html>",{status:200,headers:{"Content-Type":"text/html"}})]]);
const swSandbox={
  self:{
    location:{origin:"https://moalem.test"},
    clients:{claim:async()=>{}},
    skipWaiting:async()=>{},
    addEventListener(type,handler){swHandlers[type]=handler;}
  },
  caches:{
    async match(key){return swCache.get(typeof key==="string"?key:key.url)||null;},
    async open(){return {async put(key,response){swCache.set(typeof key==="string"?key:key.url,response);}};},
    async keys(){return ["moalem-manager-v17","moalem-manager-v18"];},
    async delete(key){return key==="moalem-manager-v17";}
  },
  URL,Response,
  async fetch(){throw new Error("offline");}
};
vm.createContext(swSandbox);
vm.runInContext(swSource,swSandbox);
async function dispatchFetch(request){
  let responsePromise=null;const waits=[];
  swHandlers.fetch({
    request,
    respondWith(promise){responsePromise=promise;},
    waitUntil(promise){waits.push(promise);}
  });
  const response=await responsePromise;
  await Promise.all(waits);
  return response;
}
const missingScript=await dispatchFetch({method:"GET",url:"https://moalem.test/app.js",mode:"same-origin"});
assert.equal(missingScript.status,503,"An uncached offline JavaScript dependency must return an explicit unavailable response");
assert.match(missingScript.headers.get("Content-Type"),/text\/plain/i,"An unavailable script must not be served as HTML");
assert.doesNotMatch(await missingScript.text(),/<html>/i,"The offline worker must never substitute the HTML shell for a missing script");
const offlineNavigation=await dispatchFetch({method:"GET",url:"https://moalem.test/",mode:"navigate"});
assert.equal(offlineNavigation.status,200,"An offline navigation must fall back to the cached application shell");
assert.match(await offlineNavigation.text(),/cached shell/,"The navigation fallback must return the cached index document");




assert.match(cloudSource,/function clearSyncDebounce\(\) \{\s*if \(syncTimer\) clearTimeout\(syncTimer\);\s*syncTimer = null;/,"The account lifecycle helper must cancel and clear the previous debounce timer");
assert.match(cloudSource,/function setActiveUserId\(userId\) \{[\s\S]*?clearSyncRetry\(true\);[\s\S]*?clearSyncDebounce\(\);[\s\S]*?activeUserId = nextUserId;[\s\S]*?lastStatus = \{[\s\S]*?conflict: null,[\s\S]*?lastError: ""[\s\S]*?lastSuccessAt: meta\?\.lastSuccessAt \|\| ""/,"Switching or signing out must clear stale timers, conflicts and errors, then load only the new account's sync metadata");
assert(appSource.includes("let accountRequestVersion = 0;")
  && appSource.includes("version === accountRequestVersion && root.isConnected")
  && appSource.includes("String(freshUser.id) === String(cachedUser.id)"),
  "Account settings must ignore stale session/profile responses after an auth change or modal close");
assert(appSource.includes("accountRequestVersion++;")&&appSource.includes("event.detail?.session?.user||null"),
  "Auth-state events must invalidate earlier account-profile requests before rendering the new identity");

const conflictResolver=extractFunction(cloudSource,"async function resolveConflict(choice)");
const conflictRecordResolver=extractFunction(cloudSource,"async function resolveConflictRecord(userId, conflict, choice)");
assert.match(conflictResolver,/pendingResolution && conflict\.pendingResolution\.choice !== choice/,"A conflict resolution must not silently switch choices after an attempt starts");
assert.match(conflictResolver,/localStorage\.setItem\(key, JSON\.stringify\(conflict\)\)/,"The selected conflict resolution must be persisted locally before remote completion");
assert.match(conflictRecordResolver,/\.eq\("user_id", userId\)/,"Conflict audit updates must be scoped to the authenticated account");
assert.match(conflictRecordResolver,/Idempotent recovery/,"A lost response after a successful conflict audit update must be recoverable without duplicate resolution");
assert.match(conflictResolver,/if \(activeUserId !== userId\) throw new Error\("تغير الحساب بعد إغلاق سجل التعارض/,"A stale account must not apply a conflict result to the active account's local data");
assert(cloudSource.includes("if (isRetryableAuthError(error)) scheduleSyncRetry(startingUserId);"),"A transient getSession failure must schedule a retry for the still-active account");
assert(cloudSource.includes("const latestSession = await currentSession();")&&cloudSource.includes("await window.MoalemApp.putCurriculumFile(id, data, session.user.id);"),"Downloaded curriculum files must revalidate the account and persist under the authenticated owner");

function createEnsureCurriculumSandbox({switchDuringDownload=false}={}){
  let activeUserId="account-A",putCalls=[];
  const sessionFor=()=>({user:{id:activeUserId}});
  const values=new Map();
  const sandbox={
    activeUserId,
    FILE_MARKER_PREFIX:"moalem_sync_files_v1_",
    CURRICULUM_BUCKET:"moalem-curriculum",
    navigator:{onLine:true},
    async currentSession(){return sessionFor();},
    window:{MoalemApp:{
      async getCurriculumFile(){return null;},
      async putCurriculumFile(id,data,ownerId){putCalls.push({id,data,ownerId});}
    }},
    getClient(){
      return {
        storage:{
          from(){
            return {
              async download(){
                if(switchDuringDownload)activeUserId="account-B";
                return {data:{size:12},error:null};
              }
            };
          }
        }
      };
    },
    userKey:(prefix,id)=>prefix+id,
    localState:()=>({curriculumDocuments:[{id:"book-1",sizeBytes:12,uploadedAt:"2026-12-24"}]}),
    localStorage:{
      getItem(key){return values.has(key)?values.get(key):null;},
      setItem(key,value){values.set(key,String(value));}
    },
    get putCalls(){return putCalls;},
    set activeUserId(value){activeUserId=value;},
    get activeUserId(){return activeUserId;}
  };
  vm.createContext(sandbox);
  vm.runInContext(extractFunction(cloudSource,"async function ensureCurriculumFile("),sandbox);
  return sandbox;
}
const downloadSandbox=createEnsureCurriculumSandbox();
const downloaded=await downloadSandbox.ensureCurriculumFile("book-1");
assert.equal(downloaded.size,12,"A downloaded curriculum book must be returned to the requesting view");
assert.equal(downloadSandbox.putCalls.length,1,"A successful download must be cached once");
assert.equal(downloadSandbox.putCalls[0].ownerId,"account-A","A downloaded book must be stored in the original authenticated account namespace");
const switchedDownloadSandbox=createEnsureCurriculumSandbox({switchDuringDownload:true});
await assert.rejects(switchedDownloadSandbox.ensureCurriculumFile("book-1"),/تغير الحساب أثناء تنزيل الكتاب/,"A download finishing after an account switch must be discarded");
assert.equal(switchedDownloadSandbox.putCalls.length,0,"A stale account download must never be written into local storage");


function createEmailAuthSandbox(){
  const calls=[];
  const auth={
    async signUp(input){calls.push({method:"signUp",input});return {data:{user:{id:"new-user"},session:null},error:null};},
    async signInWithPassword(input){calls.push({method:"signInWithPassword",input});return {data:{user:{id:"new-user"},session:{access_token:"test"}},error:null};},
    async resend(input){calls.push({method:"resend",input});return {data:{},error:null};}
  };
  const sandbox={REDIRECT_URL:"com.alkadisiya.moalem://auth/callback",getClient(){return {auth};},get calls(){return calls;}};
  vm.createContext(sandbox);
  for(const marker of ["function authErrorMessage(","async function signUp(","async function signInWithPassword(","async function resendSignupConfirmation("]){
    vm.runInContext(extractFunction(cloudSource,marker),sandbox);
  }
  return sandbox;
}
const emailAuth=createEmailAuthSandbox();
const created=await emailAuth.signUp({firstName:"Akram",secondName:"Teacher",age:"35",email:"  TEST@Example.COM ",password:"strong-pass"});
assert.equal(created.user.id,"new-user","Email registration must return the created user");
assert.equal(emailAuth.calls[0].input.email,"test@example.com","Email registration must normalize surrounding spaces and case");
assert.equal(emailAuth.calls[0].input.options.emailRedirectTo,"com.alkadisiya.moalem://auth/callback","Confirmation email must return to the Android app callback");
assert.equal(emailAuth.calls[0].input.options.data.full_name,"Akram Teacher","Registration metadata must preserve the entered name");
await emailAuth.resendSignupConfirmation(" TEST@Example.COM ");
assert.equal(emailAuth.calls[1].method,"resend","An unconfirmed account must be able to request a new confirmation email");
assert.equal(emailAuth.calls[1].input.type,"signup","Resend must request the signup confirmation template");
assert.equal(emailAuth.calls[1].input.email,"test@example.com","Confirmation resend must normalize the email address");
await emailAuth.signInWithPassword({email:" TEST@Example.COM ",password:"strong-pass"});
assert.equal(emailAuth.calls[2].input.email,"test@example.com","Password sign-in must use the same normalized email as registration");
assert.match(emailAuth.authErrorMessage({code:"email_address_not_authorized"}),/SMTP مخصص/,"Blocked default SMTP delivery must produce an actionable explanation");
assert.match(emailAuth.authErrorMessage({code:"over_email_send_rate_limit"}),/حد إرسال/,"Email rate limits must not be reported as a generic error");
assert.match(emailAuth.authErrorMessage({code:"email_not_confirmed"}),/لم يؤكد بريده/,"Unconfirmed accounts must be directed to confirmation");
assert.match(emailAuth.authErrorMessage({code:"invalid_credentials"}),/غير صحيح/,"Invalid credentials must have a clear Arabic error");
assert(appSource.includes('id="auth-resend"')&&appSource.includes("resendSignupConfirmation(emailToConfirm)")&&appSource.includes('renderAuthScreen("login", "تم إنشاء سجل الحساب'),"The login UI must expose a resend action after an unconfirmed signup");

console.log("Auth-flow tests passed: Google authentication/progress, proactive token refresh, offline local queue, offline/online recovery, bounded retry backoff, account-switch retry isolation, safe first-account restoration, and per-account curriculum file isolation, offline reload persistence, and service-worker offline fallback.");
