import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const app = await readFile(new URL("../app.js", import.meta.url), "utf8");
const java = await readFile(new URL("../android/app/src/main/java/com/alkadisiya/moalem/MainActivity.java", import.meta.url), "utf8");
const manifest = await readFile(new URL("../android/app/src/main/AndroidManifest.xml", import.meta.url), "utf8");
const methods = ["isAppLockEnabled","hasAppLockPin","setAppLockEnabled","saveAppLockPin","verifyAppLockPin","getAppLockPinLockoutSeconds"];
for (const method of methods) {
  assert.ok(app.includes('"'+method+'"'), "JS bridge guard requires "+method);
  assert.match(java, new RegExp('public (?:boolean|int) '+method+'\\('), "Android bridge exposes "+method);
}
assert.match(java, /saved\.matches\("\[0-9\]\{6\}"\)/, "PIN presence validates decrypted six-digit content");
assert.match(java, /long authorizationUntil = System\.currentTimeMillis\(\) \+ 120_000L;[\s\S]*biometricPinRecoveryUntilMs = authorizationUntil/, "recovery authorization expires after two minutes");
assert.match(java, /!isChangingConfigurations\(\) && !biometricPromptActive/, "biometric UI pause must not queue a duplicate authentication prompt");
assert.match(java, /if \(isAppLockEnabled\(\)\) \{[\s\S]*if \(!hasAppLockPin\(\) && now > biometricPinRecoveryUntilMs\)/, "damaged PIN reset requires recent biometric verification");
assert.match(java, /currentlyEnabled && !enabled && System\.currentTimeMillis\(\) > pinManagementAuthorizedUntilMs/, "native lock disable requires recent identity verification");
assert.match(java, /hasAppLockPin\(\) && now > pinManagementAuthorizedUntilMs/, "native PIN change requires recent identity verification");
assert.match(java, /MessageDigest\.isEqual/, "PIN comparison remains constant-time");
assert.match(java, /app_lock_pin_lockout_until/, "PIN lockout persists in private preferences");
assert.match(java, /long\[\] lockoutDurations = \{30_000L, 60_000L, 300_000L, 900_000L\}/, "repeated PIN failures use escalating lockout durations");
assert.match(java, /app_lock_pin_lockout_level/, "lockout escalation level persists across app restarts");
assert.match(java, /AES\/GCM\/NoPadding/, "PIN secrets remain encrypted with AES-GCM");
assert.match(manifest, /android:allowBackup="false"/, "Android automatic backup remains disabled");
assert.match(app, /\.every\(method => typeof bridge\[method\] === "function"\)/, "JS verifies all required bridge methods");
console.log("App-lock security contract tests passed.");
