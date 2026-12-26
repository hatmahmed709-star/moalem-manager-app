import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { webcrypto } from "node:crypto";
import vm from "node:vm";

const read = path => readFile(new URL("../" + path, import.meta.url), "utf8");
const [migration, edge, native, gradle, cloud, app] = await Promise.all([
  read("supabase/migrations/20261225010000_moalem_google_drive_backup.sql"),
  read("supabase/functions/moalem-drive-backup/index.ts"),
  read("android/app/src/main/java/com/alkadisiya/moalem/MainActivity.java"),
  read("android/app/build.gradle"),
  read("cloud-auth-sync.js"),
  read("app.js"),
]);

// Database isolation: browser roles cannot read refresh-token ciphertext or backup metadata.
for (const table of ["moalem_drive_connections", "moalem_drive_backups"]) {
  assert.match(migration, new RegExp("create table if not exists public\\." + table));
  assert.match(migration, new RegExp("alter table public\\." + table + " enable row level security"));
  assert.match(migration, new RegExp("revoke all on table public\\." + table + " from anon, authenticated"));
  assert.match(migration, new RegExp("grant all on table public\\." + table + " to service_role"));
}
assert.match(migration, /references auth\.users\(id\) on delete cascade/);
assert.match(migration, /encrypted_sha256 text not null check/);

// Edge Function: user JWT is verified, refresh tokens are encrypted, and Drive scope is narrow.
for (const token of [
  'auth.getUser(match[1])',
  'GOOGLE_CLIENT_SECRET',
  'GOOGLE_TOKEN_ENCRYPTION_KEY',
  'name: "AES-GCM"',
  'refresh_token_ciphertext',
  'https://www.googleapis.com/auth/drive.file',
  'appProperties: { moalemBackup: "v1", backupType }',
  'daily: 7, weekly: 4, monthly: 12',
  'STATUS_BACKUP_LIMIT = 100',
  'drive_backup_verification_failed',
  'retainedDriveBackupIds',
  'backup_integrity_check_failed',
  'eq("user_id", userId)',
  'https://oauth2.googleapis.com/revoke',
  'redirect_uri: ""',
]) assert.ok(edge.includes(token), "Edge Function missing security or backup behavior: " + token);
assert.ok(!edge.includes('"https://www.googleapis.com/auth/drive"'), "Broad Google Drive scope must never be requested");

assert.match(edge, /Authorization: "Bearer " \+ accessToken/);

// Reauthorization must preserve the previously stored refresh token when Google
// omits a new one, and must reject a first-time connection without a refresh token.
const connectStart = edge.indexOf('if (action === "connect")');
const statusStart = edge.indexOf('if (action === "status")', connectStart);
const connectBlock = edge.slice(connectStart, statusStart);
assert.ok(connectBlock.includes('token.refresh_token || (existing ? await decryptRefreshToken(existing) : "")'),
  "Reconnect must retain the existing refresh token when Google does not issue another");
assert.ok(connectBlock.includes('if (!refreshToken) throw new Error("google_refresh_token_missing_reconnect")'),
  "First-time connection must fail closed when Google returns no refresh token");
assert.ok(connectBlock.indexOf('if (!scopes.includes(DRIVE_SCOPE))') < connectBlock.indexOf('.upsert({'),
  "The server must validate the granted Drive scope before saving credentials");
assert.ok(edge.includes('if (!match) return json(401, { error: "unauthorized" })'),
  "Requests without a bearer token must be rejected before action execution");

// Native authorization is separate from ID-token sign-in and requests only offline drive.file access.
for (const token of [
  'requestOfflineAccess(GOOGLE_WEB_CLIENT_ID, true)',
  'setRequestedScopes(Collections.singletonList(new Scope(GOOGLE_DRIVE_SCOPE)))',
  'getServerAuthCode()',
  'DRIVE_AUTH_REQUEST',
  'public void authorizeGoogleDrive()',
  'window.MoalemCloud.handleDriveAuthorizationCode(',
]) assert.ok(native.includes(token), "Android Drive authorization bridge missing: " + token);

assert.ok(gradle.includes("play-services-auth:21.3.0"));

// Authorization must complete through the Activity result path, handle cancellation,
// and safely quote the one-time server auth code before crossing into the WebView.
for (const token of [
  'if (requestCode == DRIVE_AUTH_REQUEST)',
  'if (resultCode != RESULT_OK || data == null)',
  'getAuthorizationResultFromIntent(data)',
  'JSONObject.quote(code)',
  'reportGoogleDriveAuthorizationError("أُلغي تفويض Google Drive.")',
]) assert.ok(native.includes(token), "Android Drive authorization result handling missing: " + token);


// Client actions use the signed-in Supabase session; no provider refresh token reaches WebView storage.
for (const token of [
  'functions.invoke("moalem-drive-backup"',
  'handleDriveAuthorizationCode',
  'getDriveBackupStatus',
  'uploadDriveBackup',
  'downloadDriveBackup',
  'disconnectDriveBackup',
]) assert.ok(cloud.includes(token), "Cloud client action missing: " + token);

// The backup itself reuses the established AES-256-GCM/PBKDF2 envelope and device Keystore.
for (const token of [
  'async function createEncryptedBackupEnvelope(source,password)',
  'iterations:210000',
  'AES-256-GCM',
  'driveBackupPasswordSecretName()',
  'window.Android.saveSecret(secretName,password)',
  'saveSecret(driveBackupPasswordSecretName(),password)',
  'readSecret?.(secretName)',
  'window.MoalemCloud.uploadDriveBackup(envelope,',
  'window.MoalemCloud.downloadDriveBackup(backupId)',
  'backupKey(password,salt)',
  'extractBackupState(payload)',
  'commitImportedBackup(imported',
  '24*60*60*1000',
  'driveBackupLastAttemptAt',
]) assert.ok(app.includes(token), "App backup/restore behavior missing: " + token);

// Never replace a device-stored Drive password until ownership, confirmation,
// safety export, and the durable restore commit have all succeeded.
const driveRestoreStart = app.indexOf("async function restoreDriveBackup(backupId)");
const ownerCheck = app.indexOf("const currentOwnerId=activeAccountId?String(activeAccountId):null;", driveRestoreStart);
const restoreConfirmation = app.indexOf('if(!confirm("تم التحقق من سلامة النسخة وفك تشفيرها.', driveRestoreStart);
const safetyExport = app.indexOf("if(!await exportBackup(state))", driveRestoreStart);
const restoreCommit = app.indexOf("if(!commitImportedBackup(imported", driveRestoreStart);
const passwordPersistence = app.indexOf("if(window.Android?.saveSecret)window.Android.saveSecret(driveBackupPasswordSecretName(),password);", driveRestoreStart);
assert.ok(driveRestoreStart >= 0 && ownerCheck > driveRestoreStart, "Drive restore must validate backup ownership");
assert.ok(restoreConfirmation > ownerCheck, "Drive restore must ask for explicit confirmation after ownership validation");
assert.ok(safetyExport > restoreConfirmation, "Drive restore must create a safety export before commit");
assert.ok(restoreCommit > safetyExport, "Drive restore must commit only after the safety export succeeds");
assert.ok(passwordPersistence > restoreCommit, "The saved Drive password must not change before the durable restore commit");

// UI copy must match the server retention policy and avoid claiming background scheduling or connection without verification.
const drivePanelStart = app.indexOf('<section class="card safety-panel"><h2>النسخ الاحتياطي التلقائي إلى Google Drive</h2>');
const drivePanelEnd = app.indexOf("</section>", drivePanelStart);
assert.ok(drivePanelStart >= 0 && drivePanelEnd > drivePanelStart, "Google Drive backup panel must exist");
const drivePanel = app.slice(drivePanelStart, drivePanelEnd);
assert.ok(drivePanel.includes("آخر 7 نسخ يومية و4 أسبوعية و12 شهرية"), "Drive UI retention must match the server policy");
assert.ok(drivePanel.includes("النسخ التأسيسية واليدوية والقديمة"), "Drive UI must explain backups outside periodic retention slots");
assert.ok(!drivePanel.includes("آخر 10 نسخ"), "Drive UI must not advertise an incorrect fixed backup count");
assert.ok(!drivePanel.includes("مرة كل 24 ساعة"), "Drive UI must not imply an independent exact 24-hour background schedule");
assert.ok(!app.includes("النسخ التلقائي إلى Google Drive غير مفعّل"), "Local backup panel must not contradict the Drive integration panel");
assert.ok(!app.includes("لم يُفعّل بعد"), "Sync settings must not state Drive is globally disabled without checking connection status");

// Exercise the Drive backup cadence and retention policy without contacting Google.
const schedulerStart = app.indexOf("function getDueDriveBackupType(");
const schedulerEnd = app.indexOf("\n}", schedulerStart) + 2;
const schedulerSource = schedulerStart >= 0 && schedulerEnd > 1 ? app.slice(schedulerStart, schedulerEnd) : "";
assert.ok(schedulerSource, "Drive backup scheduler must be testable as a pure function");
const schedulerRuntime = {};
vm.runInNewContext(schedulerSource, schedulerRuntime);
const now = Date.parse("2026-12-25T10:00:00Z");
assert.equal(schedulerRuntime.getDueDriveBackupType([], now), "initial");
assert.equal(schedulerRuntime.getDueDriveBackupType([{file_name:"Moalem-Backup-initial-x",created_at:"2026-12-24T09:00:00Z"}], now), "daily");
assert.equal(schedulerRuntime.getDueDriveBackupType([{file_name:"Moalem-Backup-initial-x",created_at:"2026-12-17T09:00:00Z"}], now), "weekly");
assert.equal(schedulerRuntime.getDueDriveBackupType([{file_name:"Moalem-Backup-initial-x",created_at:"2026-11-24T09:00:00Z"}], now), "monthly");
const oldInitial=[{file_name:"Moalem-Backup-initial-x",created_at:"2026-11-24T09:00:00Z"}];
const afterMonthly=[...oldInitial,{file_name:"Moalem-Backup-monthly-x",created_at:"2026-12-25T10:00:00Z"}];
assert.equal(schedulerRuntime.getDueDriveBackupType(afterMonthly, now), "weekly", "Missing weekly cadence must remain due after monthly snapshot");
const afterWeekly=[...afterMonthly,{file_name:"Moalem-Backup-weekly-x",created_at:"2026-12-25T10:00:00Z"}];
assert.equal(schedulerRuntime.getDueDriveBackupType(afterWeekly, now), "daily", "Missing daily cadence must remain due after weekly snapshot");
assert.equal(schedulerRuntime.getDueDriveBackupType([{file_name:"Moalem-Backup-daily-x",created_at:"2026-12-25T09:30:00Z"},{file_name:"Moalem-Backup-weekly-x",created_at:"2026-12-24T10:00:00Z"},{file_name:"Moalem-Backup-monthly-x",created_at:"2026-12-01T10:00:00Z"}], now), "");

const retentionStart = edge.indexOf("function retainedDriveBackupIds(");
const retentionEnd = edge.indexOf("\n}", retentionStart) + 2;
const retentionSource = retentionStart >= 0 && retentionEnd > 1 ? edge.slice(retentionStart, retentionEnd) : "";
assert.ok(retentionSource, "Drive retention selector must be testable");
const retentionRuntime = { RETENTION_POLICY: { daily: 7, weekly: 4, monthly: 12 } };
vm.runInNewContext(retentionSource.replace("rows: Array<{ id: string; file_name: string; created_at: string }>", "rows").replace(": Set<string>", "").replace("new Set<string>()", "new Set()"), retentionRuntime);
const retentionRows = [];
for (let i=0;i<9;i++) retentionRows.push({id:"d"+i,file_name:"Moalem-Backup-daily-"+i,created_at:new Date(now-i*86400000).toISOString()});
for (let i=0;i<6;i++) retentionRows.push({id:"w"+i,file_name:"Moalem-Backup-weekly-"+i,created_at:new Date(now-i*7*86400000).toISOString()});
for (let i=0;i<14;i++) retentionRows.push({id:"m"+i,file_name:"Moalem-Backup-monthly-"+i,created_at:new Date(now-i*30*86400000).toISOString()});
retentionRows.push({id:"manual",file_name:"Moalem-Backup-manual-x",created_at:new Date(now).toISOString()});
retentionRows.push({id:"initial",file_name:"Moalem-Backup-initial-x",created_at:new Date(now).toISOString()});
const retained = retentionRuntime.retainedDriveBackupIds(retentionRows);
assert.equal([...retained].filter(id=>id.startsWith("d")).length,7);
assert.equal([...retained].filter(id=>id.startsWith("w")).length,4);
assert.equal([...retained].filter(id=>/^m\d+$/.test(id)).length,12);
assert.ok(retained.has("manual") && retained.has("initial"));

// Exercise the exact app encryption helper and verify the generated envelope decrypts correctly.
const backupKeySource = app.match(/async function backupKey\(password,salt\) \{[\s\S]*?\n\}/)?.[0];
const envelopeSource = app.match(/async function createEncryptedBackupEnvelope\(source,password\) \{[\s\S]*?\n\}/)?.[0];
assert.ok(backupKeySource && envelopeSource, "Backup encryption helpers must be extractable for a runtime test");
const runtime = {
  crypto: webcrypto,
  TextEncoder,
  Uint8Array,
  bytesToBase64: bytes => Buffer.from(bytes).toString("base64"),
  createEncryptedBackupPayload: source => ({ ...source, ownerId: "drive-test-user" }),
};
vm.runInNewContext(backupKeySource + "\n" + envelopeSource, runtime);
const samplePayload = { schemaVersion: 1, students: [{ id: "student-1", name: "اختبار" }] };
const envelope = JSON.parse(await runtime.createEncryptedBackupEnvelope(samplePayload, "correct-horse-battery"));
assert.equal(envelope.format, "moalem-encrypted-v1");
assert.equal(envelope.algorithm, "AES-256-GCM");
assert.equal(envelope.kdf, "PBKDF2-SHA256");
assert.equal(envelope.iterations, 210000);
const salt = Buffer.from(envelope.salt, "base64");
const iv = Buffer.from(envelope.iv, "base64");
const cipher = Buffer.from(envelope.data, "base64");
const material = await webcrypto.subtle.importKey("raw", new TextEncoder().encode("correct-horse-battery"), "PBKDF2", false, ["deriveKey"]);
const key = await webcrypto.subtle.deriveKey({ name: "PBKDF2", salt, iterations: 210000, hash: "SHA-256" }, material, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
const plaintext = await webcrypto.subtle.decrypt({ name: "AES-GCM", iv }, key, cipher);

assert.deepEqual(JSON.parse(new TextDecoder().decode(plaintext)), { ...samplePayload, ownerId: "drive-test-user" });

// Wrong passwords and ciphertext tampering must fail closed under AES-GCM authentication.
const wrongMaterial = await webcrypto.subtle.importKey("raw", new TextEncoder().encode("incorrect-password"), "PBKDF2", false, ["deriveKey"]);
const wrongKey = await webcrypto.subtle.deriveKey({ name: "PBKDF2", salt, iterations: 210000, hash: "SHA-256" }, wrongMaterial, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
await assert.rejects(() => webcrypto.subtle.decrypt({ name: "AES-GCM", iv }, wrongKey, cipher));

const tamperedCipher = Uint8Array.from(cipher);
tamperedCipher[tamperedCipher.length - 1] ^= 1;
await assert.rejects(() => webcrypto.subtle.decrypt({ name: "AES-GCM", iv }, key, tamperedCipher));


console.log("Google Drive backup security and integration contract checks passed.");
