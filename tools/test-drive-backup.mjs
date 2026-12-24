import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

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
  'appProperties: { moalemBackup: "v1" }',
  'RETENTION_COUNT = 10',
  'backup_integrity_check_failed',
  'eq("user_id", userId)',
  'https://oauth2.googleapis.com/revoke',
]) assert.ok(edge.includes(token), "Edge Function missing security or backup behavior: " + token);
assert.ok(!edge.includes('"https://www.googleapis.com/auth/drive"'), "Broad Google Drive scope must never be requested");
assert.match(edge, /Authorization: "Bearer " \+ accessToken/);

// Native authorization is separate from ID-token sign-in and requests only offline drive.file access.
for (const token of [
  'requestOfflineAccess(GOOGLE_WEB_CLIENT_ID)',
  'setRequestedScopes(Collections.singletonList(new Scope(GOOGLE_DRIVE_SCOPE)))',
  'AuthorizationRequest.Prompt.CONSENT',
  'getServerAuthCode()',
  'DRIVE_AUTH_REQUEST',
  'public void authorizeGoogleDrive()',
  'window.MoalemCloud.handleDriveAuthorizationCode(',
]) assert.ok(native.includes(token), "Android Drive authorization bridge missing: " + token);
assert.ok(gradle.includes("play-services-auth:21.3.0"));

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
  'window.Android?.saveSecret(driveBackupPasswordSecretName(),password)',
  'readSecret?.(secretName)',
  'window.MoalemCloud.uploadDriveBackup(envelope)',
  'window.MoalemCloud.downloadDriveBackup(backupId)',
  'backupKey(password,salt)',
  'extractBackupState(payload)',
  'commitImportedBackup(imported',
  '24*60*60*1000',
  'driveBackupLastAttemptAt',
]) assert.ok(app.includes(token), "App backup/restore behavior missing: " + token);

console.log("Google Drive backup security and integration contract checks passed.");
