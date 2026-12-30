import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { webcrypto } from "node:crypto";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const indexHTML=fs.readFileSync(path.join(root,"index.html"),"utf8");
const assetSyncScript=fs.readFileSync(path.join(root,"sync-assets.sh"),"utf8");
const serviceWorkerJS=fs.readFileSync(path.join(root,"sw.js"),"utf8");
const arabicFontsManifest=JSON.parse(fs.readFileSync(path.join(root,"assets/fonts/arabic-fonts.json"),"utf8"));
const arabicFontDownloader=fs.readFileSync(path.join(root,"tools/download-arabic-fonts.sh"),"utf8");
const androidAssetVerifier=fs.readFileSync(path.join(root,"tools/verify-android-assets.sh"),"utf8");
const apkAssetVerifier=fs.readFileSync(path.join(root,"tools/verify-apk-assets.sh"),"utf8");
const applicationJS=fs.readFileSync(path.join(root,"app.js"),"utf8");
const reportExportJS=fs.readFileSync(path.join(root,"report-export.js"),"utf8");
const reportFormatsJS=fs.readFileSync(path.join(root,"report-formats.js"),"utf8");
const stylesheetCSS=fs.readFileSync(path.join(root,"styles.css"),"utf8");
const subjectManagementJS=fs.readFileSync(path.join(root,"subject-management.js"),"utf8");
const smartToolsJS=fs.readFileSync(path.join(root,"smart-tools.js"),"utf8");
const assessmentPrintStudioJS=fs.readFileSync(path.join(root,"assessment-print-studio.js"),"utf8");
const cloudAuthSyncJS=fs.readFileSync(path.join(root,"cloud-auth-sync.js"),"utf8");
const androidManifest=fs.readFileSync(path.join(root,"android/app/src/main/AndroidManifest.xml"),"utf8");
const androidMainActivity=fs.readFileSync(path.join(root,"android/app/src/main/java/com/alkadisiya/moalem/MainActivity.java"),"utf8");
const androidAppGradle=fs.readFileSync(path.join(root,"android/app/build.gradle"),"utf8");
const androidGradleProperties=fs.readFileSync(path.join(root,"android/gradle.properties"),"utf8");
const syncMigration=fs.readFileSync(path.join(root,"supabase/migrations/20261205230606_moalem_app_state_sync_foundation.sql"),"utf8");
const storageMigration=fs.readFileSync(path.join(root,"supabase/migrations/20261205231412_moalem_curriculum_storage.sql"),"utf8");
const conflictResolutionMigration=fs.readFileSync(path.join(root,"supabase/migrations/20261222103000_moalem_sync_conflict_resolution_audit.sql"),"utf8");


const arabicFonts=arabicFontsManifest.fonts||[];
if(arabicFontsManifest.license!=="SIL Open Font License 1.1"||arabicFonts.length!==20||new Set(arabicFonts.map(font=>font.key)).size!==20||new Set(arabicFonts.map(font=>font.file)).size!==20||new Set(arabicFonts.map(font=>font.family)).size!==20)throw new Error("يجب تعريف 20 عائلة خط عربية مستقلة بملفات فريدة وترخيص واضح");
if(!arabicFontsManifest.commit||!arabicFontDownloader.includes(arabicFontsManifest.commit))throw new Error("مصدر الخطوط يجب أن يكون مثبتاً على نسخة محددة من Google Fonts");
const themeSaveSource=applicationJS.slice(applicationJS.indexOf("function openThemeSettings()"),applicationJS.indexOf("\nfunction openSocialSettings()",applicationJS.indexOf("function openThemeSettings()")));
if(!themeSaveSource.includes("commitAuditedMutation")||!themeSaveSource.includes("تعذر حفظ المظهر والخط")||themeSaveSource.includes("logOperation(\"تغيير مظهر التطبيق\"")||!themeSaveSource.includes("applySettings();\n      closeModal();"))throw new Error("حفظ المظهر والخط وسجل العملية يجب أن يكونا ذريين ويطبق الثيم بعد النجاح");
if(!applicationJS.includes("ARABIC_FONT_CATALOG")||!applicationJS.includes("appFontFamily")||!applicationJS.includes("font-preview")||!applicationJS.includes("arabicFontFamily"))throw new Error("اختيار الخط العربي والمعاينة والحفظ غير مربوط بالكامل بالإعدادات");

const themeApplySection=applicationJS.slice(applicationJS.indexOf("function applySettings()"),applicationJS.indexOf("\nfunction ",applicationJS.indexOf("function applySettings()")+12));
for(const token of ['setProperty("--on-primary"','setProperty("--on-accent"','setProperty("--danger"','setProperty("--warning"','setProperty("--success"','setProperty("--on-danger"'])if(!themeApplySection.includes(token))throw new Error("ألوان الحالة والتباين يجب أن تتبع الثيم النشط: "+token);

const schoolSettingsSection=applicationJS.slice(applicationJS.indexOf("function openSchoolInfoSettings("),applicationJS.indexOf("\nfunction openLegacySchoolInfoSettings()",applicationJS.indexOf("function openSchoolInfoSettings(")));
const socialSettingsSection=applicationJS.slice(applicationJS.indexOf("function openSocialSettings()"),applicationJS.indexOf("\nfunction openAlerts()",applicationJS.indexOf("function openSocialSettings()")));
for(const [name,section] of [["school",schoolSettingsSection],["social",socialSettingsSection]]){
  if(!section.includes("previousState=state")||!section.includes("state=structuredClone(state)")||!section.includes("if(!persist()){state=previousState")||!section.includes("أُعيدت البيانات السابقة"))throw new Error("إعدادات "+name+" يجب أن تُحفظ كوحدة واحدة مع rollback عند فشل التخزين");
}
if(!schoolSettingsSection.includes("state.notifications.unshift")||!schoolSettingsSection.includes("state.operations.unshift")||!schoolSettingsSection.includes("syncNativeBellSchedule"))throw new Error("تغيير نظام الدوام يجب أن يحفظ أثر العملية والتنبيه مع الإعدادات قبل تحديث Android");

const themeSettingsSection=applicationJS.slice(applicationJS.indexOf("function openThemeSettings()"),applicationJS.indexOf("\nfunction openSocialSettings()",applicationJS.indexOf("function openThemeSettings()")));
if(!themeSettingsSection.includes("applySettings();toast(\"تعذر حفظ تغيير المظهر")||!themeSettingsSection.includes("applySettings();\n      closeModal();"))throw new Error("تغيير الثيم يجب أن يطبق فوراً ويعيد الإعدادات عند فشل الحفظ");

for(const token of [
  'color: var(--on-primary);',
  'color:var(--on-primary);',
  'background:linear-gradient(145deg,var(--primary)',
  'color:var(--on-accent)',
  'background:var(--surface-2)',
  'background:linear-gradient(135deg,var(--accent)'
])if(!stylesheetCSS.includes(token))throw new Error("شاشة الدخول يجب أن تستخدم ألوان الثيم النشط: "+token);

const welcomeSceneStyles=stylesheetCSS.slice(stylesheetCSS.indexOf(".welcome-skip"),stylesheetCSS.indexOf(".welcome-progress span"));
for(const token of ["var(--primary)","var(--primary-2)","var(--accent)","var(--on-primary)","var(--surface-2)","var(--teal)"])if(!welcomeSceneStyles.includes(token))throw new Error("مشهد دخول المعلم يجب أن يتبع ألوان الثيم: "+token);
for(const selector of [".welcome-stage{",".welcome-board{",".welcome-board-content{",".welcome-desk{",".welcome-bag{",".teacher-body{",".teacher-pointer{"]){
  const start=welcomeSceneStyles.indexOf(selector);
  if(start<0)throw new Error("عنصر مشهد الدخول مفقود: "+selector);
  const end=welcomeSceneStyles.indexOf("}",start);
  const block=welcomeSceneStyles.slice(start,end);
  if(!block.includes("var(--"))throw new Error("عنصر مشهد الدخول لا يستخدم ألوان الثيم: "+selector);
}

for(const selector of [".app-header {",".bottom-nav {",".badge {",".toast {",".class-card {",".hero {"]){
  const start=stylesheetCSS.indexOf(selector),end=stylesheetCSS.indexOf("}",start);
  if(start<0||end<0)throw new Error("مكوّن رئيسي مفقود من نظام الثيم: "+selector);
  const block=stylesheetCSS.slice(start,end);
  if(/#[0-9a-f]{3,8}\b|rgba?\(/i.test(block))throw new Error("مكوّن رئيسي ما زال يحتوي لوناً ثابتاً: "+selector);
}

for(const [selector,tokens] of [
  [".class-card {",["var(--accent)","var(--on-accent)","var(--surface)","var(--primary)"]],
  [".class-number {",["var(--on-primary)","var(--primary)","var(--accent)"]],
  [".hero {",["var(--on-primary)","var(--primary)","var(--primary-2)"]],
  [".toast {",["var(--surface-strong)","var(--text)","var(--border)"]],
  [".status-dot.green",["var(--success)"]],
  [".status-dot.yellow",["var(--warning)"]],
  [".status-dot.red",["var(--danger)"]]
]){
  const start=stylesheetCSS.indexOf(selector);
  const end=stylesheetCSS.indexOf("}",start);
  const block=stylesheetCSS.slice(start,end);
  if(start<0||tokens.some(token=>!block.includes(token)))throw new Error("عنصر الواجهة لا يتبع متغيرات الثيم: "+selector);
  if(/#[0-9a-f]{3,8}\b|rgba?\(/i.test(block))throw new Error("عنصر الواجهة يحتوي لوناً ثابتاً: "+selector);
}

if((stylesheetCSS.match(/@font-face/g)||[]).length!==20)throw new Error("يجب تعريف 20 ملف خط محلياً في CSS");
if(stylesheetCSS.includes('font-family:"Noto Naskh Arabic","Traditional Arabic",Tahoma,sans-serif;'))throw new Error("تقرير الطباعة يجب أن يستخدم الخط العربي المحلي المختار لا خطاً نظامياً غير مضمون");
for(const font of arabicFonts){
  if(!stylesheetCSS.includes('font-family: "'+font.family+'"')||!stylesheetCSS.includes('url("assets/fonts/'+font.file+'")'))throw new Error("تعريف CSS مفقود للخط: "+font.key);
  if(!arabicFontDownloader.includes("download_font "+font.slug+" \""+font.source+"\" \""+font.file+"\""))throw new Error("ملف تنزيل الخط مفقود: "+font.key);
  if(!serviceWorkerJS.includes('"./assets/fonts/'+font.file+'"'))throw new Error("الخط غير مدرج في التخزين دون اتصال: "+font.key);
  if(!androidAssetVerifier.includes("assets/fonts/"+font.file))throw new Error("فحص Android لا يتحقق من الخط: "+font.key);
  if(!apkAssetVerifier.includes("assets/assets/fonts/"+font.file)||!apkAssetVerifier.includes("assets/assets/fonts/licenses/"+font.slug+"-OFL.txt"))throw new Error("فحص APK لا يتحقق من ملف الخط وترخيصه: "+font.key);
}
if(!assetSyncScript.includes("tools/download-arabic-fonts.sh")||!assetSyncScript.includes('cp -R "$project_dir/assets/fonts" "$asset_dir/assets/fonts"'))throw new Error("يجب تضمين ملفات الخطوط في أصول Android المحلية");
if(!applicationJS.includes('id="confirm-print"')||!applicationJS.includes('id="close-preview"')||!applicationJS.includes('طباعة التقرير')||!applicationJS.includes('aria-label="أدوات معاينة التقرير"')||!applicationJS.includes('@media print{.print-preview-toolbar{display:none!important}}'))throw new Error("معاينة الطباعة يجب أن تعرض أزرار الطباعة والإغلاق، وتخفي أدوات المعاينة على الورق");
if(applicationJS.includes('setTimeout(()=>window.print(),350)'))throw new Error("نافذة التقرير تطبع تلقائياً قبل إتاحة مراجعة المعاينة");

const navigationRoutes=[...indexHTML.matchAll(/class="nav-item[^\"]*"[^>]*data-route="([^"]+)"|data-route="([^"]+)"[^>]*class="nav-item/g)].map(match=>match[1]||match[2]);
const expectedNavigation=["home","classes","gradebook","materials","timetable"];
if(JSON.stringify(navigationRoutes)!==JSON.stringify(expectedNavigation))throw new Error(`التبويبات الرئيسية: ${navigationRoutes.join("، ")}`);
if(!indexHTML.includes('subject-management.js')||!applicationJS.includes("subjectsInitialized")||!applicationJS.includes("subjectId:row.subjectId||subjectIdForName(row.subject)"))throw new Error("سجل المواد الديناميكي أو تحميله");
if(!assetSyncScript.includes('cp "$project_dir/subject-management.js" "$asset_dir/subject-management.js"')||!serviceWorkerJS.includes('"./subject-management.js"')||!serviceWorkerJS.includes('"./cloud-auth-sync.js"'))throw new Error("تضمين ملفات المواد والمصادقة في Android والعمل دون إنترنت");
if(!indexHTML.includes('id="auth-root"')||!indexHTML.includes('vendor/supabase.js')||!indexHTML.includes('cloud-auth-sync.js'))throw new Error("بوابة الدخول أو تحميل مكتبة المصادقة");
if(!applicationJS.includes("initializeAuthGate()")||!applicationJS.includes("activateAccount")||!applicationJS.includes("window.MoalemApp"))throw new Error("حماية الوصول وربط بيانات الحساب");
if(!cloudAuthSyncJS.includes('flowType: "pkce"')||!cloudAuthSyncJS.includes('sync_moalem_app_state')||!cloudAuthSyncJS.includes("emailRedirectTo")||!cloudAuthSyncJS.includes("markPending")||!cloudAuthSyncJS.includes("syncRequested")||!cloudAuthSyncJS.includes("filesSyncing")||!cloudAuthSyncJS.includes("waitForCurrentSync")||!cloudAuthSyncJS.includes("resolveConflict")||!applicationJS.includes("setActiveUserId")||!applicationJS.includes("enterAccount"))throw new Error("المصادقة الآمنة أو المزامنة التلقائية أو معالجة التعارض");
if(!androidManifest.includes('android:scheme="com.alkadisiya.moalem"')||!androidManifest.includes('android:host="auth"')||!androidManifest.includes('android:path="/callback"'))throw new Error("مسار عودة Google إلى Android");
if(!androidAppGradle.includes('androidx.credentials:credentials:1.3.0')||!androidAppGradle.includes('androidx.credentials:credentials-play-services-auth:1.3.0')||!androidAppGradle.includes('googleid:1.1.1')||!androidGradleProperties.includes('android.useAndroidX=true'))throw new Error("مكتبات Google Credential Manager أو إعداد AndroidX");
if(!androidMainActivity.includes('GOOGLE_WEB_CLIENT_ID = "130736194566-6jhl6jtc1p9cb6159gl6g84c998pi2sf.apps.googleusercontent.com"')||!androidMainActivity.includes('CredentialManager.create')||!androidMainActivity.includes('setFilterByAuthorizedAccounts(authorizedOnly)')||!androidMainActivity.includes('setServerClientId(GOOGLE_WEB_CLIENT_ID)')||!androidMainActivity.includes('reportNativeGoogleToken'))throw new Error("اختيار حساب Google الأصلي داخل Android");
if(!cloudAuthSyncJS.includes('window.Android.signInWithGoogle(forcePicker)')||!cloudAuthSyncJS.includes('auth.signInWithIdToken')||!cloudAuthSyncJS.includes('handleNativeGoogleToken')||!androidMainActivity.includes('requestGoogleCredential(manager, !forceAccountSelection)')||!androidMainActivity.includes('clearCredentialStateAsync')||!androidMainActivity.includes('new ClearCredentialStateRequest()'))throw new Error("ربط رمز Google الأصلي وتبديل الحسابات وتسجيل الخروج مع Supabase");
if(!applicationJS.includes('sync-connect-google')||!applicationJS.includes('sync-account-name')||!applicationJS.includes('sync-signout')||!applicationJS.includes('تبديل حساب Google'))throw new Error("إدارة حساب Google من الإعدادات");
if(!applicationJS.includes('moalem-native-google-signed-in')||!applicationJS.includes('cloud.signOut()'))throw new Error("تحديث بيانات الحساب وتسجيل الخروج من الإعدادات");
const authErrorHandlerStart=applicationJS.indexOf('window.addEventListener("moalem-auth-error", event => {');
const authErrorHandlerEnd=applicationJS.indexOf("\n  });",authErrorHandlerStart);
const authErrorHandler=applicationJS.slice(authErrorHandlerStart,authErrorHandlerEnd);
if(authErrorHandlerStart<0||!authErrorHandler.includes("if (appStarted && activeAccountId) return;"))throw new Error("إلغاء تبديل حساب Google يجب ألا يخفي جلسة الحساب الحالية");
const enterAccountStart=applicationJS.indexOf("function enterAccount(user) {");
const enterAccountEnd=applicationJS.indexOf("\nfunction initializeAuthGate()",enterAccountStart);
const enterAccountSource=applicationJS.slice(enterAccountStart,enterAccountEnd);
const cachedLoginBranch=enterAccountSource.indexOf("if (accountHadLocalData) {");
const loadingBranch=enterAccountSource.indexOf('renderAuthScreen("loading"');
if(enterAccountStart<0||enterAccountEnd<0||cachedLoginBranch<0||loadingBranch<0||cachedLoginBranch>loadingBranch||!enterAccountSource.slice(cachedLoginBranch,loadingBranch).includes("startApp();")||!enterAccountSource.slice(cachedLoginBranch,loadingBranch).includes("window.MoalemCloud.syncNow()"))throw new Error("الحساب ذو البيانات المحلية يجب أن يظهر فوراً مع استمرار المزامنة في الخلفية");
if(!applicationJS.includes('window.addEventListener("moalem-sync-status"')||!applicationJS.includes("جارٍ استعادة بيانات المدرسة"))throw new Error("يجب عرض مرحلة استعادة بيانات الحساب أثناء انتظار المزامنة الأولى");
if(!cloudAuthSyncJS.includes("userKey(PENDING_VERSION_KEY, userId)")||!cloudAuthSyncJS.includes("userKey(PENDING_VERSION_KEY, activeUserId)")||cloudAuthSyncJS.includes("localStorage.getItem(PENDING_VERSION_KEY)")||cloudAuthSyncJS.includes("localStorage.setItem(PENDING_VERSION_KEY,"))throw new Error("عداد تغييرات المزامنة يجب أن يكون معزولاً لكل حساب");
if(!cloudAuthSyncJS.includes("Supabase ID-token exchange succeeded in ")||!cloudAuthSyncJS.includes("Date.now() - startedAt"))throw new Error("يجب تسجيل زمن تبادل رمز Google لتشخيص البطء");
if(!cloudAuthSyncJS.includes("let nativeGoogleSignInPromise = null")||!cloudAuthSyncJS.includes('window.addEventListener("moalem-native-google-signed-in", onSuccess)')||!cloudAuthSyncJS.includes('window.addEventListener("moalem-auth-error", onError)')||!cloudAuthSyncJS.includes("120000")||!cloudAuthSyncJS.includes("nativeGoogleSignInPromise = pending.finally"))throw new Error("طلب Google الأصلي يجب أن ينتظر نتيجة الاختيار ويمنع الطلبات المكررة ويحرر نفسه عند النجاح أو الفشل");
if(!applicationJS.includes('"تم ربط حساب Google بنجاح."')||!applicationJS.includes('"تم تبديل حساب Google بنجاح."'))throw new Error("رسائل ربط الحساب وتبديله يجب ألا تظهر قبل اكتمال المصادقة");
if(!applicationJS.includes('connectButton.textContent="بانتظار اختيار حساب Google..."')||!applicationJS.includes('if(connectButton.textContent==="بانتظار اختيار حساب Google...")connectButton.textContent=previousLabel'))throw new Error("زر ربط Google يجب أن يعرض حالة الانتظار ويستعيد عنوانه دون الكتابة فوق بيانات الحساب");
if(!androidMainActivity.includes("googleAuthStartedAtMs = System.currentTimeMillis()")||!androidMainActivity.includes('entry.append(" | elapsed=").append(elapsedMs).append("ms")'))throw new Error("تشخيص Google يجب أن يقيس زمن كل مرحلة من بدء الاختيار حتى استلام الرمز");
if(!androidMainActivity.includes("extends FragmentActivity")||!androidMainActivity.includes("BiometricPrompt")||!androidMainActivity.includes("onResume()")||!androidMainActivity.includes("onPause()")||!androidMainActivity.includes("onPageFinished(WebView view, String url)")||!androidMainActivity.includes("initialLockCheckDone")||!androidMainActivity.includes("if (isAppLockEnabled()) authenticateAppLock();")||!androidMainActivity.includes("saveAppLockPin")||!androidMainActivity.includes("verifyAppLockPin")||!androidMainActivity.includes("getAppLockPinLockoutSeconds")||!androidMainActivity.includes("app_lock_pin_failed_attempts")||!androidMainActivity.includes("setAppLockEnabled"))throw new Error("قفل Android يجب أن يحمي التشغيل الأول والعودة من الخلفية مع PIN ومهلة للمحاولات");
if(!androidAppGradle.includes("androidx.biometric:biometric:1.1.0")||!androidAppGradle.includes("androidx.fragment:fragment:1.8.5"))throw new Error("اعتماديات AndroidX Biometric وFragment");
if(!applicationJS.includes("function openAppLockSettings()")||!applicationJS.includes("function requireAppLockPin()")||!applicationJS.includes("window.MoalemAppLock")||!applicationJS.includes("رمز PIN الحالي للتأكيد")||!applicationJS.includes("getAppLockPinLockoutSeconds")||!applicationJS.includes("قفل التطبيق"))throw new Error("واجهة إعداد قفل التطبيق أو تأكيد PIN الحالي أو مسار PIN الاحتياطي");

if(!androidMainActivity.includes("BiometricManager.Authenticators.BIOMETRIC_WEAK")||!androidMainActivity.includes("setNegativeButtonText(\"استخدام رمز PIN\")")||!androidMainActivity.includes("onAuthenticationError")||!androidMainActivity.includes("notifyPinRequired()"))throw new Error("يجب توفير خيار PIN الاحتياطي عند تعذر البصمة أو إلغاء نافذة التحقق الحيوي");
if(!androidMainActivity.includes("AES/GCM/NoPadding")||!androidMainActivity.includes("AndroidKeyStore")||!androidMainActivity.includes("setRandomizedEncryptionRequired(true)")||!androidMainActivity.includes("MessageDigest.isEqual"))throw new Error("يجب تشفير PIN بمفتاح Android Keystore والتحقق بمقارنة ثابتة الزمن");
if(!androidMainActivity.includes("attempts >= 5")||!androidMainActivity.includes("lockoutDurations = {30_000L, 60_000L, 300_000L, 900_000L}")||!androidMainActivity.includes("app_lock_pin_lockout_level")||!androidMainActivity.includes("app_lock_pin_lockout_until"))throw new Error("يجب فرض مهلة تصاعدية محفوظة بعد خمس محاولات PIN خاطئة");
if(!applicationJS.includes("app-lock-panel")||!applicationJS.includes("app-lock-methods")||!applicationJS.includes("app-lock-state")||!applicationJS.includes("التحقق الحيوي من الجهاز")||!applicationJS.includes("بديل احتياطي مشفّر"))throw new Error("واجهة الأمان لا تعرض حالة القفل وطريقتي الحماية بوضوح");
const appLockCssBlock=stylesheetCSS.slice(stylesheetCSS.indexOf("/* App security settings"));
for(const token of ["var(--primary-2)","var(--accent)","var(--surface)","var(--surface-2)","var(--text)","var(--muted)","var(--success)","var(--danger)","var(--border)"])if(!appLockCssBlock.includes(token))throw new Error("ألوان واجهة الأمان لا تتبع الثيم: "+token);
if(/#[0-9a-f]{3,8}\b|rgba?\(/i.test(appLockCssBlock))throw new Error("واجهة الأمان تحتوي ألواناً ثابتة بدلاً من متغيرات الثيم");


if(!syncMigration.includes("enable row level security")||!syncMigration.includes("auth.uid()")||!syncMigration.includes("sync_moalem_app_state"))throw new Error("حماية قاعدة بيانات المزامنة");
if(!conflictResolutionMigration.includes("grant update (resolved_at, resolution)")||!conflictResolutionMigration.includes("resolved_at is null")||!conflictResolutionMigration.includes("resolution in ('local', 'cloud')")||!conflictResolutionMigration.includes("security invoker")||!conflictResolutionMigration.includes("'conflict_id', v_conflict_id"))throw new Error("ترحيل سجل التعارض يجب أن يقيد تحديث القرار بمالك السجل ويحفظ معرف التعارض دون كشف صلاحية تعديل النسخ");
if(!cloudAuthSyncJS.includes("result.conflict_id")||!cloudAuthSyncJS.includes("resolveConflictRecord")||!cloudAuthSyncJS.includes(".is(\"resolved_at\", null)")||!cloudAuthSyncJS.includes("pendingResolution")||!cloudAuthSyncJS.includes("exactMatches.length !== 1"))throw new Error("معالجة التعارض يجب أن تربط معرف السجل وتستعيد السجلات القديمة بصورة فريدة وتحتفظ بالتعارض عند فشل الإغلاق");
if(!cloudAuthSyncJS.includes(".update({ resolved_at: new Date().toISOString(), resolution: choice })")||!cloudAuthSyncJS.includes(".eq(\"user_id\", userId)")||!cloudAuthSyncJS.includes(".select(\"id\")"))throw new Error("إغلاق التعارض يجب أن يكون مقيّداً بملكية المستخدم وأن يتحقق من نجاح تحديث سجل التدقيق");
if(!cloudAuthSyncJS.includes("cleanPayload(conflict.localPayload)")||!cloudAuthSyncJS.includes("applyCloudState(conflict.localPayload)")||!cloudAuthSyncJS.includes("conflict.pendingResolution.choice !== choice"))throw new Error("يجب اعتماد النسخة المحلية المحفوظة وعدم تبديل خيار التعارض بعد بدء اعتماده");
if(!cloudAuthSyncJS.includes(".not(\"resolved_at\", \"is\", null)")||!cloudAuthSyncJS.includes("closed.resolution === choice"))throw new Error("إعادة محاولة إغلاق التعارض يجب أن تتحقق من الإغلاق السابق بشكل idempotent");
if(!cloudAuthSyncJS.includes("conflict.pendingResolution = { choice: \"local\"")||!cloudAuthSyncJS.includes("conflict.pendingResolution = { choice: \"cloud\""))throw new Error("إعادة المحاولة بعد فشل تحديث سجل التدقيق يجب ألا تعيد كتابة النسخة أو تفقد قرار المستخدم");
if(cloudAuthSyncJS.includes('after applying the cloud version')||cloudAuthSyncJS.includes('after saving the local version'))throw new Error("لا تترك تعارضاً محلياً بعد نجاح إغلاق سجل التدقيق السحابي");
if(!storageMigration.includes("public, false")&&!storageMigration.includes("false, 104857600"))throw new Error("حاوية الكتب ليست خاصة");
if(!storageMigration.includes("storage.foldername(name)")||!storageMigration.includes("moalem-curriculum"))throw new Error("سياسات عزل ملفات الكتب");
if(!cloudAuthSyncJS.includes("syncCurriculumFiles")||!cloudAuthSyncJS.includes("payload?.curriculumArchive")||!cloudAuthSyncJS.includes(".storage.from(CURRICULUM_BUCKET)")||!cloudAuthSyncJS.includes("ensureCurriculumFile")||!cloudAuthSyncJS.includes("PENDING_VERSION_KEY")||!applicationJS.includes("getCurriculumFile")||!applicationJS.includes("queueCurriculumFileDeletion"))throw new Error("مزامنة ملفات PDF وحفظ التعديلات المتزامنة");
if(!applicationJS.includes('db.transaction(["pdfs","pageText"],"readwrite")')||!applicationJS.includes("IDBKeyRange.bound")||!applicationJS.includes("delete state.curriculumAnnotations[id]")||!applicationJS.includes("استعادة سجل كتاب بعد فشل حذف الملف")||!applicationJS.includes("commitAuditedMutation"))throw new Error("حذف مورد PDF يجب أن ينظف الملف وفهرسة الصفحات والملاحظات مع حفظ ذري وتعويض عند فشل حذف الملف");

if(indexHTML.includes('data-route="attendance"')||indexHTML.includes('data-route="homework"')||indexHTML.includes('data-route="behavior"'))throw new Error("قسم متابعة ظاهر في التنقل الرئيسي");
if(!applicationJS.includes('id="teacher-releases"')||!applicationJS.includes('assessment:"نصف السنة"')||!applicationJS.includes('assessment:"نهاية السنة"'))throw new Error("روابط الجدول أو الامتحانات النهائية");
if(!indexHTML.includes('class="teacher-name-banner"')||!applicationJS.includes('id="home-start-daily"')||!applicationJS.includes('id="class-primary-subject"'))throw new Error("واجهة الاسم أو التفقد أو المادة المثبتة");
if(!applicationJS.includes('id="quota-target"')||!applicationJS.includes('id="add-quota-row"')||!applicationJS.includes('class="quota-teacher"'))throw new Error("واجهة مواد وحصص الصف الجديدة");
if(!applicationJS.includes('data-go="subjectsPeriods"')||!applicationJS.includes('data-go="scheduleGenerator"')||!applicationJS.includes('data-school-settings-tab="schedule"'))throw new Error("تبويبات المواد أو التوليد أو دوام المدرسة");
if(!applicationJS.includes('id="generate-full-schedule"')||!applicationJS.includes('id="print-full-schedule"')||!applicationJS.includes('full-schedule-table'))throw new Error("توليد الجدول الكامل أو طباعته");
if(!applicationJS.includes('function renderMaterials()')||!applicationJS.includes('id="upload-curriculum"')||!applicationJS.includes('id="ai-generate-form"'))throw new Error("تبويب المواد أو إدارة PDF أو التخطيط الذكي");
if(!smartToolsJS.includes("function buildDynamicCurriculumCatalog()")||!smartToolsJS.includes("buildDynamicCurriculumCatalog()"))throw new Error("كتالوج الموارد يجب أن يُبنى من سجل المواد الديناميكي");
if(!applicationJS.includes("const homeSubjects=visibleClasses().flatMap")||!applicationJS.includes("activeSubjectsForGrade(gradeLevel)"))throw new Error("الرئيسية يجب أن تعرض المواد المفعّلة للصفوف الظاهرة من سجل المواد");
if(!applicationJS.includes('calendarDateDisplay: "toggle"')||!applicationJS.includes('calendarDigits: "latn"')||!applicationJS.includes('hijriCalendar: "islamic-umalqura"')||!applicationJS.includes("calendarRemindersEnabled: false")||!applicationJS.includes('"موعد شخصي"')||!applicationJS.includes("state.settings.hijriCalendar")||!applicationJS.includes("state.settings.calendarDigits"))throw new Error("إعدادات التقويم يجب أن تستخدم التبديل وأم القرى والأرقام الغربية وتعطيل التنبيهات وأنواع الأحداث المعتمدة");
if(!applicationJS.includes("calendar-month-grid")||!applicationJS.includes("data-calendar-shift")||!applicationJS.includes("data-calendar-day")||!applicationJS.includes("data-calendar-event")||!applicationJS.includes("calendar-legend"))throw new Error("التقويم يجب أن يعرض شبكة شهرية تفاعلية مع التنقل بين الأشهر وتحديد اليوم وفتح الحدث ودليل الألوان");
if(!applicationJS.includes("scheduleForDate")||!applicationJS.includes("calendar-lesson-count")||!applicationJS.includes("scheduleItemForDate")||!stylesheetCSS.includes(".calendar-lesson-count"))throw new Error("التقويم يجب أن يربط كل يوم بالحصص الفعلية من الجدول الأسبوعي مع مراعاة البدائل والعطل");
if(!stylesheetCSS.includes(".calendar-month-grid")||!stylesheetCSS.includes(".calendar-day.is-today")||!stylesheetCSS.includes("var(--warning)")||!stylesheetCSS.includes("var(--success)")||!stylesheetCSS.includes("var(--accent)"))throw new Error("ألوان شبكة التقويم يجب أن تتبع متغيرات الثيم النشط مع تمييز اليوم الحالي");
if(!applicationJS.includes('id="copy-quota-to-all"')||!applicationJS.includes('CURRICULUM_BOOK_CATALOG')||!applicationJS.includes('startInterventionFeedback'))throw new Error("نسخ المواد أو سجل الكتب أو حلقة التدخل");
if(!applicationJS.includes('function renderPdfReader()')||!smartToolsJS.includes('function renderSmartTools()')||!smartToolsJS.includes('SMART_TEACHER_TOOLS'))throw new Error("قارئ PDF أو أدوات المعلم الذكي");
const appGlobalFunctions=new Set([...applicationJS.matchAll(/^(?:async )?function ([A-Za-z_$][A-Za-z0-9_$]*) *[(]/gm)].map(match=>match[1]));
const shadowedSmartFunctions=[...smartToolsJS.matchAll(/^(?:async )?function ([A-Za-z_$][A-Za-z0-9_$]*) *[(]/gm)].map(match=>match[1]).filter(name=>appGlobalFunctions.has(name));
if(shadowedSmartFunctions.length)throw new Error("ملف smart-tools.js يستبدل دوال التطبيق الرئيسية: "+shadowedSmartFunctions.join("، "));

if(!applicationJS.includes('class="optional-student-fields"')||!applicationJS.includes('function openAIProviderSettings()'))throw new Error("المعلومات الاختيارية أو إعداد Gemini");
if(applicationJS.includes('النصاب الأسبوعي'))throw new Error("إضافة المعلم ما زالت تطلب النصاب");
const classList={toggle:()=>{},add:()=>{},remove:()=>{}};
const context={console,structuredClone,Intl,Date,Math,JSON,Number,String,Array,Object,Map,Set,Uint8Array,TextEncoder,TextDecoder,crypto:webcrypto,btoa:value=>Buffer.from(value,"binary").toString("base64"),atob:value=>Buffer.from(value,"base64").toString("binary"),localStorage:{getItem:()=>null,setItem:()=>{}},sessionStorage:{getItem:()=>null,setItem:()=>{},removeItem:()=>{}},document:{body:{classList,dataset:{}},createElement:()=>({}),head:{appendChild:()=>{}},documentElement:{style:{setProperty:()=>{}}},addEventListener:()=>{},getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[]},window:{scrollTo:()=>{}},navigator:{},location:{protocol:"http:"},setTimeout,clearTimeout};
vm.createContext(context);vm.runInContext(`${applicationJS}\n${subjectManagementJS}\n${smartToolsJS}`,context);vm.runInContext(assessmentPrintStudioJS,context);
vm.runInContext("ensureSubjectRegistry()",context);

const studentReportFidelityCheck=vm.runInContext(`(()=>{
  const original={students:state.students,classes:state.classes,grades:state.grades,dailySessions:state.dailySessions,attendance:state.attendance,homework:state.homework,behavior:state.behavior,settings:state.settings};
  state.classes=[{id:"report-class",grade:"الرابع"}];
  state.students=[{id:"report-pupil",classId:"report-class",fullName:"تلميذ التقرير",phone:"07800000000"}];
  state.settings={...state.settings,academicYear:"2026-2027",teacherName:"المعلم",schoolName:"المدرسة"};
  state.grades=[
    {key:"d1",studentId:"report-pupil",classId:"report-class",subject:"العلوم",assessment:"يومي",date:"2026-12-06",score:9,maxScore:9},
    {key:"d2",studentId:"report-pupil",classId:"report-class",subject:"العلوم",assessment:"يومي",date:"2026-12-07",score:6.3,maxScore:9}
  ];
  state.dailySessions={
    "2026-12-06|report-class":{date:"2026-12-06",classId:"report-class",subject:"العلوم",records:{"report-pupil":{status:"حاضر",dailyTotal:9,skill:"القراءة",notebookRequired:true,notebookCompleted:true,activityRequired:true,activityCompletion:"half",activityStatus:"نصف",behavior:"إيجابي",note:"ملاحظة"}}}
  };
  state.attendance={"2026-12-06|report-class":{"report-pupil":{status:"حاضر"}}};
  state.homework={"2026-12-06|report-class|العلوم":{"report-pupil":{notebook:true,activityRequired:true,activityCompletion:"half"}}};
  state.behavior=[{studentId:"report-pupil",date:"2026-12-06",kind:"إيجابي"}];
  const records=studentInspectionRecords("report-pupil","report-class","2026-12","العلوم");
  const table=renderStudentInspectionTable(records);
  const message=buildStudentProgressMessage(state.students[0],"العلوم","2026-12");
  const summary=summaryForStudent("report-pupil","العلوم","2026-12");
  const output={
    summaryDaily:summary.daily,
    summaryWeekly:summary.weekly,
    tableDateCount:(table.match(/2026-12-06/g)||[]).length,
    tableHasScale:table.includes("الدرجة /9"),
    tableHasScore:table.includes(">٩</td>"),
    tableHasHomework:table.includes("نصف"),
    tableHasSkill:table.includes("القراءة"),
    messageHasDaily10:message.includes("التقييم اليومي: ٨٫٥ / 10"),
    messageHasWeekly10:message.includes("المعدل الأسبوعي: ٩ / 10"),
    messageHasInspection:message.includes("الدرجة 9/9"),
    messageHasBehavior:message.includes("السلوك: إيجابي"),
    messageHasNote:message.includes("ملاحظة: ملاحظة")
  };
  state.students=original.students;state.classes=original.classes;state.grades=original.grades;state.dailySessions=original.dailySessions;state.attendance=original.attendance;state.homework=original.homework;state.behavior=original.behavior;state.settings=original.settings;
  return output;
})()`,context);
if(studentReportFidelityCheck.summaryDaily!==8.5||studentReportFidelityCheck.summaryWeekly!==9)throw new Error("ملخص التقرير يجب أن يحول درجات التفقد من 9 إلى 10 ويطبق التقريب الأسبوعي");
const summaryRecalculationCheck=vm.runInContext(`(()=>{
 const original=state.grades;
 state.grades=[
  {studentId:"recalc-pupil",subject:"العلوم",assessment:"يومي",date:"2026-12-06",score:10,maxScore:10},
  {studentId:"recalc-pupil",subject:"العلوم",assessment:"يومي",date:"2026-12-07",score:7,maxScore:10},
  {studentId:"recalc-pupil",subject:"العلوم",assessment:"يومي",date:"2026-12-08",score:5,maxScore:10},
  {studentId:"recalc-pupil",subject:"العلوم",assessment:"يومي",date:"2026-12-09",score:8,maxScore:10}
 ];
 const before=summaryForStudent("recalc-pupil","العلوم","2026-12");
 state.grades=state.grades.filter(g=>g.date!=="2026-12-09");
 const afterDelete=summaryForStudent("recalc-pupil","العلوم","2026-12");
 state.grades.push({studentId:"recalc-pupil",subject:"العلوم",assessment:"يومي",date:"2026-12-09",score:6,maxScore:10});
 const afterEdit=summaryForStudent("recalc-pupil","العلوم","2026-12");
 state.grades=original;
 return {before,afterDelete,afterEdit};
})()`,context);
if(summaryRecalculationCheck.before.weekly!==8||summaryRecalculationCheck.afterDelete.weekly!==7||summaryRecalculationCheck.afterEdit.weekly!==7)throw new Error("يجب إعادة حساب المعدل الأسبوعي فور تعديل أو حذف تقييم يومي دون الاحتفاظ بالقيمة القديمة");
const dailySummaryConsistencyCheck=vm.runInContext(`(()=>{
 const original=state.grades;
 state.grades=[
  {studentId:"daily-pupil",subject:"العلوم",assessment:"يومي",date:"2026-12-06",score:6,maxScore:10,updatedAt:"2026-12-06T08:00:00Z"},
  {studentId:"daily-pupil",subject:"العلوم",assessment:"يومي",date:"2026-12-06",score:10,maxScore:10,updatedAt:"2026-12-06T09:00:00Z"},
  {studentId:"daily-pupil",subject:"العلوم",assessment:"يومي",date:"2026-12-07",score:8,maxScore:10},
  {studentId:"daily-pupil",subject:"العلوم",assessment:"يومي",date:"2026-12-11",score:0,maxScore:10}
 ];
 const summary=summaryForStudent("daily-pupil","العلوم","2026-12");
 state.grades=original;return summary;
})()`,context);
if(dailySummaryConsistencyCheck.daily!==9||dailySummaryConsistencyCheck.weekly!==9)throw new Error("المعدل اليومي والأسبوعي يجب أن يستبعدا الجمعة والسبت ويحتسبا آخر تعديل لليوم مرة واحدة");

if(studentReportFidelityCheck.tableDateCount!==1||!studentReportFidelityCheck.tableHasScale||!studentReportFidelityCheck.tableHasScore||!studentReportFidelityCheck.tableHasHomework||!studentReportFidelityCheck.tableHasSkill)throw new Error("جدول التفقد المطبوع يجب أن يعرض كل تفاصيل اليوم بمقياس /9 دون تكرار");
if(!studentReportFidelityCheck.messageHasDaily10||!studentReportFidelityCheck.messageHasWeekly10||!studentReportFidelityCheck.messageHasInspection||!studentReportFidelityCheck.messageHasBehavior||!studentReportFidelityCheck.messageHasNote)throw new Error("تقرير ولي الأمر يجب أن يطابق درجات الملخص وتفاصيل التفقد والسلوك والملاحظة");

const classScopedRecordCheck=vm.runInContext(`(()=>{
 const pupil={id:"scope-pupil",classId:"class-new",classHistory:[{fromClassId:"class-old",toClassId:"class-new"}]};
 return {
  oldAttendanceLike:studentRecordBelongsToCurrentClass(pupil,{classId:"class-old"}),
  newRecord:studentRecordBelongsToCurrentClass(pupil,{classId:"class-new"}),
  legacyUnscoped:studentRecordBelongsToCurrentClass(pupil,{date:"2026-12-01"}),
  firstClassLegacy:studentRecordBelongsToCurrentClass({id:"legacy-pupil",classId:"class-old"},{date:"2026-12-01"})
 };
})()`,context);
if(classScopedRecordCheck.oldAttendanceLike||!classScopedRecordCheck.newRecord||classScopedRecordCheck.legacyUnscoped||!classScopedRecordCheck.firstClassLegacy)throw new Error("يجب عزل سجلات السلوك غير المصنفة بعد انتقال الصف مع الإبقاء على السجلات القديمة قبل أي انتقال");

const transferIsolationCheck=vm.runInContext(`(()=>{
 const originalStudents=state.students,originalGrades=state.grades;
 state.students=[{id:"moved-pupil",classId:"class-new",classHistory:[{fromClassId:"class-old",toClassId:"class-new",at:"2026-12-20T09:00:00Z"}]}];
 state.grades=[
  {studentId:"moved-pupil",classId:"class-old",subject:"العلوم",assessment:"يومي",date:"2026-12-06",score:10,maxScore:10},
  {studentId:"moved-pupil",classId:"class-new",subject:"العلوم",assessment:"يومي",date:"2026-12-07",score:7,maxScore:10},
  {studentId:"moved-pupil",classId:"class-old",subject:"العلوم",assessment:"نصف السنة",date:"2026-06-01",score:9,maxScore:10},
  {studentId:"moved-pupil",classId:"class-new",subject:"العلوم",assessment:"نصف السنة",date:"2026-12-20",score:6,maxScore:10}
 ];
 const result=summaryForStudent("moved-pupil","العلوم","2026-12");
 const historical=state.grades.filter(g=>g.studentId==="moved-pupil"&&g.classId==="class-old").length;
 state.students=originalStudents;state.grades=originalGrades;
 return {result,historical};
})()`,context);
if(transferIsolationCheck.result.daily!==7||transferIsolationCheck.result.half!==6||transferIsolationCheck.historical!==2)throw new Error("يجب عزل درجات الصف السابق عن معدلات الصف الحالي مع الاحتفاظ بالسجلات التاريخية");

const printableTransferIsolationCheck=vm.runInContext(`(()=>{
 const original={students:state.students,classes:state.classes,grades:state.grades,behavior:state.behavior};
 state.classes=[{id:"print-old",grade:"الأول",name:"الصف القديم"},{id:"print-new",grade:"الأول",name:"الصف الحالي"}];
 state.students=[{id:"print-moved",classId:"print-new",classHistory:[{fromClassId:"print-old",toClassId:"print-new",at:"2026-12-15"}]}];
 state.grades=[
  {studentId:"print-moved",classId:"print-old",subject:"اللغة العربية",assessment:"شهري",date:"2026-12-10",score:2},
  {studentId:"print-moved",classId:"print-new",subject:"اللغة العربية",assessment:"شهري",date:"2026-12-11",score:8}
 ];
 state.behavior=[
  {studentId:"print-moved",classId:"print-old",date:"2026-12-10",kind:"يحتاج متابعة",points:-2},
  {studentId:"print-moved",classId:"print-new",date:"2026-12-11",kind:"إيجابي",points:1}
 ];
 const row=monthlyRegisterData("print-moved","اللغة العربية","2026-12")[3];
 const result={monthly:row.monthly,behavior:row.behavior};
 state.students=original.students;state.classes=original.classes;state.grades=original.grades;state.behavior=original.behavior;
 return result;
})()`,context);
if(printableTransferIsolationCheck.monthly!==8||printableTransferIsolationCheck.behavior!=="جيد")throw new Error("يجب أن تستبعد السجلات المطبوعة درجات وسلوك الصف السابق بعد انتقال التلميذ");

const idlessRestoreIdempotencyCheck=vm.runInContext(`(()=>{
 const fixture={grades:[{studentId:"legacy-pupil",date:"2026-12-01",score:5}],behavior:[],parentContacts:[]};
 const item={student:{id:"legacy-pupil"},linkedRecords:{arrays:{
  grades:[
   {studentId:"legacy-pupil",date:"2026-12-02",score:7},
   {studentId:"legacy-pupil",date:"2026-12-02",score:7},
   {id:"grade-with-id",studentId:"legacy-pupil",date:"2026-12-03",score:8},
   {id:"grade-with-id",studentId:"legacy-pupil",date:"2026-12-03",score:8}
  ]},maps:{}}};
 restoreStudentLinkedRecords(fixture,item);
 const once=fixture.grades.length;
 restoreStudentLinkedRecords(fixture,item);
 return {once,twice:fixture.grades.length,idless:fixture.grades.filter(row=>row.date==="2026-12-02").length,identified:fixture.grades.filter(row=>row.id==="grade-with-id").length,original:fixture.grades.some(row=>row.date==="2026-12-01")};
})()`,context);
if(idlessRestoreIdempotencyCheck.once!==3||idlessRestoreIdempotencyCheck.twice!==3||idlessRestoreIdempotencyCheck.idless!==1||idlessRestoreIdempotencyCheck.identified!==1||!idlessRestoreIdempotencyCheck.original)throw new Error("استعادة سجلات قديمة بلا معرفات يجب أن تكون آمنة من التكرار وتحافظ على سجلات التلميذ الحالية");

const studentTrashRoundTripCheck=vm.runInContext(`(()=>{
  const studentId="trash-pupil",otherId="other-pupil";
  const fixture={
    grades:[{id:"g1",studentId,score:8},{id:"g2",studentId:otherId,score:6}],
    behavior:[{id:"b1",studentId,kind:"إيجابي"}],
    parentContacts:[{id:"pc1",studentId,name:"ولي الأمر"}],
    interventionFeedback:[{id:"if1",studentId,score:1}],
    plans:[{id:"pl1",studentId,title:"خطة"}],
    aiPlans:[{id:"ai1",studentId,title:"خطة ذكية"}],
    aiToolHistory:[{id:"ah1",studentId,action:"تقرير"}],
    notifications:[{id:"n1",studentId,title:"تنبيه"}],
    announcements:[{id:"an1",studentId,title:"إعلان"}],
    attendance:{"2026-12-27|c1":{[studentId]:{status:"حاضر"},[otherId]:{status:"غائب"}}},
    homework:{"2026-12-27|c1|العلوم":{[studentId]:{notebook:true},[otherId]:{notebook:false}}},
    curriculumLetterProgress:{[studentId]:{letter:"ا",page:3}},
    dailySessions:{"2026-12-27|c1":{date:"2026-12-27",classId:"c1",subject:"العلوم",records:{[studentId]:{status:"حاضر",dailyTotal:8},[otherId]:{status:"غائب",dailyTotal:4}}}}
  };
  const captured=captureStudentLinkedRecords(fixture,studentId);
  removeStudentLinkedRecords(fixture,studentId);
  const removed={
    grades:fixture.grades.length===1&&fixture.grades[0].studentId===otherId,
    behavior:fixture.behavior.length===0,
    attendance:!fixture.attendance["2026-12-27|c1"][studentId]&&fixture.attendance["2026-12-27|c1"][otherId].status==="غائب",
    homework:!fixture.homework["2026-12-27|c1|العلوم"][studentId]&&fixture.homework["2026-12-27|c1|العلوم"][otherId].notebook===false,
    curriculum:!fixture.curriculumLetterProgress[studentId],
    daily:!fixture.dailySessions["2026-12-27|c1"].records[studentId]&&fixture.dailySessions["2026-12-27|c1"].records[otherId].dailyTotal===4
  };
  const trashItem={student:{id:studentId,classId:"c1",fullName:"تلميذ اختبار"},linkedRecords:captured};
  fixture.students=[];
  restoreStudentLinkedRecords(fixture,trashItem);
  const firstCounts={grades:fixture.grades.filter(x=>x.studentId===studentId).length,behavior:fixture.behavior.length,attendance:fixture.attendance["2026-12-27|c1"][studentId]?.status,homework:fixture.homework["2026-12-27|c1|العلوم"][studentId]?.notebook,curriculum:fixture.curriculumLetterProgress[studentId]?.page,daily:fixture.dailySessions["2026-12-27|c1"].records[studentId]?.dailyTotal};
  restoreStudentLinkedRecords(fixture,trashItem);
  const duplicateCounts={grades:fixture.grades.filter(x=>x.studentId===studentId).length,behavior:fixture.behavior.length,parentContacts:fixture.parentContacts.length};
  return {removed,firstCounts,duplicateCounts,otherPreserved:fixture.grades.some(x=>x.studentId===otherId)&&fixture.dailySessions["2026-12-27|c1"].records[otherId].dailyTotal===4};
})()`,context);
if(Object.values(studentTrashRoundTripCheck.removed).some(value=>!value))throw new Error("حذف التلميذ يجب أن يعزل سجلاته دون حذف سجلات بقية التلاميذ");
if(studentTrashRoundTripCheck.firstCounts.grades!==1||studentTrashRoundTripCheck.firstCounts.behavior!==1||studentTrashRoundTripCheck.firstCounts.attendance!=="حاضر"||studentTrashRoundTripCheck.firstCounts.homework!==true||studentTrashRoundTripCheck.firstCounts.curriculum!==3||studentTrashRoundTripCheck.firstCounts.daily!==8)throw new Error("استعادة التلميذ يجب أن تعيد جميع سجلاته المرتبطة بما فيها التفقد اليومي");
if(studentTrashRoundTripCheck.duplicateCounts.grades!==1||studentTrashRoundTripCheck.duplicateCounts.behavior!==1||studentTrashRoundTripCheck.duplicateCounts.parentContacts!==1||!studentTrashRoundTripCheck.otherPreserved)throw new Error("استعادة سجلات التلميذ يجب ألا تنشئ نسخاً مكررة أو تمس سجلات بقية التلاميذ");

const studentBackupRoundTripCheck=vm.runInContext(`(()=>{
  const source=structuredClone(DEFAULT_STATE);
  source.students=[{id:"backup-pupil",classId:"c1",fullName:"تلميذ نسخة"}];
  source.dailySessions={"2026-12-27|c1":{date:"2026-12-27",classId:"c1",subject:"العلوم",records:{"backup-pupil":{status:"حاضر",dailyTotal:8}}}};
  source.trash=[{id:"trash-backup",student:{id:"old-pupil",classId:"c1",fullName:"تلميذ محذوف"},linkedRecords:{arrays:{grades:[{id:"old-grade",studentId:"old-pupil",score:7}]},maps:{}}}];
  const payload=createPlainBackupPayload(source,"2026-12-27T10:00:00.000Z");
  const restored=extractBackupState(payload);
  return {format:payload.format,session:restored.dailySessions["2026-12-27|c1"]?.records?.["backup-pupil"]?.dailyTotal,trashId:restored.trash[0]?.id,trashGrade:restored.trash[0]?.linkedRecords?.arrays?.grades?.[0]?.score};
})()`,context);
if(studentBackupRoundTripCheck.format!=="moalem-json-backup"||studentBackupRoundTripCheck.session!==8||studentBackupRoundTripCheck.trashId!=="trash-backup"||studentBackupRoundTripCheck.trashGrade!==7)throw new Error("النسخة الاحتياطية JSON يجب أن تحفظ سجلات التفقد وسلة المحذوفات وسجلاتها المرتبطة");

const classVisibilityCheck=vm.runInContext(`(()=>{
  const originalClasses=state.classes,originalStudents=state.students,originalGrades=state.grades,originalAttendance=state.attendance;
  let writes=0;persist=()=>{writes++;return true;};
  state.classes=[{id:"visibility-one",grade:"الأول"},{id:"visibility-four",grade:"الرابع",hidden:true}];
  state.students=[{id:"visibility-pupil",classId:"visibility-one",fullName:"تلميذ محفوظ"}];
  state.grades=[{studentId:"visibility-pupil",classId:"visibility-one",score:8}];
  state.attendance={"2026-12-21|visibility-one":{ "visibility-pupil":{status:"حاضر"} }};
  const initialVisible=visibleClasses().map(item=>item.id),initialHidden=hiddenClasses().map(item=>item.id);
  if(initialVisible.length!==1||initialVisible[0]!=="visibility-one"||initialHidden[0]!=="visibility-four")throw new Error("فلترة الصفوف الظاهرة والمخفية");
  if(!setClassVisibility("visibility-one",false)||visibleClasses().length!==0||hiddenClasses().length!==2)throw new Error("إخفاء الصف");
  if(!setClassVisibility("visibility-one",true)||visibleClasses().length!==1||hiddenClasses().length!==1)throw new Error("إعادة إظهار الصف");
  const dataPreserved=state.students[0].id==="visibility-pupil"&&state.grades[0].score===8&&!!state.attendance["2026-12-21|visibility-one"];
  state.classes=originalClasses;state.students=originalStudents;state.grades=originalGrades;state.attendance=originalAttendance;
  if(!dataPreserved||writes!==2)throw new Error("يجب ألا يؤدي الإخفاء إلى حذف بيانات الصف أو تعطيل حفظ الحالة");
  return {hideRestore:true,recordsPreserved:dataPreserved,persistCalls:writes};
})()`,context);
if(!classVisibilityCheck.hideRestore||!classVisibilityCheck.recordsPreserved||classVisibilityCheck.persistCalls!==2)throw new Error("اختبار تكامل إخفاء الصفوف وإظهارها");

const separateSectionsMigrationCheck=vm.runInContext(`(()=>{
  const previousState=state,previousPersist=persist;
  state={...structuredClone(DEFAULT_STATE),
    classes:[
      {id:"grade-one-a",grade:"الأول",section:"أ",subjectQuotas:{},subjectAssignments:[]},
      {id:"grade-one-b",grade:"الأول",section:"ب",subjectQuotas:{},subjectAssignments:[]},
      {id:"grade-four",grade:"الرابع",section:"",subjectQuotas:{},subjectAssignments:[]}
    ],
    students:[{id:"pupil-a",classId:"grade-one-a"},{id:"pupil-b",classId:"grade-one-b"}],
    grades:[{id:"score-a",studentId:"pupil-a",classId:"grade-one-a",score:8},{id:"score-b",studentId:"pupil-b",classId:"grade-one-b",score:6}],
    behavior:[{id:"behavior-a",studentId:"pupil-a",classId:"grade-one-a"}],
    parentContacts:[],announcements:[],
    attendance:{"2026-12-28|grade-one-a":{ "pupil-a":{status:"حاضر"} }},
    homework:{"2026-12-28|grade-one-b|الرياضيات":{"pupil-b":{notebook:true}}},
    dailySessions:{"2026-12-28|grade-one-a":{classId:"grade-one-a",records:{"pupil-a":{dailyTotal:8}}}},
    schedule:{"صباحي|grade-one-a|0|1|slot":{classId:"grade-one-a",subject:"الرياضيات"},"صباحي|grade-one-b|0|1|slot":{classId:"grade-one-b",subject:"الرياضيات"}},
    scheduleHistory:[],substitutions:[]
  };
  persist=()=>true;
  ensurePrimaryClasses();
  const sections=state.classes.filter(item=>item.grade==="الأول");
  const result={
    sectionIds:sections.map(item=>item.id).sort(),
    labels:sections.map(classLabel).sort(),
    students:state.students.map(item=>item.classId).sort(),
    scores:state.grades.map(item=>item.classId).sort(),
    scheduleKeys:Object.keys(state.schedule).sort(),
    attendanceKey:Object.keys(state.attendance).find(key=>key.endsWith("grade-one-a")),
    homeworkKey:Object.keys(state.homework).find(key=>key.endsWith("grade-one-b|الرياضيات"))
  };
  state=previousState;persist=previousPersist;
  if(sections.length!==2||result.sectionIds.join(",")!=="grade-one-a,grade-one-b")throw new Error("دمج الشعب المتعددة أو تغيير معرّفاتها");
  if(result.students.join(",")!=="grade-one-a,grade-one-b"||result.scores.join(",")!=="grade-one-a,grade-one-b")throw new Error("تغيير ارتباط التلاميذ أو الدرجات بالشعب");
  if(result.scheduleKeys.length!==2||!result.attendanceKey||!result.homeworkKey)throw new Error("تغيير مفاتيح الجدول أو الحضور أو الواجبات");
  if(!result.labels.some(label=>label.includes("الشعبة أ"))||!result.labels.some(label=>label.includes("الشعبة ب")))throw new Error("عدم إظهار اسم الشعبة");
  return result;
})()`,context);
if(separateSectionsMigrationCheck.sectionIds.length!==2)throw new Error("اختبار حفظ الشعب المستقلة");

if(!applicationJS.includes('function openSchoolMaterialsManagementSettings()')||!applicationJS.includes('function openClassVisibilitySettings()')||!applicationJS.includes('data-class-visibility-toggle')||!applicationJS.includes('function visibleClasses()')||!applicationJS.includes('function hiddenClasses()')||applicationJS.includes('data-hide-class')||applicationJS.includes('data-show-class'))throw new Error("يجب أن تكون إدارة إظهار الصفوف داخل إعدادات إدارة المواد والصفوف لا في صفحة الصفوف");

if(!applicationJS.includes('function openAddClassSectionForm()')||!applicationJS.includes('function openRenameClassSectionForm(classId)')||!applicationJS.includes('data-rename-class-section')||!applicationJS.includes('id="add-class-section"'))throw new Error("يجب توفير إضافة الشعب وتعديل أسمائها من إعدادات إدارة الصفوف");
if(!applicationJS.includes('const duplicate=state.classes.some(cls=>cls.grade===grade')||!applicationJS.includes('item.id!==classId&&item.grade===cls.grade')||!applicationJS.includes('id:uid("class")')||!applicationJS.includes('target.section=section'))throw new Error("يجب منع تكرار الشعب والمحافظة على معرّفاتها عند تعديل الاسم");
if(!applicationJS.includes('map(row=>({...row,id:uid("subject"),teacherId:"",weeklyCount:0}))'))throw new Error("يجب ألا تنسخ الشعبة الجديدة نصاب المعلمين والحصص تلقائياً من شعبة أخرى");

if(!applicationJS.includes('إضافة شعبة')||!applicationJS.includes('تعديل اسم الشعبة')||!applicationJS.includes('data-class-visibility-toggle'))throw new Error("نصوص إدارة الشعب غير مكتملة");

if(!applicationJS.includes("const incomplete=visibleClasses().filter")||!applicationJS.includes("const incompleteClasses = visibleClasses().filter")||!applicationJS.includes("const availableClasses=visibleClasses().filter")||!applicationJS.includes("const visibleIds=new Set(visibleClasses().map(item=>item.id))"))throw new Error("يجب استبعاد الصفوف المخفية من تنبيهات الحضور والرئيسية والسلوك مع إبقاء السجلات");
if(!applicationJS.includes('visibleClasses().map(cls=>`<th>${classLabel(cls)}</th>`).join("")')||!applicationJS.includes("requestedGradeLevel")||!applicationJS.includes('route==="gradeMaterials"'))throw new Error("يجب استبعاد الصفوف المخفية من الجدول وصفحات مواد الصف");
if(!applicationJS.includes("for(const cls of visibleClasses())")||!applicationJS.includes("visibleClasses().length*2")||!applicationJS.includes("للصفوف المفعّلة"))throw new Error("مولد وطباعة الجدول يجب أن يستبعدا الصفوف المخفية");
if(!applicationJS.includes('${visibleClasses().map(cls=>`<th>${classLabel(cls)}</th>`).join("")}')||!applicationJS.includes('if(cls&&isClassVisible(cls))lessons.push'))throw new Error("يجب إظهار اسم الشعبة في رؤوس الجدول واستبعاد حصص الشعب المخفية من جداول المعلمين");
if(!applicationJS.includes("function activeClassSubjectAssignments(cls)")||!applicationJS.includes("function isScheduleSubjectVisible(item,cls)")||!applicationJS.includes("activeClassSubjectAssignments(cls).filter(row=>Number(row.weeklyCount)>0)"))throw new Error("المواد المؤرشفة يجب أن تختفي من توزيع وطباعة الجدول مع بقاء سجلاتها");
if(!applicationJS.includes("const eligible=visibleClasses().filter")||!applicationJS.includes("visibleRecipientClassIds=new Set(visibleClasses().map(cls=>cls.id))")||!applicationJS.includes("context.classId = visibleClasses().find"))throw new Error("الصفوف المخفية يجب ألا تظهر في نسخ المواد أو التبليغات أو روابط الصفوف");
if(!applicationJS.includes("const counts=visibleClasses().map(cls=>[cls.grade"))throw new Error("إدارة السنة الدراسية يجب أن تعرض الصفوف المفعلة فقط مع الاحتفاظ بالأرشيف");

if(applicationJS.includes("routeContext.classId||state.classes[0]?.id")||applicationJS.includes("routeContext.classId || state.classes[0]?.id"))throw new Error("يجب ألا تختار الواجهات صفاً مخفياً افتراضياً");
if(!applicationJS.includes('visibleClasses().map(c=>`<option value="${c.id}">${classLabel(c)}</option>`)'))throw new Error("قائمة التبليغات يجب أن تستبعد الصفوف المخفية");


if(!applicationJS.includes("function openHalfYearArabicRoster")||!applicationJS.includes('id="open-half-year-roster"')||!applicationJS.includes('rawMaxScore:30')||!applicationJS.includes("Math.round(total/3*100)/100"))throw new Error("نموذج امتحان نصف السنة يجب أن يحفظ ست فقرات من ٥ ويحسب النهائي بقسمة المجموع على ٣");
const halfYearRosterCheck=vm.runInContext(`(()=>{
  const previousState=state;
  state={...structuredClone(DEFAULT_STATE),classes:[{id:"exam-class",grade:"الأول"}],students:[{id:"exam-pupil",classId:"exam-class",fullName:"تلميذ تجريبي"}],grades:[{key:gradeKey("exam-pupil","اللغة العربية (القراءة الجديدة)","نصف السنة","2027-01-15"),studentId:"exam-pupil",subject:"اللغة العربية (القراءة الجديدة)",assessment:"نصف السنة",date:"2027-01-15",listening:5,conversation:5,reading:5,writing:5,memorization:5,dictation:5}],settings:{...DEFAULT_STATE.settings,schoolName:"مدرسة القادسية الابتدائية",academicYear:"٢٠٢٦–٢٠٢٧",teacherName:"الأستاذ أكرم"}};
  const markup=halfYearArabicRosterMarkup({classId:"exam-class",subject:"اللغة العربية (القراءة الجديدة)",date:"2027-01-15",pupils:state.students});
  state=previousState;
  if(!markup.includes('30</td><td class="half-roster-final">10</td>'))throw new Error("حساب الدرجة النهائية: مجموع ٣٠ يجب أن ينتج ١٠");
  if(!markup.includes("الاستماع")||!markup.includes("المحادثة")||!markup.includes("القراءة والتلفظ")||!markup.includes("الكتابة والخط")||!markup.includes("المحفوظات")||!markup.includes("إملاء منقول"))throw new Error("أعمدة نموذج القراءة الستة غير مكتملة");
  if(!markup.includes("مدرسة القادسية الابتدائية")||!markup.includes("٢٠٢٦–٢٠٢٧"))throw new Error("ترويسة نموذج الامتحان لا تسحب بيانات المدرسة والسنة");
  return {maxScore:30,finalScore:10,components:6,schoolHeader:true};
})()`,context);
if(halfYearRosterCheck.maxScore!==30||halfYearRosterCheck.finalScore!==10||halfYearRosterCheck.components!==6||!halfYearRosterCheck.schoolHeader)throw new Error("فشل اختبار نموذج امتحان نصف السنة");

const teacherSubjectProfileCheck=vm.runInContext(`(()=>{
  const previousState=state;
  state={...structuredClone(DEFAULT_STATE),subjects:[],subjectsInitialized:true,userManagedSubjectsVersion:0};
  const arabic={id:"subject_arabic_reading_g1",name:"اللغة العربية (القراءة الجديدة)",gradeIds:[1],icon:"📖",active:true,aliases:[]};
  const science={id:"subject_science",name:"العلوم",gradeIds:[4],icon:"🔬",active:true,aliases:[]};
  state.subjects.push(arabic,science);
  state.grades.push({studentId:"profile-test",classId:"profile-class",subject:"اللغة العربية (القراءة الجديدة)",subjectId:arabic.id,score:8});
  ensureSubjectRegistry();
  const active=(state.subjects||[]).filter(item=>item.active!==false);
  if(active.length!==2||!active.some(item=>item.name==="اللغة العربية للصف الأول الابتدائي (القراءة الجديدة)")||!active.some(item=>item.name==="علوم الرابع الابتدائي"))throw new Error("يجب تفعيل مادتي القراءة الجديدة للأول والعلوم للرابع فقط من المواد الافتراضية: "+JSON.stringify(active.map(item=>({id:item.id,name:item.name,grades:item.gradeIds}))));
  if(arabic.active!==true||science.active!==false||subjectReferenceCount(arabic)<1)throw new Error("يجب إبقاء القراءة الجديدة نشطة وأرشفة سجل العلوم القديم مع حفظ سجلاته المرتبطة");
  const legacy={id:"legacy_math",name:"الرياضيات",gradeIds:[1],icon:"➗",active:false,aliases:[]};
  state.subjects.push(legacy);
  state.grades.push({studentId:"profile-test-2",classId:"profile-class",subject:"الرياضيات",subjectId:"legacy_math",score:8});
  ensureSubjectRegistry();
  if(subjectById("legacy_math")?.active!==false||subjectReferenceCount(legacy)<1)throw new Error("يجب الحفاظ على ارتباطات المواد القديمة في الأرشيف");
  state=previousState;
  return {activeSubjects:active.length,archivedDefaultsPreserved:true};
})()`,context);
if(teacherSubjectProfileCheck.activeSubjects!==2||!teacherSubjectProfileCheck.archivedDefaultsPreserved)throw new Error("يجب تهيئة مادتي المعلم المعتمدتين مع الحفاظ على السجلات التاريخية");

const plainBackupCheck=vm.runInContext(`(()=> {
  const sample={version:10,settings:{schoolName:"مدرسة اختبار",telegramBotToken:"secret-token",geminiApiKey:"secret-api",backendPassword:"secret-password",serviceRoleKey:"service-role",themeKey:"default"},students:[{id:"s1",fullName:"تلميذ اختبار"}],subjects:[{id:"sub1",name:"الرياضيات"}],curriculumArchive:[{id:"archive-1",title:"كتاب محفوظ"}],security:{privateKey:"must-not-export"}};
  const backup=createPlainBackupPayload(sample,"2026-12-07T12:00:00.000Z");
  if(backup.format!=="moalem-json-backup"||backup.schemaVersion!==1||backup.appVersion!=="2.6.0"||backup.exportedAt!=="2026-12-07T12:00:00.000Z")throw new Error("بيانات تعريف نسخة JSON");
  if(!backup.state.students[0]||!backup.state.subjects[0]||backup.state.settings.schoolName!=="مدرسة اختبار"||backup.state.curriculumArchive?.[0]?.id!=="archive-1")throw new Error("الحفاظ على بيانات المدرسة في نسخة JSON");
  for(const key of ["telegramBotToken","geminiApiKey","backendPassword","serviceRoleKey"])if(Object.hasOwn(backup.state.settings,key))throw new Error("تسريب سر إلى JSON: "+key);
  if(Object.hasOwn(backup.state,"security"))throw new Error("تسريب security إلى JSON");
  if(!sample.settings.telegramBotToken||!sample.security.privateKey)throw new Error("تعديل المصدر الأصلي أثناء التصدير");
  let invalidRejected=false;try{createPlainBackupPayload(null)}catch{invalidRejected=true;}if(!invalidRejected)throw new Error("قبول حالة مصدر غير صالحة");
  const encoded=JSON.stringify(backup),decoded=JSON.parse(encoded);
  if(decoded.state.students[0].fullName!=="تلميذ اختبار")throw new Error("قابلية قراءة JSON");
  return {format:backup.format,schemaVersion:backup.schemaVersion,students:backup.state.students.length,subjects:backup.state.subjects.length,secretsExcluded:true,sourceUnchanged:true};
})()`,context);
if(!plainBackupCheck.secretsExcluded||!plainBackupCheck.sourceUnchanged)throw new Error("اختبار أمان نسخة JSON");
const encryptedPayloadCheck=vm.runInContext(`(()=> {
  const sample={settings:{telegramBotToken:"telegram-secret",geminiApiKey:"gemini-secret",backendPassword:"backend-secret",serviceRoleKey:"service-secret",themeKey:"default"},students:[{id:"s2"}],security:{token:"private"}};
  const payload=createEncryptedBackupPayload(sample,"2026-12-14T12:00:00.000Z");
  const keys=["telegramBotToken","geminiApiKey","backendPassword","serviceRoleKey"];
  return {payload,sourceUnchanged:!!sample.settings.telegramBotToken&&!!sample.security};
})()`,context);
if(encryptedPayloadCheck.payload.format!=="moalem-encrypted-payload"||encryptedPayloadCheck.payload.schemaVersion!==1)throw new Error("غلاف إصدار النسخة المشفرة");
for(const key of ["telegramBotToken","geminiApiKey","backendPassword","serviceRoleKey"])if(Object.hasOwn(encryptedPayloadCheck.payload.state.settings,key))throw new Error("تسريب سر إلى النسخة المشفرة: "+key);
if(Object.hasOwn(encryptedPayloadCheck.payload.state,"security")||!encryptedPayloadCheck.sourceUnchanged)throw new Error("سلامة/عدم تعديل مصدر النسخة المشفرة");
if(!applicationJS.includes("function createPlainBackupPayload")||!applicationJS.includes('id="export-plain-backup"')||!applicationJS.includes("exportPlainBackup"))throw new Error("واجهة تصدير JSON العادي");
const restoreCheck=vm.runInContext(`(()=>{
  const source={settings:{schoolName:"مدرسة الاستعادة",telegramBotToken:"backup-secret"},students:[{id:"restore-1",fullName:"تلميذ تجريبي"}],classes:[{id:"class-1",grade:"الأول"}],subjects:[{id:"subject-1",name:"العلوم"}],curriculumArchive:[{id:"archive-1",title:"كتاب مؤرشف"}]};
  const envelope=createPlainBackupPayload(source,"2026-12-14T10:00:00.000Z");
  const restored=extractBackupState(envelope);
  const merged=mergeRestoredState(restored,{settings:{telegramBotToken:"current-secret",geminiApiKey:"local-gemini"}});
  if(restored.students[0].id!=="restore-1"||restored.subjects[0].id!=="subject-1"||restored.curriculumArchive?.[0]?.id!=="archive-1")throw new Error("فقدان سجلات النسخة");
  if(merged.settings.telegramBotToken!=="current-secret"||merged.settings.geminiApiKey!=="local-gemini")throw new Error("استبدال أسرار الجهاز الحالية");
  if(Object.hasOwn(merged,"security"))throw new Error("استعادة بيانات security");
  let future=false;try{extractBackupState({...envelope,schemaVersion:2});}catch{future=true;}if(!future)throw new Error("قبول إصدار نسخة مستقبلي غير مدعوم");
  let duplicate=false;try{validateBackupState({...source,students:[{id:"dup"},{id:"dup"}]});}catch{duplicate=true;}if(!duplicate)throw new Error("قبول معرفات تلاميذ مكررة");
  let invalid=false;try{extractBackupState({...envelope,state:{settings:{},students:{}}});}catch{invalid=true;}if(!invalid)throw new Error("قبول مصفوفة تلاميذ غير صالحة");
  let legacy=false;try{legacy=extractBackupState(source).students.length===1;}catch{}if(!legacy)throw new Error("تعذر توافق النسخة القديمة الخام");
  return {plainWrapper:true,legacyRaw:true,duplicateIdsRejected:true,futureVersionRejected:true,secretsPreserved:true};
})()`,context);
if(!restoreCheck.plainWrapper||!restoreCheck.legacyRaw||!restoreCheck.duplicateIdsRejected||!restoreCheck.futureVersionRejected||!restoreCheck.secretsPreserved)throw new Error("اختبارات التحقق من الاستعادة الآمنة");
if(!applicationJS.includes("function validateBackupState")||!applicationJS.includes("function extractBackupState")||!applicationJS.includes("50*1024*1024")||!applicationJS.includes("تم فحص النسخة"))throw new Error("حواجز التحقق قبل الاستعادة");

if(!applicationJS.includes("تصدير JSON غير مشفّر")||!applicationJS.includes("لا يرفق الملف تلقائياً")||!applicationJS.includes("غير مشفّر ويحتوي بيانات التلاميذ"))throw new Error("يجب توضيح أن JSON غير مشفر وأن البريد لا يرفق الملف تلقائياً");
if(!applicationJS.includes("نسخة تلقائية قبل استعادة نقطة أمان")||!applicationJS.includes("تعذّر حفظ الحالة الحالية؛ أُلغيت الاستعادة")||!applicationJS.includes("نسخة أمان داخلية"))throw new Error("يجب حفظ الحالة الحالية والتحقق من النسخة قبل استعادة نقطة داخلية");
if(!applicationJS.includes('class="card safety-panel"')||!applicationJS.includes('class="safety-count"')||!applicationJS.includes("آخر خمس نقاط فقط"))throw new Error("واجهة النسخ الداخلي لا تعرض عدد النسخ وحدود الاحتفاظ بها");
const safetyCssBlock=stylesheetCSS.slice(stylesheetCSS.indexOf("/* Backup and recovery surfaces"));
for(const token of ["var(--accent)","var(--border)","var(--surface)","var(--primary-2)","var(--text)","var(--muted)","var(--surface-2)"])if(!safetyCssBlock.includes(token))throw new Error("ألوان لوحة النسخ لا تتبع الثيم: "+token);
if(/#[0-9a-f]{3,8}\b|rgba?\(/i.test(safetyCssBlock))throw new Error("لوحة النسخ تحتوي ألواناً ثابتة بدلاً من متغيرات الثيم");


const restoreFlowCheck=await vm.runInContext(`(async()=>{
  const originalState=state;
  let persisted=0,backups=0;
  state={...state,settings:{...state.settings,telegramBotToken:"local-token"}};
  confirm=()=>true;exportBackup=async()=>{backups++;return true;};persist=()=>{persisted++;return true;};syncNativeBellSchedule=()=>{};logOperation=()=>{};toast=()=>{};navigate=()=>{};
  const sample={...structuredClone(DEFAULT_STATE),settings:{...DEFAULT_STATE.settings,schoolName:"مدرسة اختبار",telegramBotToken:"backup-token"},students:[{id:"restore-flow-1",fullName:"تلميذ اختبار"}]};
  const file={size:200,text:async()=>JSON.stringify(createPlainBackupPayload(sample))};
  const event={target:{files:[file],value:"selected"}};
  await importBackup(event);
  const success={student:state.students[0]?.id,school:state.settings.schoolName,secret:state.settings.telegramBotToken,persisted,backups,cleared:event.target.value===""};
  if(success.student!=="restore-flow-1"||success.school!=="مدرسة اختبار"||success.secret!=="local-token"||persisted!==1||backups!==1||!success.cleared)throw new Error("فشل مسار استعادة JSON السليم");
  const afterSuccess=state,persistedBefore=persisted,backupsBefore=backups;
  const badEvent={target:{files:[{size:50,text:async()=>'{"format":"moalem-json-backup","schemaVersion":99,"state":{}}'}],value:"bad"}};
  await importBackup(badEvent);
  const rejected=state===afterSuccess&&persisted===persistedBefore&&backups===backupsBefore&&badEvent.target.value==="";
  state=originalState;
  return {validImport:true,invalidImportRejected:rejected,localSecretPreserved:true,backupBeforeWrite:true};
})()`,context);
if(!restoreFlowCheck.validImport||!restoreFlowCheck.invalidImportRejected||!restoreFlowCheck.localSecretPreserved||!restoreFlowCheck.backupBeforeWrite)throw new Error("اختبار تكامل الاستعادة الآمنة");

const corruptStorageRestoreCheck=await vm.runInContext(`(async()=>{
  const originalState=state;
  let persisted=0,backups=0,confirmation="";
  state={...state,settings:{...state.settings,telegramBotToken:"local-token"}};
  window.__moalemStorageRecoveryRequired=true;
  confirm=message=>{confirmation=message;return true;};
  exportBackup=async()=>{backups++;return true;};
  persist=options=>{persisted++;if(options?.allowRecovery)window.__moalemStorageRecoveryRequired=false;return true;};
  syncNativeBellSchedule=()=>{};logOperation=()=>{};toast=()=>{};navigate=()=>{};
  const sample={...structuredClone(DEFAULT_STATE),settings:{...DEFAULT_STATE.settings,schoolName:"مدرسة استعادة آمنة"},students:[{id:"corrupt-restore-1",fullName:"تلميذ مستعاد"}]};
  const file={size:200,text:async()=>JSON.stringify(createPlainBackupPayload(sample))};
  const event={target:{files:[file],value:"selected"}};
  await importBackup(event);
  const result={student:state.students[0]?.id,backups,persisted,cleared:window.__moalemStorageRecoveryRequired===false,confirmation,selectionCleared:event.target.value===""};
  state=originalState;window.__moalemStorageRecoveryRequired=false;
  if(result.student!=="corrupt-restore-1"||backups!==0||persisted!==1||!result.cleared||!result.confirmation.includes("دون تعديل")||!result.selectionCleared)throw new Error("يجب استعادة التخزين التالف دون إنشاء نسخة أمان زائفة أو الكتابة فوق المصدر قبل التحقق");
  const beforeFailedRestore=state;
  window.__moalemStorageRecoveryRequired=true;
  let failureMessage="";
  toast=message=>{failureMessage=message;};
  persist=()=>false;
  const failedEvent={target:{files:[file],value:"selected"}};
  await importBackup(failedEvent);
  const writeFailurePreservedState=state===beforeFailedRestore&&window.__moalemStorageRecoveryRequired===true&&failedEvent.target.value===""&&failureMessage.includes("تعذرت كتابة النسخة المستعادة");
  state=originalState;window.__moalemStorageRecoveryRequired=false;
  if(!writeFailurePreservedState)throw new Error("فشل كتابة الاستعادة يجب أن يعيد حالة الذاكرة ويبقي وضع الاسترداد فعالاً");
  return {restored:true,safetyExportSkipped:true,explicitRecoveryWrite:true,originalDataDisclosure:true,writeFailureRollback:true};
})()`,context);
if(!corruptStorageRestoreCheck.restored||!corruptStorageRestoreCheck.safetyExportSkipped||!corruptStorageRestoreCheck.explicitRecoveryWrite||!corruptStorageRestoreCheck.originalDataDisclosure)throw new Error("اختبار استعادة التخزين التالف");


if(!applicationJS.includes("function restoreSafetySnapshot(snapshot)")||!applicationJS.includes("if(!safetySnapshot(\"نسخة تلقائية قبل استعادة نقطة أمان\"))")||!applicationJS.includes("validateBackupState(candidate)"))throw new Error("استعادة النسخة الداخلية يجب أن تتحقق من البيانات وتحفظ الحالة الحالية أولاً");

// Activity log and notification mutations must roll back if local persistence fails.
const extractActivityFunction=(source,marker)=>{const start=source.indexOf(marker);const end=source.indexOf("\n}\n",start);if(start<0||end<0)throw new Error("Activity function missing: "+marker);return source.slice(start,end+2);};
const activityHarness={
  state:{operations:Array.from({length:1500},(_,i)=>({id:"op-"+i})),notifications:Array.from({length:300},(_,i)=>({id:"nt-"+i,read:false}))},
  persistResult:true,persist(){if(!activityHarness.persistResult)return false;activityHarness.durableActivityState=JSON.stringify(activityHarness.state);return true;},localStorage:{getItem:()=>activityHarness.durableActivityState||null},activeDbKey:"activity-test",durableActivityState:"",auditWriteFailurePending:false,setTimeout:()=>{},uid:prefix=>prefix+"_new",
  refreshBadge(){activityHarness.badgeRefreshes=(activityHarness.badgeRefreshes||0)+1;},toast(message){activityHarness.lastToast=message;},badgeRefreshes:0,Date
};
vm.createContext(activityHarness);
vm.runInContext(extractActivityFunction(applicationJS,"function sanitizeAuditText("),activityHarness);
vm.runInContext(extractActivityFunction(applicationJS,"function logOperation("),activityHarness);
vm.runInContext(extractActivityFunction(applicationJS,"function commitAuditedMutation("),activityHarness);
activityHarness.structuredClone=structuredClone;
activityHarness.byId=(items,id)=>items.find(item=>item.id===id);
activityHarness.state={classes:[{id:"c1",name:"الأول"}],operations:[]};
activityHarness.uid=prefix=>prefix+"_audit";
activityHarness.sanitizeAuditText=activityHarness.sanitizeAuditText;
activityHarness.persistResult=true;
assert.equal(activityHarness.commitAuditedMutation(()=>{activityHarness.state.classes[0].hidden=true;return true;},"إخفاء صف","الأول"),true,"Audited mutation should commit when persistence succeeds");
assert.equal(activityHarness.state.classes[0].hidden,true,"Committed mutation should remain applied");
assert.equal(activityHarness.state.operations.length,1,"Committed mutation and audit entry must be stored together");
const committedAuditState=activityHarness.state;
activityHarness.persistResult=false;
assert.equal(activityHarness.commitAuditedMutation(()=>{activityHarness.state.classes[0].hidden=false;return true;},"إظهار صف","الأول"),false,"Audited mutation must fail when persistence fails");
assert.equal(activityHarness.state,committedAuditState,"Failed persistence must restore the exact previous state object");
assert.equal(activityHarness.state.classes[0].hidden,true,"Failed persistence must roll back the data mutation");
assert.equal(activityHarness.state.operations.length,1,"Failed persistence must not leave an audit entry");
activityHarness.persistResult=true;
assert.equal(activityHarness.commitAuditedMutation(()=>{activityHarness.state.classes[0].hidden=false;throw new Error("mutation failure");},"تغيير فاشل",""),false,"Thrown mutation errors must abort the transaction");
assert.equal(activityHarness.state,committedAuditState,"Thrown mutation errors must restore the previous state");
assert.equal(activityHarness.sanitizeAuditText("ربط https://school.example/api?access_token=SECRET"),"ربط [رابط محجوب]","Audit details must not retain URLs or embedded credentials");
assert.equal(activityHarness.sanitizeAuditText("Bearer abc.def.ghi"),"Bearer [محجوب]","Audit details must redact bearer tokens");
assert.equal(activityHarness.sanitizeAuditText("password=hunter2"),"password=[محجوب]","Audit details must redact password-like values");
assert.equal(activityHarness.sanitizeAuditText("اتصل user@example.com أو 07701234567"),"اتصل [بريد محجوب] أو [رقم هاتف محجوب]","Audit details must redact email addresses and Iraqi phone numbers");
activityHarness.state.students=[{fullName:"حسن علي كريم",guardianName:"علي كريم"}];
assert.equal(activityHarness.sanitizeAuditText("حسن علي كريم • علي كريم"),"[اسم محجوب] • [اسم محجوب]","Audit details must redact known pupil and guardian names");
activityHarness.state.students=[];
assert.equal(activityHarness.sanitizeAuditText("x".repeat(300)).length,240,"Audit details must have a bounded length");
activityHarness.state.operations=Array.from({length:1500},(_,i)=>({id:"op-"+i}));
activityHarness.state.notifications=Array.from({length:300},(_,i)=>({id:"nt-"+i,read:false}));
activityHarness.durableActivityState=JSON.stringify(activityHarness.state);
vm.runInContext(extractActivityFunction(applicationJS,"function notify("),activityHarness);
assert.equal(activityHarness.logOperation("اختبار","تفاصيل"),true,"A persisted activity entry should report success");
assert.equal(activityHarness.state.operations.length,1500,"The activity log must remain capped at 1500 entries");
assert.equal(activityHarness.state.operations[0].action,"اختبار","The newest activity entry must be first");
const stableOperations=activityHarness.state.operations;
activityHarness.state.unsavedMutation="must rollback";
activityHarness.persistResult=false;
assert.equal(activityHarness.logOperation("فشل","لا يحفظ"),false,"An activity entry must report a failed persistence attempt");
assert.equal(JSON.stringify(activityHarness.state.operations),JSON.stringify(stableOperations),"A failed activity write must restore the prior durable log contents");
assert.equal(activityHarness.state.unsavedMutation,undefined,"A failed legacy audited write must restore the full last durable state, not only its audit array");
const firstRunAuditHarness={state:{settings:{schoolName:"الافتراضية"},operations:[]},lastPersistedState:{settings:{schoolName:"الافتراضية"},operations:[]},lastPersistedStateKey:"first-run",activeDbKey:"first-run",localStorage:{getItem:()=>null},persist:()=>false,structuredClone,uid:prefix=>prefix+"_first",sanitizeAuditText:value=>String(value||""),auditWriteFailurePending:false,setTimeout:()=>{},Date};
vm.createContext(firstRunAuditHarness);vm.runInContext(extractActivityFunction(applicationJS,"function logOperation("),firstRunAuditHarness);
firstRunAuditHarness.state.settings.schoolName="تغيير غير محفوظ";
assert.equal(firstRunAuditHarness.logOperation("تعديل","اختبار"),false,"First-run failed audit writes must report failure");
assert.equal(firstRunAuditHarness.state.settings.schoolName,"الافتراضية","When no durable local record exists, failed legacy writes must roll back to the initialized per-account state");
activityHarness.persistResult=true;
activityHarness.auditWriteFailurePending=false;
activityHarness.state={operations:[],notifications:[]};
activityHarness.persistResult=true;
activityHarness.persistCalls=0;
activityHarness.persist=()=>{activityHarness.persistCalls++;return activityHarness.persistResult;};
assert.equal(activityHarness.notify("تنبيه اختبار","رسالة اختبار"),true,"A persisted notification should report success");
assert.equal(activityHarness.state.notifications.length,1,"A new notification should be stored");
assert.equal(activityHarness.state.notifications[0].read,false,"New notifications must be unread");
const firstNotification=activityHarness.state.notifications[0],firstPersistCalls=activityHarness.persistCalls;
assert.equal(activityHarness.notify("تنبيه اختبار","رسالة اختبار"),true,"A duplicate notification inside the deduplication window should be treated as already present");
assert.equal(activityHarness.state.notifications.length,1,"Duplicate notifications must not be added");
assert.equal(activityHarness.persistCalls,firstPersistCalls,"A duplicate notification must not trigger another persistence write");
activityHarness.auditWriteFailurePending=true;
assert.equal(activityHarness.notify("نجاح زائف","لا ينبغي عرضه"),false,"A pending audit failure must suppress a subsequent success notification");
assert.equal(activityHarness.lastToast,"تعذر حفظ العملية؛ أُعيدت البيانات إلى آخر حالة محفوظة.","The user must receive the rollback explanation instead of false success feedback");
assert.equal(activityHarness.state.notifications.length,1,"A suppressed success notification must not create a notification record");
const stableNotificationState=activityHarness.state;
activityHarness.persistResult=false;
assert.equal(activityHarness.notify("تنبيه فاشل","لا يحفظ"),false,"A notification must report a failed persistence attempt");
assert.equal(activityHarness.state,stableNotificationState,"A failed notification write must restore the prior complete state object");
assert.equal(activityHarness.state.notifications[0],firstNotification,"A failed notification must preserve existing notifications");
activityHarness.persistResult=true;
activityHarness.state.notifications[0].at=new Date(Date.now()-11*60*1000).toISOString();
assert.equal(activityHarness.notify("تنبيه اختبار","رسالة اختبار"),true,"The same notification may be emitted again after the deduplication window");
assert.equal(activityHarness.state.notifications.length,2,"A notification after the deduplication window should be added");
activityHarness.state.notifications=Array.from({length:300},(_,i)=>({id:"nt-"+i,at:new Date(Date.now()-20*60*1000).toISOString(),title:"قديم "+i,message:"قديم",kind:"info",read:false}));
assert.equal(activityHarness.notify("تنبيه جديد","رسالة جديدة"),true,"A persisted notification should report success at the retention limit");
assert.equal(activityHarness.state.notifications.length,300,"Notifications must remain capped at 300 entries");
assert.equal(activityHarness.state.notifications[0].read,false,"New notifications must be unread");
assert.ok(activityHarness.badgeRefreshes>=2,"Notification changes and rollbacks must refresh the unread badge");
const activitySection=applicationJS.slice(applicationJS.indexOf("function renderOperations()"),applicationJS.indexOf("\nfunction openSettings()",applicationJS.indexOf("function renderOperations()")));
for(const contract of ["operations-search","operations-filter","visible.map(op=>","commitAuditedMutation","عرض "+ ""])if(!activitySection.includes(contract))throw new Error("سجل العمليات يجب أن يدعم البحث والتصفية والمسح الذري: "+contract);
if(!activitySection.includes("مسح سجل العمليات")||!activitySection.includes("commitAuditedMutation")||!activitySection.includes("تعذر حفظ عملية المسح"))throw new Error("Clearing the activity log must preserve an audit record and roll back atomically on write failure");
const alertSection=applicationJS.slice(applicationJS.indexOf("function openAlerts()"),applicationJS.indexOf("\nfunction openModal(",applicationJS.indexOf("function openAlerts()")));
for(const contract of ["commitAuditedMutation","تعذر حفظ حالة التنبيه","تعليم جميع التنبيهات كمقروءة","حذف جميع التنبيهات"])if(!alertSection.includes(contract))throw new Error("Alert persistence safety contract missing: "+contract);
const attendanceFunction=applicationJS.slice(applicationJS.indexOf("function saveAttendanceRow("),applicationJS.indexOf("\nfunction appendAbsenceAlertsToState(",applicationJS.indexOf("function saveAttendanceRow(")));
if(!attendanceFunction.includes("commitAuditedMutation")||attendanceFunction.includes("logOperation(")||!attendanceFunction.includes("تحديث حالة حضور"))throw new Error("Attendance row writes must be atomic and avoid pupil-identifying audit details");
const dailySaveFunction=applicationJS.slice(applicationJS.indexOf("function saveDailyInspection("),applicationJS.indexOf("\nfunction renderDailySummary(",applicationJS.indexOf("function saveDailyInspection(")));
for(const contract of ["commitAuditedMutation","state.attendance","state.grades","state.homework","state.behavior","currentSession.records","state.notifications.slice(0,300)"])if(!dailySaveFunction.includes(contract))throw new Error("Daily inspection must commit all linked records and alerts atomically: "+contract);
if(dailySaveFunction.includes("persist()")||dailySaveFunction.includes("state.operations.unshift"))throw new Error("Daily inspection must not save linked records and audit entries separately");
const gradeSaveFunction=applicationJS.slice(applicationJS.indexOf('el("save-grades").onclick'),applicationJS.indexOf('el("print-grades").onclick',applicationJS.indexOf('el("save-grades").onclick')));
if(!gradeSaveFunction.includes("commitAuditedMutation")||!gradeSaveFunction.includes("!saved")||!gradeSaveFunction.includes("لم تُحفظ أي درجة"))throw new Error("Grade batches must validate and commit atomically");
const homeworkSaveFunction=applicationJS.slice(applicationJS.indexOf("function saveHomeworkRows("),applicationJS.indexOf("\nfunction renderStudentProfile(",applicationJS.indexOf("function saveHomeworkRows(")));
if(!homeworkSaveFunction.includes("commitAuditedMutation")||!homeworkSaveFunction.includes("return saved"))throw new Error("Homework tracking must commit atomically and return persistence status");
const behaviorSaveFunction=applicationJS.slice(applicationJS.indexOf("function openBehaviorForm("),applicationJS.indexOf("\nfunction renderPlans(",applicationJS.indexOf("function openBehaviorForm(")));
if(!behaviorSaveFunction.includes("commitAuditedMutation")||behaviorSaveFunction.includes("logOperation("))throw new Error("Behavior create/edit/delete must be transactional");
const auditSanitizer=applicationJS.slice(applicationJS.indexOf("function sanitizeAuditText("),applicationJS.indexOf("\nfunction logOperation(",applicationJS.indexOf("function sanitizeAuditText(")));
const curriculumUploadFunction=applicationJS.slice(applicationJS.indexOf("async function uploadCurriculumDocument("),applicationJS.indexOf("\nasync function syncCurriculumDocuments(",applicationJS.indexOf("async function uploadCurriculumDocument(")));
if(!curriculumUploadFunction.includes("commitAuditedMutation")||!curriculumUploadFunction.includes("تعذر حفظ حالة الكتاب")||!curriculumUploadFunction.includes("تعذر فهرسة كتاب منهجي"))throw new Error("Curriculum indexing success and failure states must be committed with audit history");
const curriculumDeleteFunction=applicationJS.slice(applicationJS.indexOf("async function deleteCurriculumDocument("),applicationJS.indexOf("\nfunction formatServerPlanStatus(",applicationJS.indexOf("async function deleteCurriculumDocument(")));
if(!curriculumDeleteFunction.includes("commitAuditedMutation")||!curriculumDeleteFunction.includes("removeCurriculumFile")||!curriculumDeleteFunction.includes("استعادة سجل كتاب بعد فشل حذف الملف"))throw new Error("Curriculum deletion must commit its audit and compensate if local file removal fails");
const indexAllFunction=applicationJS.slice(applicationJS.indexOf("async function indexAllCurriculumDocuments("),applicationJS.indexOf("\nfunction openCurriculumUpload(",applicationJS.indexOf("async function indexAllCurriculumDocuments(")));
if(!indexAllFunction.includes("commitAuditedMutation")||indexAllFunction.includes("persist();logOperation("))throw new Error("Bulk curriculum indexing summary must use a single audited commit");
if(!auditSanitizer.includes("knownPupils")||!auditSanitizer.includes("[اسم محجوب]"))throw new Error("Audit sanitizer must redact known pupil and guardian names");

const attendanceReminderFunction=applicationJS.slice(applicationJS.indexOf("function ensureDailyAttendanceReminder()"),applicationJS.indexOf("\nfunction bindGlobalEvents()",applicationJS.indexOf("function ensureDailyAttendanceReminder()")));
if(!attendanceReminderFunction.includes("if(!persist())throw new Error")||!attendanceReminderFunction.includes("state=previousState")||!attendanceReminderFunction.includes("state.notifications.slice(0,300)"))throw new Error("تذكير الحضور يجب أن يحفظ بشكل ذري مع حد الاحتفاظ والتراجع عند الفشل");
const notifyFunction=applicationJS.slice(applicationJS.indexOf("function notify("),applicationJS.indexOf("\nfunction toast(",applicationJS.indexOf("function notify(")));
const toastFunction=applicationJS.slice(applicationJS.indexOf("function toast("),applicationJS.indexOf("\nfunction themeContrastColor(",applicationJS.indexOf("function toast(")));
if(!applicationJS.slice(applicationJS.indexOf("function logOperation("),applicationJS.indexOf("\nfunction commitAuditedMutation(",applicationJS.indexOf("function logOperation("))).includes("auditWriteFailurePending=true")||!toastFunction.includes("if(auditWriteFailurePending)")||!notifyFunction.includes("if(auditWriteFailurePending)"))throw new Error("Legacy write failures must suppress immediate success feedback after rollback");
for(const contract of ["dedupeWindowMs=10*60*1000","if(duplicate)return true","state=structuredClone(previousState)","if(!persist())throw new Error","state=previousState","refreshBadge()"])if(!notifyFunction.includes(contract))throw new Error("Notification deduplication and rollback contract missing: "+contract);
const aiSettingsFunction=applicationJS.slice(applicationJS.indexOf("function openAIProviderSettings()"),applicationJS.indexOf("\nfunction decodeGeminiJson(",applicationJS.indexOf("function openAIProviderSettings()")));
if(!aiSettingsFunction.includes("commitAuditedMutation")||aiSettingsFunction.includes('logOperation("تغيير محرك المساعد الذكي"'))throw new Error("AI provider settings and audit entry must commit atomically");
const themeSettingsFunction=applicationJS.slice(applicationJS.indexOf("function openThemeSettings()"),applicationJS.indexOf("\nfunction openSocialSettings(",applicationJS.indexOf("function openThemeSettings()")));
if(!themeSettingsFunction.includes("commitAuditedMutation")||themeSettingsFunction.includes('logOperation("تغيير مظهر التطبيق"'))throw new Error("Theme settings and audit entry must commit atomically");
const clearAlertsFunction=applicationJS.slice(applicationJS.indexOf('root.querySelector("#clear-alerts").onclick'),applicationJS.indexOf("\n  });",applicationJS.indexOf('root.querySelector("#clear-alerts").onclick')));
if(!clearAlertsFunction.includes("commitAuditedMutation")||clearAlertsFunction.includes("logOperation("))throw new Error("Clearing alerts and its audit entry must commit atomically");
const automaticBackupFunction=applicationJS.slice(applicationJS.indexOf("function ensureAutomaticSafetySnapshot()"),applicationJS.indexOf("\nfunction logOperation(",applicationJS.indexOf("function ensureAutomaticSafetySnapshot()")));
if(!automaticBackupFunction.includes("if(!persist())")||!automaticBackupFunction.includes("state.settings.lastAutoSnapshotAt=previousTimestamp")||!automaticBackupFunction.includes("return true;"))throw new Error("النسخ التلقائي يجب ألا يحدّث موعده عند فشل حفظ الحالة");
const automaticBackupHarness={state:{settings:{backupFrequency:"يومي",lastAutoSnapshotAt:""}},automaticSnapshotLastError:"",safetySnapshot:()=>true,persist:()=>false,Date,console};
vm.createContext(automaticBackupHarness);
vm.runInContext(automaticBackupFunction,automaticBackupHarness);
const failedAutomaticBackup=automaticBackupHarness.ensureAutomaticSafetySnapshot();
if(failedAutomaticBackup!==false||automaticBackupHarness.state.settings.lastAutoSnapshotAt!==""||!automaticBackupHarness.automaticSnapshotLastError.includes("تعذر حفظ موعد"))throw new Error("فشل حفظ موعد النسخ التلقائي يجب أن يعيد الموعد السابق ويعرض سبب التعثر");
automaticBackupHarness.persist=()=>true;
const successfulAutomaticBackup=automaticBackupHarness.ensureAutomaticSafetySnapshot();
if(successfulAutomaticBackup!==true||!automaticBackupHarness.state.settings.lastAutoSnapshotAt||automaticBackupHarness.automaticSnapshotLastError!=="")throw new Error("النسخ التلقائي الناجح يجب أن يحفظ موعده ويمسح التعثر");
const savedAutomaticTimestamp=automaticBackupHarness.state.settings.lastAutoSnapshotAt;
if(automaticBackupHarness.ensureAutomaticSafetySnapshot()!==false||automaticBackupHarness.state.settings.lastAutoSnapshotAt!==savedAutomaticTimestamp)throw new Error("لا يجب تكرار النسخ قبل انقضاء الفترة المحددة");
automaticBackupHarness.state.settings.backupFrequency="معطل";
if(automaticBackupHarness.ensureAutomaticSafetySnapshot()!==false)throw new Error("خيار تعطيل النسخ يجب أن يمنع النسخ التلقائي");

if(!applicationJS.includes("آخر نقطة استعادة ناجحة")||!applicationJS.includes("موعد النسخة التلقائية القادمة")||!applicationJS.includes("نقاط الاستعادة المتاحة")||!applicationJS.includes("آخر تعثر خلال الجلسة الحالية")||!applicationJS.includes("automaticSnapshotLastError"))throw new Error("لوحة حالة النسخ يجب أن تعرض آخر نسخة والموعد القادم والعدد وسبب التعثر");
if(!applicationJS.includes("function updateBackupFrequency(frequency)")||!applicationJS.includes("if(!updateBackupFrequency(e.target.value))")||!applicationJS.includes("function getAutomaticSnapshotNextLabel(frequency,lastAuto,now=Date.now())")||!applicationJS.includes("مستحقة الآن؛ ستُنشأ عند فتح التطبيق أو عودته للواجهة"))throw new Error("تغيير تكرار النسخ يجب أن يحفظ إعداداً صالحاً ويعرض موعد النسخة المتأخرة بوضوح");
if(!stylesheetCSS.includes(".backup-status-grid")||!stylesheetCSS.includes("var(--surface-2)")||!stylesheetCSS.includes("var(--text)"))throw new Error("تنسيق حالة النسخ يجب أن يستخدم ألوان الثيم النشط");

const safetyRestoreCheck=vm.runInContext(`(()=>{
  const oldState=state;
  const oldStorage=localStorage;
  const memory=new Map();
  localStorage={getItem:key=>memory.get(key)||null,setItem:(key,value)=>memory.set(key,value)};
  activeSafetyKey="safety-test";
  state={...structuredClone(DEFAULT_STATE),settings:{...DEFAULT_STATE.settings,schoolName:"الحالة الحالية",telegramBotToken:"current-secret"},students:[{id:"current-pupil",fullName:"التلميذ الحالي"}]};
  const snapshot={id:"snapshot-valid",schemaVersion:1,ownerId:null,reason:"نسخة اختبار",at:"2026-12-24T10:00:00.000Z",data:{...structuredClone(DEFAULT_STATE),settings:{...DEFAULT_STATE.settings,schoolName:"الحالة المستعادة",telegramBotToken:"backup-secret"},students:[{id:"restored-pupil",fullName:"التلميذ المستعاد"}]}};
  memory.set("safety-test",JSON.stringify([JSON.parse(JSON.stringify(snapshot))]));
  let persisted=0,logged=0,synced=0;
  persist=()=>{persisted++;return true;};logOperation=()=>{logged++;};syncNativeBellSchedule=()=>{synced++;};toast=()=>{};
  const restored=restoreSafetySnapshot(snapshot);
  const saved=JSON.parse(memory.get("safety-test")||"[]");
  const good=restored&&state.students[0]?.id==="restored-pupil"&&state.settings.schoolName==="الحالة المستعادة"&&state.settings.telegramBotToken==="current-secret"&&saved.length===2&&saved[0].data.students[0].id==="current-pupil"&&persisted===1&&logged===0&&synced===1;
  const stableState=state,stableWrites=persisted;
  const invalid=restoreSafetySnapshot({...snapshot,data:{...snapshot.data,students:{}}});
  const invalidRejected=!invalid&&state===stableState&&persisted===stableWrites;
  const originalSet=localStorage.setItem;
  localStorage.setItem=()=>{throw new Error("quota");};
  const quotaRejected=!restoreSafetySnapshot(snapshot)&&state===stableState&&persisted===stableWrites;
  localStorage.setItem=originalSet;
  state=oldState;localStorage=oldStorage;
  return {validRestore:good,invalidRejected,quotaRejected};
})()`,context);
if(!safetyRestoreCheck.validRestore||!safetyRestoreCheck.invalidRejected||!safetyRestoreCheck.quotaRejected)throw new Error("اختبار تكامل استعادة النسخة الداخلية وحماية الحالة الحالية");
if(!applicationJS.includes("return true;")||!applicationJS.includes("return false;")||!applicationJS.includes("تعذر إنشاء نقطة الأمان"))throw new Error("فشل إنشاء النسخة الداخلية يجب أن يظهر للمستخدم ولا يُسجّل كنجاح");




const dynamicResourceCheck=vm.runInContext(`(()=>{state.subjects.push({id:"subject_custom_resource",name:"التربية الفنية",gradeIds:[5,6],icon:"🎨",active:true,aliases:[]});const entries=buildDynamicCurriculumCatalog().filter(item=>item.subjectId==="subject_custom_resource");if(entries.length!==6||entries.some(item=>![5,6].includes(item.gradeLevel)))throw new Error("الموارد لا تتبع المواد والصفوف الديناميكية");state.subjects.find(item=>item.id==="subject_custom_resource").active=false;if(buildDynamicCurriculumCatalog().some(item=>item.subjectId==="subject_custom_resource"))throw new Error("المادة المتوقفة ظهرت في كتالوج الموارد");return entries.length;})()`,context);
if(dynamicResourceCheck!==6)throw new Error("اختبار كتالوج الموارد الديناميكي");

const requiredScoreRanges=[
  {required:{},max:9},
  {required:{notebookRequired:true},max:7},
  {required:{activityRequired:true},max:7},
  {required:{notebookRequired:true,activityRequired:true},max:5}
];
for(const item of requiredScoreRanges){
  const actual=vm.runInContext(`calculateDailyInspectionScore(${JSON.stringify({dailyScore:99,...item.required})})`,context);
  if(actual.availableDailyScore!==item.max||actual.dailyScore!==item.max)throw new Error("مجال درجة التقييم الأساسي غير صحيح");
}
const zeroScore=vm.runInContext('calculateDailyInspectionScore({dailyScore:0,notebookRequired:true,activityRequired:true,notebookCompleted:true,activityCompleted:true,attendanceStatus:"حاضر"})',context);
if(zeroScore.totalDaily!==4||zeroScore.totalWithAttendance!==5)throw new Error("يجب قبول درجة صفر وإضافة الواجب والحضور بصورة مستقلة");
const notebookCompletionCases=[["full",2],["half",1],["none",0]];
for(const [notebookCompletion,expected] of notebookCompletionCases){
 const actual=vm.runInContext(`calculateDailyInspectionScore({dailyScore:5,notebookRequired:true,notebookCompletion:"${notebookCompletion}"})`,context);
 if(actual.notebookScore!==expected||actual.totalDaily!==5+expected)throw new Error("درجة واجب الدفتر غير صحيحة للحالة: "+notebookCompletion);
}
const activityCompletionCases=[["full",2],["half",1],["none",0]];
for(const [activityCompletion,expected] of activityCompletionCases){
 const actual=vm.runInContext(`calculateDailyInspectionScore({dailyScore:5,activityRequired:true,activityCompletion:"${activityCompletion}"})`,context);
 if(actual.activityScore!==expected||actual.totalDaily!==5+expected)throw new Error("درجة واجب النشاط غير صحيحة للحالة: "+activityCompletion);
}
const legacyActivity=vm.runInContext('calculateDailyInspectionScore({dailyScore:5,activityRequired:true,activityCompleted:true})',context);
if(legacyActivity.activityScore!==2)throw new Error("يجب الحفاظ على سجلات واجب النشاط القديمة المنجز بالكامل");
if(!applicationJS.includes("session.setupCompleted")||!applicationJS.includes("notebookRequired")||!applicationJS.includes("activityRequired")||!applicationJS.includes("behaviorEnabled"))throw new Error("أسئلة ما قبل التفقد");
if(!applicationJS.includes('data-notebook-completion="${value}"')||!applicationJS.includes('data-activity-completion="${value}"')||!applicationJS.includes('notebookLabels={full:"حل الواجب",half:"حل نصفه",none:"لم يحل"}')||!applicationJS.includes('activityLabels={full:"حل الواجب",half:"حل نصفه",none:"لم يحل"}')||!applicationJS.includes('savedNotebookCompletion==="full"')||!applicationJS.includes("notebookCompletion:savedNotebookCompletion"))throw new Error("يجب حفظ حالات الدفتر والنشاط الثلاث مع دعم سجلات الإنجاز القديمة");
if(!applicationJS.includes('homeworkDefaults.notebookCompletion||"full"')||!applicationJS.includes('homeworkDefaults.activityCompletion||"full"')||!applicationJS.includes('state.homeworkDefaults[homeworkDefaultsKey].notebookCompletion=savedNotebookCompletion')||!applicationJS.includes('state.homeworkDefaults[homeworkDefaultsKey].activityCompletion=savedActivityCompletion'))throw new Error("يجب أن تبقى حالة حل الواجب الافتراضية محفوظة لكل تلميذ حتى يغيّرها المعلم");
if(!applicationJS.includes("points:0")||applicationJS.includes('points:behavior==="إيجابي"?1:-1'))throw new Error("السلوك يجب ألا يخصم درجات");
if(!applicationJS.includes('class="inspection-details is-open"')||!applicationJS.includes('${liveStatsMarkup}')||!applicationJS.includes('id="mark-present"')||!applicationJS.includes('id="mark-absent"')||!applicationJS.includes("اختر حالة أخرى قبل الحفظ")||!applicationJS.includes("اختر حالة أخرى</option>"))throw new Error("يجب إبقاء التقييمات مفتوحة ومنع حفظ حالة افتراضية غير مقصودة");

const inspectionScoreCases=[
  {input:{dailyScore:9},available:9,daily:9,homework:0,total:9},
  {input:{dailyScore:9,notebookRequired:true,notebookCompleted:true},available:7,daily:7,homework:2,total:9},
  {input:{dailyScore:7,activityRequired:true,activityCompleted:false},available:7,daily:7,homework:0,total:7},
  {input:{dailyScore:5,notebookRequired:true,activityRequired:true,notebookCompleted:true,activityCompleted:true},available:5,daily:5,homework:4,total:9},
  {input:{dailyScore:9,notebookRequired:true,activityRequired:true,notebookCompleted:false,activityCompleted:false},available:5,daily:5,homework:0,total:5},
  {input:{dailyScore:99,notebookRequired:true},available:7,daily:7,homework:0,total:7},
  {input:{dailyScore:-4,activityRequired:true},available:7,daily:0,homework:0,total:0},
  {input:{dailyScore:5,notebookRequired:true,notebookCompleted:true,attendanceStatus:"غائب"},available:7,daily:5,homework:2,total:7}
];
for(const item of inspectionScoreCases){
  const actual=vm.runInContext(`calculateDailyInspectionScore(${JSON.stringify(item.input)})`,context);
  if(actual.availableDailyScore!==item.available||actual.dailyScore!==item.daily||actual.homeworkScore!==item.homework||actual.totalDaily!==item.total)throw new Error("خطأ في حساب التقييم اليومي والواجبات: "+JSON.stringify(item.input));
}
const attendanceCase=vm.runInContext('calculateDailyInspectionScore({dailyScore:9,attendanceStatus:"حاضر"})',context);
if(attendanceCase.attendanceScore!==1||attendanceCase.totalWithAttendance!==10)throw new Error("درجة الحضور المستقلة");
const behaviorNoPenalty=vm.runInContext('calculateDailyInspectionScore({dailyScore:7,notebookRequired:true,notebookCompleted:true,attendanceStatus:"حاضر"})',context);
if(behaviorNoPenalty.totalWithAttendance!==10)throw new Error("السلوك يجب ألا يخصم من مجموع التقييم");
if(!applicationJS.includes("function calculateDailyInspectionScore("))throw new Error("دالة حساب التقييم اليومي الجديدة");

const expectedLevels=[[0,"ضعيف"],[4,"ضعيف"],[5,"متوسط"],[6,"متوسط"],[7,"جيد"],[8,"جيد جداً"],[9,"ممتاز"],[10,"ممتاز"]];
for(const [score,expected] of expectedLevels){
  const actual=vm.runInContext(`gradeLabel(${score})`,context);
  if(actual!==expected)throw new Error(`تصنيف الدرجة ${score}: المتوقع ${expected}، الفعلي ${actual}`);
}
const invalidGradeIsolationCheck=vm.runInContext(`(()=>{
 const daily=dailyAssessmentValues([
  {assessment:"يومي",date:"2026-12-06",score:null,maxScore:10,updatedAt:"2026-12-06T10:00:00Z"},
  {assessment:"يومي",date:"2026-12-07",score:"",maxScore:10},
  {assessment:"يومي",date:"2026-12-08",score:0,maxScore:10},
  {assessment:"يومي",date:"2026-12-09",score:11,maxScore:10},
  {assessment:"يومي",date:"2026-12-10",score:9,maxScore:9}
 ]);
 const weekly=monthlyAssessmentBreakdown([
  {assessment:"يومي",date:"2026-12-06",score:null,maxScore:10},
  {assessment:"يومي",date:"2026-12-07",score:"",maxScore:10},
  {assessment:"يومي",date:"2026-12-08",score:0,maxScore:10},
  {assessment:"أسبوعي",date:"2026-12-08",score:null,updatedAt:"2026-12-08T12:00:00Z"}
 ]);
 return {daily,weekly:weekly.weekly};
})()`,context);
if(JSON.stringify(invalidGradeIsolationCheck.daily)!==JSON.stringify([0,10]))throw new Error("يجب استبعاد الدرجة الفارغة وغير الصالحة مع الإبقاء على الصفر الحقيقي وتحويل /9 إلى /10");
if(invalidGradeIsolationCheck.weekly[1]!==0)throw new Error("يجب ألا تتحول الدرجة الأسبوعية الفارغة إلى صفر، ويُحتسب الصفر فقط عند وجود تقييم حقيقي");

const weeklyRoundingCases=[[[10,7,5,8],8],[[7.1,7.2,7.3,7.4],7],[[7.5,7.6,7.7,7.9],8],[[10,7,null,5,8],8],[[7.4],7],[[7.499],7],[[7.5],8]];
for(const [values,expected] of weeklyRoundingCases){const actual=vm.runInContext(`roundWeeklyAverage(${JSON.stringify(values)})`,context);if(actual!==expected)throw new Error("تقريب المعدل الأسبوعي غير صحيح: "+JSON.stringify(values)+" => "+actual);}
if(vm.runInContext("roundWeeklyAverage([])",context)!==null)throw new Error("الأسبوع الذي لا يحتوي درجات يجب أن يبقى بلا نتيجة");
const calendarWeekCheck=vm.runInContext(`monthlyAssessmentBreakdown([
 {assessment:"يومي",date:"2026-12-06",score:10,maxScore:10},
 {assessment:"يومي",date:"2026-12-07",score:7,maxScore:10},
 {assessment:"يومي",date:"2026-12-08",score:5,maxScore:10},
 {assessment:"يومي",date:"2026-12-09",score:8,maxScore:10}
])`,context);
if(calendarWeekCheck.weekly[1]!==8)throw new Error("يجب جمع درجات الأحد إلى الخميس في الأسبوع الفعلي وقسمتها على الأيام المسجلة، لا تقسيم الشهر إلى كتل تبدأ باليوم الأول");
const schoolWeekCheck=vm.runInContext(`monthlyAssessmentBreakdown([
 {assessment:"يومي",date:"2026-12-06",score:10,maxScore:10},
 {assessment:"يومي",date:"2026-12-07",score:7,maxScore:10},
 {assessment:"يومي",date:"2026-12-08",score:5,maxScore:10},
 {assessment:"يومي",date:"2026-12-09",score:8,maxScore:10},
 {assessment:"يومي",date:"2026-12-11",score:0,maxScore:10},
 {assessment:"يومي",date:"2026-12-12",score:0,maxScore:10}
])`,context);
if(schoolWeekCheck.weekly[1]!==8)throw new Error("يجب استبعاد الجمعة والسبت من معدل الأسبوع المدرسي");
const duplicateDayCheck=vm.runInContext(`monthlyAssessmentBreakdown([
 {assessment:"يومي",date:"2026-12-06",score:6,maxScore:10,updatedAt:"2026-12-06T08:00:00Z"},
 {assessment:"يومي",date:"2026-12-06",score:10,maxScore:10,updatedAt:"2026-12-06T09:00:00Z"},
 {assessment:"يومي",date:"2026-12-07",score:8,maxScore:10}
])`,context);
if(duplicateDayCheck.weekly[1]!==9)throw new Error("عند وجود أكثر من سجل لليوم نفسه يعتمد آخر تعديل مرة واحدة فقط");
const ninePointScaleCheck=vm.runInContext(`monthlyAssessmentBreakdown([
 {assessment:"يومي",date:"2026-12-06",score:9,maxScore:9},
 {assessment:"يومي",date:"2026-12-07",score:6.3,maxScore:9}
])`,context);
if(ninePointScaleCheck.weekly[1]!==9)throw new Error("يجب تحويل درجات التفقد من 9 إلى مقياس 10 قبل حساب المعدل الأسبوعي");
const dailyExpectedLevels=[[0,"ضعيف"],[3.6,"ضعيف"],[4.5,"متوسط"],[5.4,"متوسط"],[6.3,"جيد"],[7.2,"جيد جداً"],[8.1,"ممتاز"],[9,"ممتاز"]];
for(const [score,expected] of dailyExpectedLevels){
  const actual=vm.runInContext(`dailyGradeLabel(${score})`,context);
  if(actual!==expected)throw new Error(`تصنيف التقييم اليومي ${score}/9: المتوقع ${expected}، الفعلي ${actual}`);
}
for(const expression of ["-1","10","NaN",'""',"null"]){
  const actual=vm.runInContext(`dailyGradeLabel(${expression})`,context);
  if(actual!=="—")throw new Error(`يجب رفض درجة التفقد خارج مجال 0–9: ${expression}`);
}

const liveCounterCheck=vm.runInContext(`dailyInspectionCounters({a:{status:"حاضر"},b:{status:"متأخر"},c:{status:"غائب"},d:{status:"إجازة"},e:{status:"استئذان"},legacy:{status:"غائب"}},["a","b","c","d","e","new"])`,context);
if(liveCounterCheck.total!==6||liveCounterCheck.inspected!==5||liveCounterCheck.present!==2||liveCounterCheck.absent!==1||liveCounterCheck.leave!==2||liveCounterCheck.remaining!==1)throw new Error("يجب أن تستبعد العدادات السجلات القديمة التي لا تخص قائمة التلاميذ الحالية");
const attendanceSyncCheck=vm.runInContext(`(()=>{const fixture={dailySessions:{"2026-12-27|c1":{date:"2026-12-27",classId:"c1",subject:"العلوم",records:{p1:{status:"حاضر",attendanceScore:1,dailyTotal:7,score:7,notebookCompleted:true,activityCompleted:true,homeworkScore:4,skill:"قراءة",behavior:"إيجابي"}}}},grades:[{studentId:"p1",classId:"c1",subject:"اللغة العربية",date:"2026-12-27",assessment:"يومي",source:"التفقد اليومي",score:8,attendanceScore:1},{studentId:"p1",classId:"c1",subject:"العلوم",date:"2026-12-27",assessment:"يومي",source:"التفقد اليومي",score:7,attendanceScore:1}],homework:{"2026-12-27|c1|العلوم":{p1:{notebook:true,workbook:true,notebookRequired:true,activityRequired:true,status:"تمت المتابعة"}}},behavior:[{id:"b1",sourceKey:"2026-12-27|c1|p1",studentId:"p1"}],students:[{id:"p1",fullName:"تلميذ تجريبي"}],notifications:[]};const changed=syncAttendanceWithDailyInspection(fixture,"2026-12-27|c1","p1",{status:"غائب",updatedAt:"2026-12-27T08:00:00.000Z"});return {changed,record:fixture.dailySessions["2026-12-27|c1"].records.p1,wrongSubject:fixture.grades[0],grades:fixture.grades,homework:fixture.homework["2026-12-27|c1|العلوم"].p1,behavior:fixture.behavior,notifications:fixture.notifications};})()`,context);
if(!attendanceSyncCheck.changed||attendanceSyncCheck.record.status!=="غائب"||attendanceSyncCheck.record.attendanceScore!==0||attendanceSyncCheck.record.dailyTotal!==null||attendanceSyncCheck.record.homeworkScore!==0||attendanceSyncCheck.wrongSubject.attendanceScore!==1||attendanceSyncCheck.wrongSubject.score!==8||attendanceSyncCheck.grades.length!==1||attendanceSyncCheck.homework.status!=="غائب"||attendanceSyncCheck.homework.notebook||attendanceSyncCheck.homework.workbook||attendanceSyncCheck.behavior.length!==0||attendanceSyncCheck.notifications.length!==1||attendanceSyncCheck.notifications[0].read!==false)throw new Error("تحويل التلميذ إلى غائب يجب أن يزيل تقييم التفقد وواجباته وسلوكه من المادة المطابقة ويصدر تنبيهاً واحداً دون المساس بمواد أخرى");
const presentAgain=vm.runInContext(`(()=>{const fixture={dailySessions:{"2026-12-27|c1":{date:"2026-12-27",classId:"c1",subject:"العلوم",records:{p1:{status:"غائب",dailyTotal:null,score:null}}}},grades:[],homework:{"2026-12-27|c1|العلوم":{p1:{notebookRequired:true,activityRequired:true,status:"غائب",notebook:false,workbook:false}}},behavior:[]};syncAttendanceWithDailyInspection(fixture,"2026-12-27|c1","p1",{status:"حاضر"});return {record:fixture.dailySessions["2026-12-27|c1"].records.p1,homework:fixture.homework["2026-12-27|c1|العلوم"].p1};})()`,context);
if(presentAgain.record.status!=="حاضر"||presentAgain.record.dailyTotal!==null||presentAgain.homework.status!=="بانتظار التفقد")throw new Error("إعادة التلميذ إلى حاضر لا تستعيد درجات قديمة أو واجبات منسوخة؛ تنتظر إعادة التفقد");
const resolvedAbsence=vm.runInContext(`(()=>{const fixture={dailySessions:{"2026-12-27|c1":{date:"2026-12-27",classId:"c1",subject:"العلوم",records:{p1:{status:"غائب",dailyTotal:null}}}},grades:[],homework:{},behavior:[],notifications:[{marker:"daily-absence:p1:2026-12-27",read:false}]};syncAttendanceWithDailyInspection(fixture,"2026-12-27|c1","p1",{status:"حاضر"});return fixture.notifications[0];})()`,context);
if(!resolvedAbsence.read||!resolvedAbsence.resolvedAt)throw new Error("يجب إغلاق تنبيه الغياب عند تصحيح الحالة إلى حاضر");
const invalidGradeLabels=[["NaN","—"],["-1","—"],["11","—"],['""',"—"],["null","—"]];
for(const [expression,expected] of invalidGradeLabels){const actual=vm.runInContext(`gradeLabel(${expression})`,context);if(actual!==expected)throw new Error(`يجب رفض الدرجة خارج المجال أو غير الرقمية: ${expression}`);}
if(!applicationJS.includes('class="inspection-stats"')||!applicationJS.includes("لم يُسجلوا بعد"))throw new Error("إحصائيات التفقد يجب أن تفصل المتبقين عن الغائبين");
if(!applicationJS.includes("data-daily-level")||!applicationJS.includes("data-gradebook-level")||!applicationJS.includes("function dailyGradeLabel(score)")||!applicationJS.includes("dailyGradeLabel(Number(value))")||!applicationJS.includes("}/9</small>"))throw new Error("تصنيف مستويات التفقد يجب أن يحول من 9 إلى 10 للعرض مع إبقاء الدرجة الأصلية من 9");
vm.runInContext(`(()=>{
  for(const subject of [
    {id:"subject_math",name:"الرياضيات",gradeIds:[1]},
    {id:"subject_islamic",name:"التربية الإسلامية",gradeIds:[2]},
    {id:"subject_science",name:"العلوم",gradeIds:[3]}
  ]){
    const existing=subjectById(subject.id)||subjectByName(subject.name);
    if(existing)Object.assign(existing,subject,{active:true});
    else state.subjects.push({...subject,icon:"📚",active:true,aliases:[]});
  }
  return true;
})()`,context);
const islamicQuestions=vm.runInContext('window.AssessmentPrintStudio.generateQuestions("ISLAMIC_GRADE_2","الحديث الشريف",6,"متوسط",123)',context);
if(islamicQuestions.length!==6||islamicQuestions.some(q=>!q.requiresTeacherReview||!q.sourceNote||["قصير","مقارنة","رسم"].includes(q.type)))throw new Error("توليد أسئلة الإسلامية يجب أن يستخدم قوالب إسلامية مع مراجعة النص المقرر");
const mathQuestions=vm.runInContext('window.AssessmentPrintStudio.generateQuestions("MATHEMATICS_GRADE_1","الجمع",4,"متوسط",123)',context);
if(mathQuestions.length!==4||mathQuestions.some(q=>q.grade!==1||q.type!=="جمع"))throw new Error("توليد أسئلة رياضيات الأول");
const scienceQuestions=vm.runInContext('window.AssessmentPrintStudio.generateQuestions("SCIENCE_GRADE_3","دورة حياة النبات",3,"متوسط",123)',context);
if(scienceQuestions.length!==3||scienceQuestions.some(q=>q.grade!==3))throw new Error("توليد أسئلة علوم الثالث");
if(!assessmentPrintStudioJS.includes('escapeHTML(s.fullName)')||!assessmentPrintStudioJS.includes("prepareAssessmentGradeCommit")||!assessmentPrintStudioJS.includes("rawScore/maxScore")||!assessmentPrintStudioJS.includes("assessmentId:assessment.id")||!assessmentPrintStudioJS.includes("function commitAssessmentGradesTransaction("))throw new Error("ربط اسم التلميذ أو ترحيل درجة الاختبار ذرياً إلى سجل الدرجات من 10");


const result=vm.runInContext(`(()=>{
  const morning=buildPeriodTimes("صباحي"),evening=buildPeriodTimes("مسائي");
  if(morning[0].start!=="8:00 ص"||morning[5].end!=="12:30 م")throw new Error("توقيت الصباحي");
  if(evening[0].start!=="1:00 م"||evening[5].end!=="5:25 م")throw new Error("توقيت المسائي");
  if(schoolShiftForDay(0)!=="صباحي"||schoolShiftForDay(1)!=="صباحي"||schoolShiftForDay(2)!=="مسائي"||schoolShiftForDay(3)!=="مسائي"||schoolShiftForDay(4)!=="مسائي")throw new Error("توزيع الدوام المطلوب: الأحد والاثنين صباحي والثلاثاء إلى الخميس مسائي");
  state.schedule={"صباحي|phase-class|0|1|slot":{subject:"اللغة العربية"}};applySchedulePhase(true);
  if(schoolShiftForDay(0)!=="مسائي"||schoolShiftForDay(1)!=="مسائي"||schoolShiftForDay(2)!=="صباحي"||schoolShiftForDay(3)!=="صباحي"||schoolShiftForDay(4)!=="صباحي")throw new Error("عكس توزيع الدوام بعد تغيير المرحلة");
  if(!state.schedule["مسائي|phase-class|0|1|slot"]||state.schedule["مسائي|phase-class|0|1|slot"].subject!=="اللغة العربية")throw new Error("نقل الجدول من صباحي إلى مسائي بعد نصف السنة مع الحفاظ على بيانات الحصة");
  applySchedulePhase(false);
  if(!state.schedule["صباحي|phase-class|0|1|slot"]||state.schedule["صباحي|phase-class|0|1|slot"].subject!=="اللغة العربية")throw new Error("إعادة الجدول من مسائي إلى صباحي قبل نصف السنة");
  state.subjects=[
    {id:"subject_math",name:"الرياضيات",gradeIds:[1],icon:"➗",active:false,aliases:[]},
    {id:"subject_islamic",name:"التربية الإسلامية",gradeIds:[1],icon:"📖",active:false,aliases:[]},
    {id:"subject_arabic",name:"اللغة العربية",gradeIds:[1],icon:"📖",active:false,aliases:[]},
    {id:"subject_english",name:"اللغة الإنجليزية",gradeIds:[1],icon:"🔤",active:false,aliases:[]},
    {id:"subject_science",name:"العلوم",gradeIds:[1],icon:"🔬",active:false,aliases:[]}
  ];
  state.classes=[{id:"c1",grade:"الأول",section:"أ",shift:"صباحي",primarySubject:"العلوم"}];
  if(defaultSubjectForClass("c1")!=="")throw new Error("يجب عدم اختيار مادة مؤرشفة تلقائياً للصف");
  state.classes[0].primarySubject="الرياضيات";
  state.teachers=[{id:"t1",name:"معلم",monitorDays:[1]}];
  for(const subject of state.subjects)subject.active=true;
  if(defaultSubjectForClass("c1")!=="الرياضيات")throw new Error("اختيار المادة النشطة المحددة للصف");
  const subjectConfig=validateClassSubjectConfiguration([
    {subject:"الرياضيات",teacherId:"t1",weeklyCount:6},
    {subject:"اللغة العربية",teacherId:"t1",weeklyCount:9},
    {subject:"العلوم",teacherId:"t1",weeklyCount:4},
    {subject:"التربية الإسلامية",teacherId:"t1",weeklyCount:5},
    {subject:"اللغة الإنجليزية",teacherId:"t1",weeklyCount:6}
  ],30,30,state.teachers);
  if(subjectConfig.error||subjectConfig.total!==30||subjectConfig.rows.length!==5)throw new Error("حفظ مواد وحصص الصف: "+JSON.stringify(subjectConfig));
  if(!validateClassSubjectConfiguration([...subjectConfig.rows,{subject:"الرياضيات",teacherId:"t1",weeklyCount:0}],30,30,state.teachers).error)throw new Error("منع تكرار المادة");
  if(!validateClassSubjectConfiguration(subjectConfig.rows,29,30,state.teachers).error)throw new Error("مطابقة مجموع الحصص");
  if(!validateClassSubjectConfiguration(subjectConfig.rows,30.5,30,state.teachers).error)throw new Error("رفض عدد حصص أسبوعي كسري للصف");
  if(!validateClassSubjectConfiguration([{subject:"الرياضيات",teacherId:"t1",weeklyCount:5.5}],5.5,30,state.teachers).error)throw new Error("رفض عدد حصص كسري للمادة");
  if(!validateClassSubjectConfiguration([{subject:"الرياضيات",teacherId:"t1",weeklyCount:-1}],-1,30,state.teachers).error)throw new Error("رفض نصاب مادة سالب");
  state.classes[0].subjectAssignments=subjectConfig.rows;
  if(classSubjectAssignments(state.classes[0])[0].teacherId!=="t1"||!classSubjectOptions(state.classes[0]).includes("اللغة العربية"))throw new Error("ربط المادة بالمعلم");
  const customSubject=subjectById("subject_arabic"),customKey=subjectKeyFor(customSubject.id,1);if(subjectMetaFromKey(customKey)?.subjectId!==customSubject.id)throw new Error("توليد مفتاح مادة ديناميكي");
  customSubject.aliases=[...customSubject.aliases,"اللغة العربية"];customSubject.name="اللغة الأم";renameSubjectReferences(customSubject,"اللغة العربية","اللغة الأم");if(subjectByName("اللغة الأم")?.id!==customSubject.id||state.classes[0].subjectAssignments.find(row=>row.subjectId===customSubject.id)?.subject!=="اللغة الأم")throw new Error("تغيير اسم المادة مع حفظ الارتباطات");
  customSubject.active=false;if(curriculumSubjectOptions().some(item=>item.subjectId===customSubject.id))throw new Error("إيقاف المادة يجب أن يخفيها من الاختيارات الجديدة");if(!validateClassSubjectConfiguration([{subject:"اللغة الأم",teacherId:"t1",weeklyCount:30}],30,30,state.teachers,1).error)throw new Error("منع تخصيص مادة متوقفة");customSubject.active=true;
  if(!validateClassSubjectConfiguration([{subject:"الرياضيات",teacherId:"t1",weeklyCount:30}],30,30,state.teachers,2).error)throw new Error("منع ربط المادة بصف غير مخصص لها");
  const preservedCount=state.subjects.length;state.subjectsInitialized=false;ensureSubjectRegistry();if(state.subjects.length<preservedCount)throw new Error("الحفاظ على سجل المواد المستورد");
  state.classes=[];ensurePrimaryClasses();
  if(state.classes.length!==6||state.classes.some(cls=>cls.subjectAssignments.length!==activeSubjectsForGrade(GRADES.indexOf(cls.grade)+1).length))throw new Error("ربط مواد الصفوف وفق سجل المواد الديناميكي");
  state.classes=[{id:"c1",grade:"الأول",weeklyTarget:30,subjectAssignments:subjectConfig.rows,subjectQuotas:Object.fromEntries(subjectConfig.activeRows.map(row=>[row.subject,row.weeklyCount]))}];
  state.releases=[{teacherId:"t1",days:[2],shift:"اليوم كاملاً"}];
  state.schedule={"صباحي|c1|0|1|slot":{teacherId:"t1",subject:"الرياضيات"}};
  if(teacherScheduleSummary("t1").count!==1||teacherScheduleSummary("t1").subjects!=="الرياضيات")throw new Error("احتساب حصص المعلم من الجدول");
  if(!validateScheduleAssignment({key:"صباحي|c1|0|1|other",shift:"صباحي",classId:"c1",day:0,period:1,subject:"العلوم",teacherId:"t1"}).hard)throw new Error("تعارض المعلم");
  if(!validateScheduleAssignment({key:"صباحي|c1|2|2|slot",shift:"صباحي",classId:"c1",day:2,period:2,subject:"الرياضيات",teacherId:"t1"}).hard)throw new Error("التفريغ");
  const fourWeekRows=[
    {studentId:"four-week",subject:"الرياضيات",assessment:"يومي",date:"2026-09-01",score:8},
    {studentId:"four-week",subject:"الرياضيات",assessment:"يومي",date:"2026-09-07",score:10},
    {studentId:"four-week",subject:"الرياضيات",assessment:"يومي",date:"2026-09-08",score:6},
    {studentId:"four-week",subject:"الرياضيات",assessment:"يومي",date:"2026-09-14",score:8},
    {studentId:"four-week",subject:"الرياضيات",assessment:"يومي",date:"2026-09-15",score:10},
    {studentId:"four-week",subject:"الرياضيات",assessment:"يومي",date:"2026-09-21",score:8},
    {studentId:"four-week",subject:"الرياضيات",assessment:"يومي",date:"2026-09-22",score:4},
    {studentId:"four-week",subject:"الرياضيات",assessment:"يومي",date:"2026-09-29",score:6}
  ];
  state.grades=fourWeekRows;
  const fourWeekSummary=summaryForStudent("four-week","الرياضيات","2026-09");
  if(fourWeekSummary.weekly!==7.4||fourWeekSummary.monthly!==7.4)throw new Error("يجب احتساب متوسط الأسابيع الفعلية المسجلة (8، 8، 9، 6، 6) دون اختراع أسبوع إضافي");
  const fourWeekStudentBefore=state.students.find(student=>student.id==="four-week");
  if(!fourWeekStudentBefore)state.students.push({id:"four-week",classId:"c1",classHistory:[]});
  const fourWeekRegister=monthlyRegisterData("four-week","الرياضيات","2026-09")[0];
  if(JSON.stringify(fourWeekRegister.weekly)!==JSON.stringify([8,8,9,6,6,null])||fourWeekRegister.monthly!==7.4)throw new Error("يجب عرض الأسابيع الفعلية حتى الأسبوع السادس في سجل الصف الأول");
  const explicitWeekRows=[...fourWeekRows,
    {studentId:"four-week",subject:"الرياضيات",assessment:"أسبوعي",date:"2026-09-07",score:8},
    {studentId:"four-week",subject:"الرياضيات",assessment:"أسبوعي",date:"2026-09-14",score:6},
    {studentId:"four-week",subject:"الرياضيات",assessment:"أسبوعي",date:"2026-09-21",score:10},
    {studentId:"four-week",subject:"الرياضيات",assessment:"أسبوعي",date:"2026-09-28",score:4}
  ];
  state.grades=explicitWeekRows;
  const explicitWeekCheck={summary:summaryForStudent("four-week","الرياضيات","2026-09"),register:monthlyRegisterData("four-week","الرياضيات","2026-09")[0]};
  if(explicitWeekCheck.summary.monthly!==7.2||JSON.stringify(explicitWeekCheck.register.weekly)!==JSON.stringify([8,8,6,10,4,null]))throw new Error("يجب وضع التقييم الأسبوعي اليدوي في أسبوعه الفعلي واستكمال الأسابيع الأخرى من التقييم اليومي");
  if(average([null,undefined,"",8,10])!==9)throw new Error("القيم المفقودة لا تُحسب صفراً ضمن المتوسط");
  const monthlyOverrideRows=[...fourWeekRows,{studentId:"four-week",subject:"الرياضيات",assessment:"شهري",date:"2026-09-30",score:6}];
  state.grades=monthlyOverrideRows;
  const monthlyOverride=summaryForStudent("four-week","الرياضيات","2026-09").monthly;
  if(monthlyOverride!==6)throw new Error("الحفاظ على التقييم الشهري اليدوي المسجل");
   state.grades=[
     {studentId:"scale-test",subject:"الرياضيات",assessment:"يومي",date:"2026-09-03",score:9,maxScore:9},
     {studentId:"scale-test",subject:"الرياضيات",assessment:"يومي",date:"2026-09-06",score:6.3,maxScore:9}
   ];
   const normalizedDailySummary=summaryForStudent("scale-test","الرياضيات","2026-09");
   if(normalizedDailySummary.daily!==8.5)throw new Error("يجب عرض متوسط التفقد اليومي من 9 بعد تحويله إلى مقياس 10");
   state.grades=monthlyOverrideRows;
  const legacyMarkup=legacyRegisterTable("four-week","الرياضيات","2026-09");
  if(legacyMarkup.includes("NaN")||legacyMarkup.includes("[object Object]"))throw new Error("عدم عرض قيم غير صالحة في التقرير التقليدي");
  for(const expected of ["٩","٨","٦"])if(!legacyMarkup.includes(expected))throw new Error("التقرير التقليدي لا يعرض متوسط الأسبوع "+expected);
   if(!legacyMarkup.includes("السادس"))throw new Error("التقرير التقليدي يجب أن يعرض جميع الأسابيع الفعلية في الشهر");
  state.grades=fourWeekRows;
  const registerRow=monthlyRegisterData("four-week","الرياضيات","2026-09").find(row=>row.key==="2026-09");
  if(!registerRow||JSON.stringify(registerRow.weekly)!==JSON.stringify([8,8,9,6,6,null])||registerRow.monthly!==7.4)throw new Error("مطابقة سجل الصف الأول مع أسابيع التقويم الفعلية");
  if(!fourWeekStudentBefore)state.students=state.students.filter(student=>student.id!=="four-week");


  state.grades=[{studentId:"s1",subject:"الرياضيات",assessment:"يومي",date:"2026-09-01",score:8},{studentId:"s1",subject:"الرياضيات",assessment:"يومي",date:"2026-09-02",score:10}];
  if(summaryForStudent("s1","الرياضيات","2026-09").monthly!==9)throw new Error("متوسط الدرجات");
  state.homework={"2026-09-01|c1|الرياضيات":{s1:{notebook:true,workbook:true}},"2026-09-02|c1|الرياضيات":{s1:{notebook:true,workbook:false}}};
  if(homeworkRates("s1","c1","الرياضيات","2026-09-02").month!==75)throw new Error("نسبة الواجب");
  const imported=parseStudentImport("الاسم,الهاتف,ولي الأمر,الميلاد\\nحسن علي كريم,07800000000,علي كريم,2020-01-01","c1");
  if(imported.length!==1||!imported[0].valid||imported[0].fullName!=="حسن علي كريم")throw new Error("استيراد التلاميذ");
  if(splitDelimitedLine('"حسن علي كريم","0780,000"',",")[1]!=="0780,000")throw new Error("CSV مقتبس");
  if(normalizeImportedDate("43831")!=="2020-01-01")throw new Error("تاريخ Excel");
  const registerMonths=schoolYearMonthRows("2027-02");
  if(registerMonths[0].key!=="2026-09"||registerMonths.at(-1).key!=="2027-05")throw new Error("أشهر سجل الصف الأول");
  const chunks=chunkEducationalText("أ".repeat(2200),1000,100);if(chunks.length<2||chunks.some(chunk=>chunk.length>1000))throw new Error("تقطيع نص PDF");
  const localPlan=buildOfflineTeachingPlan({subjectEnum:"SCIENCE_GRADE_3",gradeLevel:3,conceptTitle:"دورة حياة النبات",date:"2026-09-10"});
  if(localPlan.generated_methods_json.pedagogical_methods.length!==10||!localPlan.generated_methods_json.five_e_science_plan?.engage||!localPlan.differentiated_tracks_json?.weak_intervention)throw new Error("الخطة المحلية والخماسية");
  state.students=[{id:"s1",classId:"c1",fullName:"حسن علي كريم",phone:"07800000000",guardianName:"علي كريم",birthDate:"2020-01-01",studentNumber:"1",repeated:false,livesWithParents:"نعم",orphan:"غير يتيم",notes:""}];
  state.behavior=[];
  const primaryReport=primaryGradeRegister(state.students[0],"الرياضيات","2027-02",1);
  if(!primaryReport.includes("سجل الدرجات للصفوف الأولية")||!primaryReport.includes("رقم الصفحة")||!primaryReport.includes("حسن علي كريم"))throw new Error("نموذج طباعة الصف الأول");
  state.settings.periodsPerDay=6;
  const scheduleSubjects=["اللغة العربية","الرياضيات","العلوم","التربية الإسلامية","اللغة الإنجليزية"],scheduleCounts=[9,6,5,5,5];
  state.classes=GRADES.map((grade,classIndex)=>{const subjectAssignments=scheduleSubjects.map((subject,subjectIndex)=>({id:"asg"+(classIndex+1)+"_"+(subjectIndex+1),subject,teacherId:"tg"+(((classIndex*5+subjectIndex)%10)+1),weeklyCount:scheduleCounts[subjectIndex]}));return{id:"cg"+(classIndex+1),grade,weeklyTarget:30,subjectAssignments,subjectQuotas:Object.fromEntries(subjectAssignments.map(row=>[row.subject,row.weeklyCount]))};});
  state.teachers=Array.from({length:10},(_,index)=>({id:"tg"+(index+1),name:"معلم "+(index+1),monitorDays:index===1?[1]:[]}));
  state.subjects.forEach(subject=>subject.gradeIds=GRADES.map((_,index)=>index+1));
  state.releases=[{teacherId:"tg3",days:[0],shift:"اليوم كاملاً"},{teacherId:"tg2",days:[4],shift:"اليوم كاملاً"}];state.monitorSchedule={1:["tg2"]};state.schedule={};
  const readiness=wholeScheduleReadiness();if(!readiness.ready||readiness.totalLessons!==180)throw new Error("جاهزية توليد الجدول الكامل");
  const validMonitorPlan=validateMonitorAssignments({0:["tg1","tg2"],1:["tg3"],2:[],3:[],4:["tg4"]}),duplicateMonitorPlan=validateMonitorAssignments({0:["tg1","tg1"],1:[],2:[],3:[],4:[]}),unknownMonitorPlan=validateMonitorAssignments({0:["missing"],1:[],2:[],3:[],4:[]}),overLimitMonitorPlan=validateMonitorAssignments({0:["tg1","tg2","tg3","tg4","tg5"],1:[],2:[],3:[],4:[]});
  if(!validMonitorPlan.valid||!duplicateMonitorPlan.error||!unknownMonitorPlan.error||!overLimitMonitorPlan.error)throw new Error("التحقق من عدد المراقبين ومنع التكرار والمعرفات غير المعروفة");
  const releasedTeacherLoad=readiness.teacherLoadDetails.find(item=>item.teacherId==="tg3"),monitoredTeacherLoad=readiness.teacherLoadDetails.find(item=>item.teacherId==="tg2");
  if(!releasedTeacherLoad||releasedTeacherLoad.available!==24||!releasedTeacherLoad.releasedDays.includes(0))throw new Error("حساب السعة الأسبوعية بعد يوم التفريغ");
  if(!monitoredTeacherLoad||!monitoredTeacherLoad.monitorDays.includes(1))throw new Error("دمج أيام المراقبة من سجل المعلم وجدول المراقبة");
  if(readiness.teacherLoadDetails.some(item=>item.assigned>item.available))throw new Error("منع تجاوز نصاب المعلم للسعة الأسبوعية المتاحة");
  state.classes[0].hidden=true;
  const hiddenReadiness=wholeScheduleReadiness(),hiddenPrint=fullSchedulePrintMarkup();
  state.classes[0].hidden=false;
  if(hiddenReadiness.classRows.length!==5||hiddenReadiness.totalLessons!==150||hiddenPrint.includes('colspan="2">الصف الأول</th>'))throw new Error("يجب استبعاد الصف المخفي من التوليد والطباعة دون حذف بياناته");
  const generated=buildWholeSchoolSchedule(90);if(!generated.schedule||generated.unresolved.length||Object.keys(generated.schedule).length!==180)throw new Error("توليد الجدول الكامل: "+JSON.stringify({hasSchedule:!!generated.schedule,lessonCount:Object.keys(generated.schedule||{}).length,unresolved:(generated.unresolved||[]).map(task=>({classId:task.classId,grade:task.grade,subject:task.subject,teacherId:task.teacherId,index:task.index})),readiness:generated.readiness?.issues||[]}));
  const generatedEntries=Object.entries(generated.schedule),teacherSlots=new Set(),classSlots=new Set();
  for(const [key,item] of generatedEntries){
    const parts=key.split("|");
    if(parts.length!==5||parts[1]!==item.classId||!byId(state.classes,item.classId))throw new Error("يجب أن يبقى كل درس مرتبطاً بمعرّف شعبته الصحيح");
    const classSlot=[parts[0],parts[1],parts[2],parts[3]].join("|");
    if(classSlots.has(classSlot))throw new Error("لا يجوز وضع حصتين للشعبة نفسها في الوقت نفسه");
    classSlots.add(classSlot);
    if(!item.teacherId)throw new Error("كل حصة مولدة يجب أن تحمل معرّف معلم");
    const teacherSlot=[item.teacherId,parts[0],parts[2],parts[3]].join("|");
    if(teacherSlots.has(teacherSlot))throw new Error("تعارض معلم بين شعبتين في الوقت نفسه");
    teacherSlots.add(teacherSlot);
    if(item.className!==classLabel(byId(state.classes,item.classId)))throw new Error("اسم الشعبة في الحصة المولدة لا يطابق سجل الشعبة");
  }
  const releasedKeys=Object.entries(generated.schedule).filter(([,item])=>item.teacherId==="tg3").map(([key])=>key);if(releasedKeys.some(key=>Number(key.split("|")[2])===0))throw new Error("مراعاة تفريغ المعلم في التوليد");
  const mathLessons=generatedEntries.filter(([,item])=>item.classId==="cg1"&&item.subject==="الرياضيات");
  if(mathLessons.length!==6)throw new Error("يجب الحفاظ على نصاب الرياضيات الأسبوعي للشعبة");
  for(const [mathKey] of mathLessons){
    const parts=mathKey.split("|");
    if(hasAdjacentMathLesson(generated.schedule,{shift:parts[0],classId:"cg1",day:Number(parts[2]),period:Number(parts[3]),exceptKey:mathKey}))throw new Error("التوليد وضع حصتي رياضيات متتاليتين للشعبة نفسها");
  }
  const separatedMath={"صباحي|cg1|0|1|slot":{classId:"cg1",subject:"الرياضيات"},"صباحي|cg1|0|2|slot":{classId:"cg1",subject:"العلوم"}};
  if(hasAdjacentMathLesson(separatedMath,{shift:"صباحي",classId:"cg1",day:0,period:3}))throw new Error("يجب السماح بتكرار الرياضيات في اليوم نفسه إذا فصلت بين الحصتين مادة أخرى");
  const adjacentMath={...separatedMath,"صباحي|cg1|0|2|slot":{classId:"cg1",subject:"الرياضيات"}};
  if(!hasAdjacentMathLesson(adjacentMath,{shift:"صباحي",classId:"cg1",day:0,period:2}))throw new Error("يجب اكتشاف حصتي الرياضيات المتجاورتين");
  const previousSchedule=state.schedule;
  state.schedule={"صباحي|cg1|0|1|slot":{classId:"cg1",subject:"الرياضيات",teacherId:"tg2"}};
  const adjacentManual=validateScheduleAssignment({key:"صباحي|cg1|0|2|slot",shift:"صباحي",classId:"cg1",day:0,period:2,subject:"الرياضيات",teacherId:"tg2"});
  const separatedManual=validateScheduleAssignment({key:"صباحي|cg1|0|3|slot",shift:"صباحي",classId:"cg1",day:0,period:3,subject:"الرياضيات",teacherId:"tg2"});
  if(!adjacentManual.hard||!adjacentManual.hard.includes("متتاليتين"))throw new Error("التحقق اليدوي لم يمنع حصتي رياضيات متتاليتين");
  if(separatedManual.hard)throw new Error("التحقق اليدوي منع تكرار الرياضيات رغم وجود مادة فاصلة");
  state.schedule=previousSchedule;
  const firstGradeArabic=generatedEntries.filter(([,item])=>item.classId==="cg1"&&item.subject==="اللغة العربية");
  if(firstGradeArabic.length!==9||firstGradeArabic.some(([key])=>![1,2].includes(Number(key.split("|")[3]))))throw new Error("يجب حصر عربي الصف الأول في الحصتين الأولى والثانية");
  const firstGradeArabicLate=validateScheduleAssignment({key:"صباحي|cg1|0|3|slot",shift:"صباحي",classId:"cg1",day:0,period:3,subject:"اللغة العربية",teacherId:"tg1"});
  if(!firstGradeArabicLate.hard)throw new Error("يجب منع إسناد عربي الصف الأول خارج الحصتين الأولى والثانية");
  state.schedule=generated.schedule;const printable=fullSchedulePrintMarkup();if(!printable.includes('colspan="2"')||!printable.includes("جدول يوم الأحد")||!printable.includes("المادة")||!printable.includes("المعلم")||!printable.includes("السادسة"))throw new Error("نموذج طباعة الجدول الكامل");
  return {morningEnd:morning[5].end,eveningEnd:evening[5].end,grade:9,homework:75,imported:imported.length};
})()`,context);


const dailySaveIntegration=vm.runInContext(`(()=>{
  navigate=()=>{};persist=()=>true;
  state.grades=[];state.attendance={};state.homework={};state.homeworkDefaults={};state.behavior=[];state.operations=[];state.notifications=[];state.students=[];state.dailySessions={};
  const student={id:"daily-score-test",classId:"c1",fullName:"تلميذ اختبار"};state.students=[student];
  const pupils=[student],cls={grade:"الأول"};
  const session={date:"2026-12-13",classId:"c1",notebookRequired:true,activityRequired:true,behaviorEnabled:true,records:{}};state.dailySessions["2026-12-13|c1"]=session;
  saveDailyInspection({session,pupils,index:0,student,cls,subject:"اللغة العربية (القراءة الجديدة)",status:"حاضر",score:5,skill:"قراءة الكلمات",notebookCompleted:true,activityCompleted:true,behavior:"يحتاج متابعة",note:"اختبار"});
  const record=state.dailySessions["2026-12-13|c1"].records[student.id],grade=state.grades[0],behavior=state.behavior[0],homework=state.homework["2026-12-13|c1|اللغة العربية (القراءة الجديدة)"][student.id];
  if(record.dailyTotal!==9||record.dailyBaseScore!==5||record.attendanceScore!==1||grade.score!==9||grade.maxScore!==9)throw new Error("حفظ مكونات التقييم اليومي");
  if(!homework.notebook||!homework.workbook||behavior.points!==0)throw new Error("حفظ الواجب ومنع خصم السلوك");
  if(state.homeworkDefaults["c1|"+student.id]?.notebookCompletion!=="full"||state.homeworkDefaults["c1|"+student.id]?.activityCompletion!=="full")throw new Error("يجب أن يبدأ الدفتر والنشاط افتراضياً بحالة حل الواجب");
  const halfSession={date:"2026-12-14",classId:"c1",notebookRequired:false,activityRequired:true,behaviorEnabled:false,records:{}};state.dailySessions["2026-12-14|c1"]=halfSession;
  saveDailyInspection({session:halfSession,pupils,index:0,student,cls,subject:"اللغة العربية (القراءة الجديدة)",status:"حاضر",score:7,skill:"قراءة الكلمات",notebookCompleted:false,activityCompletion:"half",behavior:"طبيعي",note:""});
  const halfRecord=state.dailySessions["2026-12-14|c1"].records[student.id],halfHomework=state.homework["2026-12-14|c1|اللغة العربية (القراءة الجديدة)"][student.id];
  if(halfRecord.activityScore!==1||halfRecord.activityCompletion!=="half"||halfRecord.dailyTotal!==8||halfHomework.activityStatus!=="نصف"||halfHomework.workbook)throw new Error("حفظ حالة نصف واجب النشاط بدرجة واحدة دون اعتباره مكتملاً بالكامل");
  if(state.homeworkDefaults["c1|"+student.id]?.notebookCompletion!=="full"||state.homeworkDefaults["c1|"+student.id]?.activityCompletion!=="half")throw new Error("يجب حفظ تغيير النشاط للتلميذ مع إبقاء افتراضي الدفتر كما هو");
  const one={date:"2026-12-15",classId:"c1",notebookRequired:true,activityRequired:false,behaviorEnabled:false,records:{}};state.dailySessions["2026-12-15|c1"]=one;
  saveDailyInspection({session:one,pupils,index:0,student,cls,subject:"اللغة العربية (القراءة الجديدة)",status:"حاضر",score:7,skill:"عام",notebookCompleted:false,activityCompleted:false,behavior:"طبيعي",note:""});
  const oneRecord=state.dailySessions["2026-12-15|c1"].records[student.id];
  if(oneRecord.availableDailyScore!==7||oneRecord.dailyTotal!==7)throw new Error("حفظ حالة واجب واحد غير منجز: "+JSON.stringify({oneRecord,keys:Object.keys(state.dailySessions)}));
  const failSession={date:"2026-12-16",classId:"c1",notebookRequired:false,activityRequired:false,behaviorEnabled:true,records:{}};state.dailySessions["2026-12-16|c1"]=failSession;const beforeFailedDaily=state;persist=()=>false;const failedDailySave=saveDailyInspection({session:failSession,pupils,index:0,student,cls,subject:"اللغة العربية (القراءة الجديدة)",status:"غائب",score:null,skill:"عام",notebookCompleted:false,activityCompleted:false,behavior:"طبيعي",note:""});const failedWriteRolledBack=failedDailySave===false&&state===beforeFailedDaily&&!state.attendance["2026-12-16|c1"];
  return {bothHomeworkTotal:record.dailyTotal,attendance:record.attendanceScore,behaviorPoints:behavior.points,oneHomeworkTotal:oneRecord.dailyTotal,failedWriteRolledBack};
})()`,context);
if(dailySaveIntegration.bothHomeworkTotal!==9||dailySaveIntegration.attendance!==1||dailySaveIntegration.behaviorPoints!==0||dailySaveIntegration.oneHomeworkTotal!==7||!dailySaveIntegration.failedWriteRolledBack)throw new Error("اختبار تكامل حفظ التفقد والتراجع عند فشل التخزين");

context.salt=webcrypto.getRandomValues(new Uint8Array(16));context.iv=webcrypto.getRandomValues(new Uint8Array(12));
const key=await vm.runInContext(`backupKey("strong-pass",salt)`,context);
const raw=new TextEncoder().encode('{"students":[]}');const encrypted=await webcrypto.subtle.encrypt({name:"AES-GCM",iv:context.iv},key,raw);const decrypted=await webcrypto.subtle.decrypt({name:"AES-GCM",iv:context.iv},key,encrypted);
if(new TextDecoder().decode(decrypted)!=='{"students":[]}')throw new Error("تشفير النسخة الاحتياطية");
// اختبارات إنشاء حساب محلي أزيلت مع إلغاء تسجيل الدخول المحلي نهائياً.
console.log("تم اجتياز اختبارات المنطق والتشفير",result);

// Premium subject-management UI preserves registry actions and archived-history safeguards.
if(!subjectManagementJS.includes('class="subject-admin-hero"')||!subjectManagementJS.includes('class="subject-admin-stats"')||!subjectManagementJS.includes('data-subject-edit')||!subjectManagementJS.includes('data-subject-toggle')||!subjectManagementJS.includes('data-subject-delete'))throw new Error("واجهة إدارة المواد الفاخرة أو إجراءاتها غير مكتملة");
if(!subjectManagementJS.includes("subjectReferenceCount(item)")||!subjectManagementJS.includes("renameSubjectReferences(subject,oldName,name)")||!subjectManagementJS.includes("item.active=nextActive"))throw new Error("حماية السجلات التاريخية أو تعديل/أرشفة المواد غير موجود");
if(!stylesheetCSS.includes(".subject-admin-hero")||!stylesheetCSS.includes(".subject-admin-item"))throw new Error("تنسيق إدارة المواد المرتبط بمتغيرات الثيم غير مكتمل");

const subjectCssBlock=stylesheetCSS.slice(stylesheetCSS.indexOf("/* Premium subject administration screen"));
if(!subjectCssBlock.includes("var(--primary)")||!subjectCssBlock.includes("var(--primary-2)")||!subjectCssBlock.includes("var(--accent)")||!subjectCssBlock.includes("var(--surface)")||!subjectCssBlock.includes("var(--text)")||!subjectCssBlock.includes("var(--muted)")||!subjectCssBlock.includes("var(--success)")||!subjectCssBlock.includes("var(--warning)"))throw new Error("ألوان إدارة المواد لا تتبع متغيرات الثيم كاملة");
if(/#[0-9a-f]{3,8}\b|rgba?\(/i.test(subjectCssBlock.replace(/rgba?\(255,255,255,[^)]+\)/g,"")))throw new Error("توجد ألوان ثابتة غير شفافة في واجهة إدارة المواد");
if(/body\.dark\s+\.subject-admin/.test(subjectCssBlock))throw new Error("يجب ألا تحتاج إدارة المواد إلى ألوان داكنة ثابتة منفصلة عن متغيرات الثيم");


// Premium settings hub structure, ordering, search and retained secondary settings.
const settingsStart=applicationJS.indexOf("function openSettings() {");
const settingsEnd=applicationJS.indexOf("function appLockNativeAvailable()",settingsStart);
const settingsSource=applicationJS.slice(settingsStart,settingsEnd);
const expectedSettingsActions=["materials","students","account","security","backup","printing","activity","appearance","about"];
const settingsActions=[...settingsSource.matchAll(/action:"([^"]+)"/g)].map(match=>match[1]);
if(JSON.stringify(settingsActions)!==JSON.stringify(expectedSettingsActions))throw new Error("ترتيب أقسام الإعدادات التسعة غير مطابق للترتيب المعتمد");
for(const token of ["settings-hero","settings-search-input","settings-entry","openActivitySettings","openAboutSettings","openSchoolInfoSettings","openSocialSettings","navigate(\"studentRecordsManagement\")","openAppLockSettings","openSyncSettings","openThemeSettings"])if(!settingsSource.includes(token))throw new Error("واجهة الإعدادات الجديدة تفتقد الربط أو العنصر: "+token);
if(!applicationJS.includes("function openSchoolMaterialsManagementSettings()")||!applicationJS.includes("navigate(\"subjectsManagement\")"))throw new Error("مسار إدارة المواد يجب أن يكون داخل قائمة إدارة المواد والصفوف المنبثقة من الإعدادات");
if(!stylesheetCSS.includes(".settings-modal-card")||!stylesheetCSS.includes(".settings-hero")||!stylesheetCSS.includes("--on-primary")||!stylesheetCSS.includes("var(--surface)")||!stylesheetCSS.includes(".settings-entry[hidden]")||stylesheetCSS.includes("body.dark .settings-modal-card"))throw new Error("تنسيق الإعدادات الفاخر أو ربطه بمتغيرات الثيم والبحث غير مكتمل");
if(!settingsSource.includes('data-activity-go="operations"')||!settingsSource.includes('data-activity-go="announcements"')||!settingsSource.includes("data-about-school")||!settingsSource.includes("data-about-social"))throw new Error("يجب المحافظة على مسارات سجل العمليات والتبليغات ومعلومات المدرسة والتواصل");

const studentManagementStart=applicationJS.indexOf("function renderStudentRecordsManagement()");
const studentManagementEnd=applicationJS.indexOf("function renderClasses()",studentManagementStart);
const studentManagementSource=applicationJS.slice(studentManagementStart,studentManagementEnd);
if(studentManagementStart<0||studentManagementEnd<0)throw new Error("شاشة إدارة سجلات التلاميذ غير موجودة");
for(const token of ["student-records-hero","student-records-stats","student-record-query","student-record-class","student-record-sort","data-record-profile","data-record-edit","hiddenPupilCount","visibleClasses()","openStudentForm"])if(!studentManagementSource.includes(token))throw new Error("إدارة سجلات التلاميذ تفتقد وظيفة: "+token);
if(!applicationJS.includes('studentRecordsManagement:renderStudentRecordsManagement')||!applicationJS.includes('navigate("studentRecordsManagement")'))throw new Error("مسار إدارة سجلات التلاميذ غير مربوط بالإعدادات أو نظام التنقل");
if(!studentManagementSource.includes("classes.some(cls=>cls.id===routeContext.classId)"))throw new Error("يجب تصفير مرشح الصف المخفي أو غير المتاح");
if(!applicationJS.includes('if(returnRoute==="studentRecordsManagement")renderStudentRecordsManagement();else renderClasses();'))throw new Error("يجب أن تعود إضافة/تعديل/حذف التلميذ إلى شاشة إدارة السجلات عند فتح النموذج منها");
const studentCssBlock=stylesheetCSS.slice(stylesheetCSS.indexOf("/* Unified student records management"));
for(const token of ["var(--primary)","var(--primary-2)","var(--accent)","var(--surface)","var(--text)","var(--muted)","var(--success)","var(--warning)"])if(!studentCssBlock.includes(token))throw new Error("ألوان إدارة سجلات التلاميذ لا تتبع الثيم: "+token);
if(studentCssBlock.includes("body.dark .student-record"))throw new Error("إدارة سجلات التلاميذ تعتمد على ألوان داكنة ثابتة منفصلة");


// Cloud account registration and password recovery requirements.
if(!cloudAuthSyncJS.includes("first_name: first")||!cloudAuthSyncJS.includes("last_name: second")||!cloudAuthSyncJS.includes("age: parsedAge"))throw new Error("بيانات الاسم والعمر يجب أن تحفظ في بيانات مستخدم Supabase");
if(!cloudAuthSyncJS.includes("resetPasswordForEmail")||!cloudAuthSyncJS.includes("updateUser({ password: value })")||!cloudAuthSyncJS.includes("flow=recovery"))throw new Error("استعادة كلمة المرور يجب أن تستخدم البريد وتحديث كلمة مرور Supabase فعلياً");
if(!applicationJS.includes('name="firstName"')||!applicationJS.includes('name="secondName"')||!applicationJS.includes('name="email" type="email"')||!applicationJS.includes('name="passwordConfirm"')||!applicationJS.includes('name="age"'))throw new Error("نموذج إنشاء الحساب لا يحتوي الاسم والبريد الإلكتروني والعمر وتأكيد الرمز");
if(!applicationJS.includes('id="auth-forgot"')||!applicationJS.includes("sendPasswordReset(values.email)")||!applicationJS.includes("updatePassword(values.password)"))throw new Error("واجهة نسيان كلمة المرور أو تحديثها غير مربوطة بالخدمة");
// Classroom welcome intro and accessible skip path before the sign-in screen.
if(!applicationJS.includes("function renderWelcomeIntro(onComplete = () => {})")||!applicationJS.includes('id="welcome-skip"')||!applicationJS.includes("renderWelcomeIntro(() =>"))throw new Error("الشاشة الترحيبية أو زر تخطي المشهد غير مربوطين ببوابة الدخول");
if(!stylesheetCSS.includes(".welcome-stage.is-focus .welcome-board")||!stylesheetCSS.includes("@keyframes teacher-enter")||!stylesheetCSS.includes("@keyframes bag-set-down")||!stylesheetCSS.includes("@keyframes pointer-raise"))throw new Error("حركات مشهد دخول المعلم والسبورة غير موجودة");
if(!stylesheetCSS.includes("Refined sign-in screen")||!stylesheetCSS.includes(".auth-card{position:relative"))throw new Error("تنسيق واجهة الدخول على السبورة غير موجود");

if(!applicationJS.includes("window.__welcomeIntroCancel?.()")||!applicationJS.includes("window.__welcomeCaptionTimers"))throw new Error("يجب إلغاء مؤقتات الترحيب عند الانتقال للدخول لمنع تداخل الشاشات");
if(!applicationJS.includes('class="welcome-board-fields"')||!applicationJS.includes("البريد الإلكتروني</span><span>الرمز السري"))throw new Error("يجب إظهار حقول الدخول التوضيحية على السبورة");
if(!applicationJS.includes("دخول بالبريد الإلكتروني"))throw new Error("زر الدخول بالبريد الإلكتروني غير واضح في الواجهة");
if(!stylesheetCSS.includes(".welcome-board-fields{")||!stylesheetCSS.includes(".welcome-bag{left:25%}"))throw new Error("تفاصيل السبورة ووضع الحقيبة على الطاولة غير مكتملة");


// Arabic grade-one letter lessons: curriculum order, six sessions, pupil-scoped persistence.
const letterManifest=JSON.parse(fs.readFileSync(path.join(root,"curriculum/arabic-grade-1-letter-lessons.json"),"utf8"));
const letterLessonUI=fs.readFileSync(path.join(root,"curriculum-letter-lessons.js"),"utf8");
const expectedBookLetters=["ب","م","د","ف","ر","س","ن","ت","ة","و","ي","ق","ل","ط","ع","ح","ش","ز","ج","ص","أ","ض","خ","ث","ك","غ","هـ","ذ","ظ"];
if(letterManifest.letters.length!==expectedBookLetters.length||letterManifest.letters.some((item,index)=>item.letter!==expectedBookLetters[index]))throw new Error("ترتيب دروس الحروف لا يطابق تسلسل كتاب القراءة");
if(letterManifest.letters.some(item=>item.sessions?.length!==6||!Number.isInteger(item.readingBook?.printedPage)))throw new Error("كل حرف يجب أن يتضمن ست حصص ورقم الصفحة المطبوعة");
if(!letterManifest.bookStructure?.warmup||letterManifest.bookStructure.warmup.printedPages.start!==7||letterManifest.bookStructure.warmup.printedPages.end!==16)throw new Error("صفحات التهيئة غير معرفة في فهرس الكتاب");
if(!applicationJS.includes("window.getArabicLetterLessonStudents")||!applicationJS.includes("window.setArabicLetterLessonSession")||!applicationJS.includes("curriculumLetterProgress: {}"))throw new Error("تقدم الحصص يجب أن يُحفظ ضمن حالة التطبيق لكل تلميذ");
if(!letterLessonUI.includes("getArabicLetterLessonProgress")||!letterLessonUI.includes("setArabicLetterLessonSession")||!letterLessonUI.includes("letter-lesson-student"))throw new Error("واجهة متابعة الحصص لا تستخدم سجل التلميذ");
if(!applicationJS.includes("window.openArabicLetterBookPage")||!applicationJS.includes("requestedPage"))throw new Error("فتح صفحة الدرس داخل قارئ PDF غير مربوط");
console.log("تم اجتياز اختبارات خطة الحروف وربط تقدم التلميذ");


// Unified A4 print studio: report coverage, editable header, role terminology and complete pupil records.
const unifiedPrintStart=applicationJS.indexOf("function renderUnifiedPrintStudio()");
const unifiedPrintEnd=applicationJS.indexOf("function renderReports()",unifiedPrintStart);
const unifiedPrintSource=applicationJS.slice(unifiedPrintStart,unifiedPrintEnd);
if(unifiedPrintStart<0||unifiedPrintEnd<0)throw new Error("مركز الطباعة الموحد غير مربوط بصفحة التقارير");
for(const token of ["students","attendance","grades","behavior","homework","plans","schedule","individual","unifiedPrintTable","unifiedIndividualPrint","unifiedStudentAttendance","unifiedStudentHomework","printAdministrationName","printSchoolGender","printTerm","الدور الأول","الدور الثاني","14 نقطة","6mm","14mm"])if(!applicationJS.includes(token))throw new Error("مركز الطباعة يفتقد متطلباً: "+token);
if(!unifiedPrintSource.includes("openUnifiedPrint(type.value")||!unifiedPrintSource.includes("save-print-header")||!unifiedPrintSource.includes("unified-pupil"))throw new Error("أزرار اختيار التقرير وحفظ الترويسة غير مربوطة");
if(!applicationJS.includes("function unifiedIndividualPrint(student,options={})")||!applicationJS.includes("attendance.length")||!applicationJS.includes("grades.length")||!applicationJS.includes("homework.length")||!applicationJS.includes("behavior.length"))throw new Error("الملف الفردي لا يجمع جميع السجلات المطلوبة");
if(!applicationJS.includes("function renderReports() {\n  renderUnifiedPrintStudio();"))throw new Error("صفحة التقارير لا تعرض مركز الطباعة الموحد");


if(!applicationJS.includes("Number(state.settings.printFontSize)||14")||!applicationJS.includes("fontSize+'pt")||applicationJS.includes("font-size:8.5pt")||applicationJS.includes("font-size:9.5pt")||applicationJS.includes("font-size:11pt"))throw new Error("يجب أن يكون حجم خط الطباعة الافتراضي 14 نقطة وقابلاً للتعديل ضمن الإعدادات");

if(!applicationJS.includes("counter(page)")||!applicationJS.includes("counter(pages)"))throw new Error("ترقيم صفحات تقارير الطباعة غير موجود");


// Print-data fidelity: match the actual student, attendance, homework and behaviour schemas.
for(const token of ["student.fatherJob","student.fatherIlliterate","student.repeated","student.previousGrade","student.previousYear","student.livesWith","record.notebookRequired","record.activityRequired","record.status","x.parentFollowup","x.resolved","x.severity","x.action","n('متأخر')","isClassVisible(byId(state.classes,s.classId))","subjectSelect.innerHTML"])if(!applicationJS.includes(token))throw new Error("تقرير الطباعة لا يطابق حقول السجل الفعلية: "+token);
if(applicationJS.includes("student.fatherProfession")||applicationJS.includes("student.guardianPhone"))throw new Error("تقرير التلميذ يستخدم أسماء حقول غير موجودة في نموذج بيانات التلميذ");

for(const token of ['data-go="schoolYear"','data-go="dataSafety"','id="test-telegram"','openExternal(state.settings.telegramGroup'])if(!applicationJS.includes(token))throw new Error("مركز التقارير فقد إحدى خدمات الأرشيف أو الاستعادة أو Telegram: "+token);


// Dense reports must select narrow margins from actual record counts, not pupil count alone.
const densityStart=applicationJS.indexOf("const selectedPupils=state.students.filter",applicationJS.indexOf("function openUnifiedPrint"));
const densityEnd=applicationJS.indexOf(",dense=type==='individual'?",densityStart);
if(densityStart<0||densityEnd<0)throw new Error("تعذر العثور على منطق تقدير كثافة تقارير الطباعة");
const densityLogic=applicationJS.slice(densityStart,densityEnd);
for(const token of ["type==='attendance'?","unifiedStudentAttendance(s)","type==='behavior'?","state.behavior","type==='homework'?","unifiedStudentHomework(s)","type==='plans'?","state.plans","isClassVisible(byId(state.classes,s.classId))"])if(!densityLogic.includes(token))throw new Error("حساب ازدحام الطباعة لا يشمل سجلات التقرير الفعلية: "+token);


// Print pagination contract: repeat report masthead/teacher footer and keep long record sections splittable.
const printStart=applicationJS.indexOf("function openUnifiedPrint(");
const printEnd=applicationJS.indexOf("function renderUnifiedPrintStudio()",printStart);
if(printStart<0||printEnd<0)throw new Error("تعذر العثور على وحدة إنشاء مستند الطباعة");
const printComposer=applicationJS.slice(printStart,printEnd);
const printFontHelperStart=applicationJS.indexOf("function buildUnifiedPrintFontCss(");
const printFontHelperEnd=applicationJS.indexOf("function planFontValue(",printFontHelperStart);
if(printFontHelperStart<0||printFontHelperEnd<0)throw new Error("مولّد خط الطباعة المنفصل غير موجود");
const printFontHelper=applicationJS.slice(printFontHelperStart,printFontHelperEnd);
for(const token of ["ARABIC_FONT_CATALOG.find(item => item.key === fontKey)","new URL(\"assets/fonts/\" + font.file, baseUrl).href","@font-face","font-display:block"])if(!printFontHelper.includes(token))throw new Error("مولّد الخط لا يربط الخط المحلي بمستند الطباعة: "+token);
for(const token of ["const printFont=ARABIC_FONT_CATALOG.find","buildUnifiedPrintFontCss(printFont.key,location.href)","String(fontSize)+'pt '+JSON.stringify(printFont.family)","JSON.stringify(printFont.family)"])if(!printComposer.includes(token))throw new Error("التقرير الموحد لا يستخدم خط الواجهة المختار: "+token);

for(const token of ['<table class="unified-print-layout"><thead><tr><td>', "<tfoot><tr><td>'+footer+'</td></tr></tfoot>", '.unified-print-layout>thead{display:table-header-group}', '.unified-print-layout>tfoot{display:table-footer-group}', '.unified-print-table thead{display:table-header-group}', '.unified-print-table tr{break-inside:avoid;page-break-inside:avoid}', '.unified-individual section{margin-bottom:2.5mm;break-inside:auto;page-break-inside:auto}', 'break-after:avoid;page-break-after:avoid'])if(!printComposer.includes(token))throw new Error("إعداد تقسيم صفحات الطباعة يفتقد: "+token);
if(printComposer.includes('.unified-print-footer{position:fixed'))throw new Error("التذييل الثابت قد يتداخل مع محتوى الصفحات بدلاً من تكراره ضمن مجموعة تذييل الطباعة");
if(printComposer.includes('.unified-individual section{margin-bottom:2.5mm;break-inside:avoid'))throw new Error("منع تقسيم أقسام الملف الفردي قد يسبب تجاوز صفحة كاملة عند كثرة السجلات");


// User-configurable print composition: visibility, position, editable labels, and page setup.
const printStudioStart=applicationJS.indexOf("function renderUnifiedPrintStudio()");
const printStudioEnd=applicationJS.indexOf("function renderReports()",printStudioStart);
const printStudio=applicationJS.slice(printStudioStart,printStudioEnd);
const configurablePrintKeys=["administration","school","schoolGender","reportTitle","reportSubtitle","academicYear","term","class","subject","lesson","date","time","teacher","printDate"];
for(const key of configurablePrintKeys){
 if(!printStudio.includes("['"+key+"'"))throw new Error("إعدادات الطباعة لا تعرض العنصر: "+key);
 if(!printStudio.includes("print-show-'+field[0]")||!printStudio.includes("print-label-'+field[0]")||!printStudio.includes("print-position-'+field[0]"))throw new Error("عناصر الترويسة لا تملك تحكماً بالإظهار والعنوان والموضع");
}
for(const token of ["printHeaderEnabled","printFooterEnabled","printPageNumbers","printPaperMode","printMarginMode","printFontSize","printTitleText","printSubtitleText","printLesson","printHeaderFields","حفظ جميع إعدادات الطباعة","position:"])if(!printStudio.includes(token)&&!applicationJS.includes(token))throw new Error("إعداد الطباعة القابل للتغيير مفقود: "+token);

if(!printStudio.includes('id="print-color-mode"')||!printStudio.includes('value="color"')||!printStudio.includes('value="mono"'))throw new Error("إعداد الطباعة يجب أن يتيح اختيار الملون أو الأبيض والأسود");
if(!printStudio.includes("state.settings.printColorMode=el('print-color-mode').value==='mono'?'mono':'color'")||!printStudio.includes("if(!persist()){state=previousState"))throw new Error("اختيار ألوان الطباعة يجب أن يُحفظ مع التراجع عند فشل التخزين");
const reportPaletteHelper=applicationJS.slice(applicationJS.indexOf("function getReportPalette()"),applicationJS.indexOf("\nasync function exportUnifiedReport",applicationJS.indexOf("function getReportPalette()")));
for(const token of ["getComputedStyle(document.documentElement)","--primary","--accent","--on-primary","printColorMode===","surface:\"FFFFFF\"","text:\"172332\""])if(!reportPaletteHelper.includes(token))throw new Error("لوحة ألوان التقارير يجب أن تستخدم ألوان الثيم مع ورق ونص عاليي التباين: "+token);
const unifiedPrintComposer=applicationJS.slice(applicationJS.indexOf("function openUnifiedPrint("),applicationJS.indexOf("function renderUnifiedPrintStudio()",applicationJS.indexOf("function openUnifiedPrint(")));
for(const token of ["palette=getReportPalette()","palette.primary","palette.accent","palette.onPrimary","print-color-adjust:exact"])if(!unifiedPrintComposer.includes(token))throw new Error("معاينة وطباعة التقرير لا تطبق ألوان الطباعة: "+token);
for(const token of ["buildXlsx(sheets,{palette})","sections,palette","scale:1.0,palette"])if(!applicationJS.includes(token))throw new Error("تصدير التقارير لا يمرر لوحة الألوان إلى الصيغة: "+token);
for(const token of ["function reportPalette(options={})","w:shd w:val=\"clear\"","<fonts count=\"2\">","<fills count=\"3\">","options.palette","palette.primary","palette.surface2","palette.onPrimary"])if(!reportFormatsJS.includes(token))throw new Error("تنسيق Word/Excel/الصورة لا يدعم لوحة الألوان: "+token);
if(stylesheetCSS.includes("body { background:white; color:black; }")||stylesheetCSS.includes("th, td { color:black; border-color:#aaa; }"))throw new Error("أنماط الطباعة العامة ما زالت تفرض الأبيض والأسود");
if(!stylesheetCSS.includes("-webkit-print-color-adjust:exact !important")||!stylesheetCSS.includes("background:var(--primary); color:var(--on-primary)"))throw new Error("أنماط الطباعة العامة لا تحافظ على ألوان الثيم عند الطباعة");
if(!applicationJS.includes('window.print=()=>')||!applicationJS.includes('classList.toggle("print-color-mono"')||!applicationJS.includes("window.Android.printPage()")||!stylesheetCSS.includes("body.print-color-mono { --primary:#333333"))throw new Error("اختيار الأبيض والأسود يجب أن يعمل في جميع مسارات الطباعة، بما فيها Android");

const printComposerStart=applicationJS.indexOf("function openUnifiedPrint(");
const printComposerEnd=applicationJS.indexOf("function renderUnifiedPrintStudio()",printComposerStart);
const configurablePrintComposer=applicationJS.slice(printComposerStart,printComposerEnd);
for(const token of ["state.settings.printHeaderFields","state.settings.printHeaderEnabled","state.settings.printFooterEnabled","state.settings.printPageNumbers","state.settings.printPaperMode","state.settings.printMarginMode","state.settings.printFontSize","position==='footer'","makeHeaderColumn('right')","makeHeaderColumn('center')","makeHeaderColumn('left')"])if(!configurablePrintComposer.includes(token))throw new Error("منفذ الطباعة لا يطبق إعداد العنصر: "+token);
const printSettingsCss=stylesheetCSS.slice(stylesheetCSS.lastIndexOf("/* Configurable print header controls"));
for(const token of ["var(--border)","var(--surface-2)","var(--text)","var(--muted)","var(--accent)"])if(!printSettingsCss.includes(token))throw new Error("تنسيق إعدادات الطباعة غير مرتبط بالثيم: "+token);
if(/#[0-9a-f]{3,8}|rgba?\(/i.test(printSettingsCss))throw new Error("تنسيق إعدادات الطباعة يحتوي ألواناً ثابتة خارج نظام الثيم");


// The nine-section settings hub must adapt to every selected palette without fixed component colors.
const subjectStyleStart=stylesheetCSS.indexOf(".subject-admin-hero");
const subjectStyleEnd=stylesheetCSS.indexOf("\n/* Unified student records management",subjectStyleStart);
const subjectManagementStyles=stylesheetCSS.slice(subjectStyleStart,subjectStyleEnd);
if(subjectStyleStart<0||subjectStyleEnd<0)throw new Error("تنسيق إدارة المواد غير مكتمل");
for(const token of ["var(--primary)","var(--primary-2)","var(--accent)","var(--surface)","var(--surface-2)","var(--text)","var(--muted)","var(--border)","var(--on-primary)"])if(!subjectManagementStyles.includes(token))throw new Error("ألوان إدارة المواد لا تتبع الثيم: "+token);
if(/color:white|rgba\(255,255,255/i.test(subjectManagementStyles))throw new Error("رأس إدارة المواد يستخدم لوناً أبيض ثابتاً بدلاً من لون النص المتباين للثيم");

const settingsStyleStart=stylesheetCSS.indexOf("/* Premium settings hub");
const settingsStyleEnd=stylesheetCSS.indexOf("\n/* ",settingsStyleStart+10);
const settingsStyle=stylesheetCSS.slice(settingsStyleStart,settingsStyleEnd>settingsStyleStart?settingsStyleEnd:stylesheetCSS.length);
if(settingsStyleStart<0)throw new Error("تنسيق مركز الإعدادات غير موجود");
for(const token of ["var(--primary)","var(--primary-2)","var(--accent)","var(--surface)","var(--surface-2)","var(--text)","var(--muted)","var(--border)","var(--on-primary)"])if(!settingsStyle.includes(token))throw new Error("ألوان مركز الإعدادات لا تتبع الثيم: "+token);
if(settingsStyle.includes("#")||settingsStyle.includes("rgba(")||settingsStyle.includes("rgb("))throw new Error("مركز الإعدادات يحتوي ألواناً ثابتة بدلاً من متغيرات الثيم");
if(/body\.dark \.settings-/.test(settingsStyle))throw new Error("مركز الإعدادات لا يجب أن يعتمد على لوحة ألوان داكنة ثابتة منفصلة");
if(!applicationJS.includes("function themeContrastColor(hex)")||!applicationJS.includes('setProperty("--on-primary", themeContrastColor(primary))')||!applicationJS.includes('setProperty("--on-accent", themeContrastColor(accent))'))throw new Error("ألوان النص المتباين في رأس الإعدادات لا تُحسب من الثيم النشط");
const globalBindingStart=applicationJS.indexOf("function bindGlobalEvents()");
const globalBindingEnd=applicationJS.indexOf("function navigate(",globalBindingStart);
const globalBindings=applicationJS.slice(globalBindingStart,globalBindingEnd);
if(!globalBindings.includes("window.addEventListener(\"focus\",ensureAutomaticSafetySnapshot)")||!globalBindings.includes("visibilitychange")||!globalBindings.includes("setInterval(ensureAutomaticSafetySnapshot,60*60*1000)")||!applicationJS.includes("ensureAutomaticSafetySnapshot();"))throw new Error("النسخ المحلي المجدول يجب أن يُراجع عند بدء التطبيق والعودة إليه وأثناء بقائه مفتوحاً");
for(const [action,handler] of [["materials","openSchoolMaterialsManagementSettings()"],["students",'navigate("studentRecordsManagement")'],["account","openSyncSettings()"],["security","openAppLockSettings()"],["backup",'navigate("dataSafety")'],["printing",'navigate("reports")'],["activity","openActivitySettings()"],["appearance","openThemeSettings()"],["about","openAboutSettings()"]])if(!settingsSource.includes('action:"'+action+'"')||!settingsSource.includes('action==="'+action+'")'+handler))throw new Error("قسم الإعدادات لا يملك مساراً موثقاً: "+action);

// Typed Android document-save bridge: preserve JSON backup behavior and support binary report artifacts.
for (const token of [
  "DOCUMENT_CREATE_REQUEST = 906",
  "public void saveDocumentFile(String filename, String mimeType, String base64Content)",
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "image/png",
  "image/jpeg",
  "Base64.decode(base64Content, Base64.DEFAULT)",
  "30 * 1024 * 1024",
  "Intent.ACTION_CREATE_DOCUMENT",
  "intent.setType(mimeType)",
  "output.write(pendingDocumentBytes)",
  "reportDocumentSave(saved)",
  "window.__documentSaveResult&&window.__documentSaveResult("
]) {
  if (!androidMainActivity.includes(token)) throw new Error("جسر حفظ ملفات التقارير لا يدعم أو لا يتحقق من: " + token);
}
if (!androidMainActivity.includes('intent.setType("application/json")') || !androidMainActivity.includes("pendingFileContent.getBytes(StandardCharsets.UTF_8)") || !androidMainActivity.includes("reportBackupSave(saved)")) {
  throw new Error("يجب الحفاظ على مسار النسخ الاحتياطي JSON دون تغيير عند إضافة حفظ الملفات الثنائية");
}

// Shared report-export utility must ship in web, offline PWA and Android asset bundles.
if (!indexHTML.includes('src="report-export.js"') || !serviceWorkerJS.includes('"./report-export.js"') || !assetSyncScript.includes('cp "$project_dir/report-export.js" "$asset_dir/report-export.js"')) {
  throw new Error("وحدة تصدير التقارير غير مربوطة في الويب أو التخزين دون اتصال أو أصول Android");
}
for (const token of ["saveBlob", "blob.arrayBuffer()", "saveDocumentFile(safeName, mimeType", "URL.createObjectURL(blob)", "application/pdf", "image/png", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"]) {
  if (!reportExportJS.includes(token)) throw new Error("وحدة حفظ التقارير تفتقد دعماً أساسياً: " + token);
}

// XLSX generator is bundled for offline use and produces a standards-based OOXML workbook.
if (!indexHTML.includes('src="report-formats.js"') || !serviceWorkerJS.includes('"./report-formats.js"') || !assetSyncScript.includes('cp "$project_dir/report-formats.js" "$asset_dir/report-formats.js"')) {
  throw new Error("مولّد Excel غير مربوط في الويب أو التخزين دون اتصال أو أصول Android");
}
for (const token of ["function buildXlsx(", "function zipStored(", "[Content_Types].xml", "xl/workbook.xml", "xl/worksheets/sheet", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "inlineStr", "xml:space=\"preserve\""]) {
  if (!reportFormatsJS.includes(token)) throw new Error("مولّد Excel لا ينشئ بنية OOXML المطلوبة: " + token);
}

for (const token of ["function buildDocx(", "word/document.xml", "word/styles.xml", "w:bidi", "w:rtl", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"]) {
  if (!reportFormatsJS.includes(token)) throw new Error("مولّد Word لا ينشئ مستند OOXML عربياً باتجاه RTL: " + token);
}

// The report preview exposes real XLSX/DOCX actions and routes them through the shared save bridge.
for (const token of ['id="export-xlsx"', 'id="export-docx"', "exportUnifiedReport('xlsx',type,content,title)", "exportUnifiedReport('docx',type,content,title)", "buildXlsx(sheets,{palette})", "buildDocx({"]) {
  if (!applicationJS.includes(token)) throw new Error("مركز معاينة التقرير لا يربط تصدير Excel وWord: " + token);
}
for (const token of ["function renderReportImage(", "canvas.toBlob", "image/jpeg"]) {
  if (!reportFormatsJS.includes(token)) throw new Error("مولّد الصور لا ينشئ صورة تقرير فعلية: " + token);
}
for (const token of ['id="export-png"', 'id="export-jpeg"', "exportUnifiedReport('png',type,content,title)", "exportUnifiedReport('jpeg',type,content,title)", "renderReportImage({"]) {
  if (!applicationJS.includes(token)) throw new Error("مركز التقارير لا يربط تصدير صور PNG/JPEG: " + token);
}
for (const token of ["const nativePreview=!!window.Android?.printPage", "unified-native-print-preview", "window.Android.printPage()", "body>*:not(#unified-native-print-preview)", "bindPreviewActions(overlay)"]) {
  if (!applicationJS.includes(token)) throw new Error("مسار معاينة/طباعة Android لا يستخدم WebView الأصلي: " + token);
}


// Adaptive teacher space: home must surface useful context when no period is active.
for(const token of ["function getNextHomeLesson(","function buildHomeTeacherSpace(","مساحة المعلم","home-space-primary-action","home-space-more","data-home-space-route","الحصة القادمة","فكرة تربوية اليوم","أحداث اليوم"])if(!applicationJS.includes(token))throw new Error("مساحة المعلم أو ربطها بالبيانات غير مكتمل: "+token);
if(!applicationJS.includes('state.calendar||[]).filter(item=>item.date>=todayISO()')||!applicationJS.includes('state.plans||[]).filter(item=>item.date===todayISO()||item.date>todayISO())')||!applicationJS.includes('incompleteClasses>0'))throw new Error("اقتراحات مساحة المعلم يجب أن تستند إلى المواعيد والخطط والتفقد الفعلي");
for(const token of [".teacher-space-feature",".teacher-space-mini-grid",".teacher-space-more","@media(max-width:390px)"])if(!stylesheetCSS.includes(token))throw new Error("التنسيق المتجاوب لمساحة المعلم غير مكتمل: "+token);

// Daily inspection UI contract: assessment controls stay expanded, counters follow the card,
// and the next pupil is shown in a compact hint with an optional future photo slot.
const dailyUiStart=applicationJS.indexOf("function renderDailyCheckin()");
const dailyUiEnd=applicationJS.indexOf("\nfunction saveDailyInspection(",dailyUiStart);
if(dailyUiStart<0||dailyUiEnd<0)throw new Error("تعذر تحديد شاشة التفقد اليومي للاختبار");
const dailyUi=applicationJS.slice(dailyUiStart,dailyUiEnd);
for(const token of ['class="inspection-details is-open"','class="next-student-hint"','student.photoDataUrl||student.photoUrl','${liveStatsMarkup}','skill:selectedSkill'])if(!dailyUi.includes(token))throw new Error("واجهة التفقد اليومي لا تحقق المتطلب: "+token);
for(const token of ['inspectionPeriodInfo','inspectionPeriodMarkup()','id="inspection-period-timing"','id="inspection-period-remaining"','setInterval(updateInspectionPeriodClock,1000)','clearInterval(window.__dailyCheckinClockTimer)','info.period.start','info.period.end','الوقت المتبقي:','تبدأ بعد:'])if(!dailyUi.includes(token))throw new Error("توقيت الحصة المباشر غير مكتمل في شاشة التفقد: "+token);
if(dailyUi.includes("<details class=\"inspection-details\"")||dailyUi.includes("<summary>⭐ التقييم اليومي"))throw new Error("أقسام التقييم ما زالت قابلة للطي");
const dailyStatsAt=dailyUi.indexOf("${liveStatsMarkup}");
const dailyCardEnd=dailyUi.indexOf("</section>;",dailyUi.indexOf('<section class="daily-inspection card">'));
if(dailyStatsAt<dailyCardEnd)throw new Error("إحصائيات التفقد يجب أن تظهر أسفل بطاقة التقييم");
if(!stylesheetCSS.includes(".daily-inspection .next-student-hint")||!stylesheetCSS.includes(".daily-inspection .student-focus .student-avatar img"))throw new Error("تنسيق اسم التلميذ التالي أو مساحة الصورة المستقبلية غير موجود");
if(!stylesheetCSS.includes(".daily-inspection .next-student-hint{")||!stylesheetCSS.includes("font-size:.72rem")||!stylesheetCSS.includes(".daily-inspection .inspection-period-timing")||!stylesheetCSS.includes(".inspection-period-times"))throw new Error("يجب أن يكون اسم التلميذ التالي صغيراً وأن تظهر لوحة توقيت الحصة بوضوح");

 
// Pupil record linkage and guardian sharing: daily inspection must remain attributable
// to one pupil, one class, date and subject, and each share action must carry that pupil's report.
for (const token of [
  "function studentInspectionRecords(studentId,classId,month,subject)",
  "session.records?.[studentId]",
  "session.subject||defaultSubjectForClass(sessionClass)",
  "function buildStudentProgressMessage(student,subject=defaultSubjectForClass(student?.classId)",
  "summaryForStudent(student.id,subject,month)",
  "studentInspectionRecords(student.id,student.classId,month,subject)",
  "function renderStudentInspectionTable(records)",
  "إرسال التقرير WhatsApp",
  "إرسال التقرير Telegram",
  "buildStudentProgressMessage(student,subject,month)",
  "currentSession.subject=subject",
  "subject:defaultSubjectForClass(classId)"
]) {
  if (!applicationJS.includes(token)) throw new Error("ربط التفقد أو إرسال تقرير التلميذ غير مكتمل: " + token);
}
if (!applicationJS.includes('key.split("|")[1]===student.classId')) throw new Error("تقرير التلميذ يجب أن يطابق الصف بمعرّف دقيق لا بجزء من النص");
if (!applicationJS.includes('Number(g.maxScore)===9?Number(g.score)*10/9:g.score')) throw new Error("تفاصيل التقييم اليومي يجب أن تميّز مقياس 9 عن مقياس 10");

const pupilReportStart=applicationJS.indexOf("function openPupilReport(");
const pupilReportEnd=applicationJS.indexOf("\nfunction ",pupilReportStart+12);
if(pupilReportStart<0||pupilReportEnd<0)throw new Error("تعذر تحديد مولد تقرير التلميذ");
const pupilReportSource=applicationJS.slice(pupilReportStart,pupilReportEnd);
for(const token of ["renderStudentInspectionTable(inspectionRecords)","inspectionRecords.map(item=>","<th>الدرجة /9</th>","<th>الدفتر</th>","<th>النشاط</th>"])if(!pupilReportSource.includes(token))throw new Error("تقرير التلميذ المطبوع يجب أن يضم تفاصيل التفقد اليومي لجميع الصفوف");
if(!pupilReportSource.includes("primaryGradeRegister(student,subject,month,page)"))throw new Error("تقرير الصف الأول يجب أن يحتفظ بنموذج السجل الأساسي");

if(!applicationJS.includes("displayScore=Number(rec.maxScore)===9?Number(rec.score)*10/9:rec.score"))throw new Error("سجل الدرجات يجب أن يعرض تقييم التفقد /9 بصورة مكافئة من 10 دون تغيير القيمة المخزنة");
for(const token of ["matches=[];state.grades.forEach((grade,index)=>{if(grade.key===key)matches.push(index);})","for(let index=matches.length-1;index>=0;index--)state.grades.splice(matches[index],1)","if(matches[index]!==ix)state.grades.splice(matches[index],1)","else delete item[part.key]"])if(!applicationJS.includes(token))throw new Error("حفظ الدرجة يجب أن يزيل السجلات المكررة ويمسح المكونات الفارغة: "+token);
for(const token of ["linkedDaily=assessment===\"يومي\"&&previous?.source===\"التفقد اليومي\"&&Number(previous.maxScore)===9","dailyRecord.score=storedScore","dailyRecord.dailyTotal=storedScore","dailyRecord.dailyBaseScore=item.baseScore","dailyRecord.score=null","(session?.subject||defaultSubjectForClass(classId))===subject"])if(!applicationJS.includes(token))throw new Error("تعديل الدرجة يجب أن يزامن جلسة التفقد دون المساس بالواجب والسلوك: "+token);
const dailyEditNormalization=vm.runInContext("normalizeDailyInspectionGradeEdit(8,{homeworkScore:2,availableDailyScore:7})",context);
if(dailyEditNormalization.score!==7.2||dailyEditNormalization.baseScore!==5.2||dailyEditNormalization.maxScore!==9||dailyEditNormalization.source!=="التفقد اليومي")throw new Error("تحويل الدرجة المعدلة من /10 إلى /9 يجب أن يحافظ على نقاط الواجب ومصدر التفقد");
const zeroDailyEdit=vm.runInContext("normalizeDailyInspectionGradeEdit(0,{homeworkScore:2,availableDailyScore:7})",context);
if(zeroDailyEdit.score!==0||zeroDailyEdit.baseScore!==0)throw new Error("يجب الحفاظ على الدرجة صفر عند تعديل التفقد");
