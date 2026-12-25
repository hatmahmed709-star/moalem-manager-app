import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.file";
const MAX_ENVELOPE_BYTES = 4 * 1024 * 1024;
const RETENTION_POLICY = { daily: 7, weekly: 4, monthly: 12 } as const;
const STATUS_BACKUP_LIMIT = 100;

function retainedDriveBackupIds(rows: Array<{ id: string; file_name: string; created_at: string }>): Set<string> {
  const retained = new Set<string>();
  for (const [type, limit] of Object.entries(RETENTION_POLICY)) {
    const matching = rows.filter((row) => row.file_name.startsWith("Moalem-Backup-" + type + "-"))
      .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
    for (const row of matching.slice(0, limit)) retained.add(row.id);
  }
  // Keep initial, manual, and legacy backups; they are not periodic retention slots.
  for (const row of rows) {
    if (!/^Moalem-Backup-(daily|weekly|monthly)-/.test(row.file_name)) retained.add(row.id);
  }
  return retained;
}
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json; charset=utf-8",
};

function json(status: number, value: Record<string, unknown>) {
  return new Response(JSON.stringify(value), { status, headers: corsHeaders });
}

function readSecret(name: string): string {
  const value = Deno.env.get(name);
  if (!value) throw new Error("server_configuration_missing");
  return value;
}

function decodeBase64(value: string): Uint8Array {
  const normalized = value.trim();
  if (!normalized || !/^[A-Za-z0-9+/]+={0,2}$/.test(normalized)) {
    throw new Error("invalid_encryption_key");
  }
  const binary = atob(normalized);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

async function tokenEncryptionKey(): Promise<CryptoKey> {
  const raw = decodeBase64(readSecret("GOOGLE_TOKEN_ENCRYPTION_KEY"));
  if (raw.length !== 32) throw new Error("invalid_encryption_key");
  const rawBuffer = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength) as ArrayBuffer;
  return crypto.subtle.importKey("raw", rawBuffer, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
}

async function encryptRefreshToken(token: string) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = new Uint8Array(await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    await tokenEncryptionKey(),
    new TextEncoder().encode(token),
  ));
  return {
    refresh_token_ciphertext: btoa(String.fromCharCode(...ciphertext)),
    refresh_token_iv: btoa(String.fromCharCode(...iv)),
    token_key_version: 1,
  };
}

async function decryptRefreshToken(row: { refresh_token_ciphertext: string; refresh_token_iv: string; token_key_version: number }) {
  if (Number(row.token_key_version) !== 1) throw new Error("token_key_version_unsupported");
  const ciphertext = Uint8Array.from(atob(row.refresh_token_ciphertext), (c) => c.charCodeAt(0));
  const iv = Uint8Array.from(atob(row.refresh_token_iv), (c) => c.charCodeAt(0));
  if (iv.length !== 12 || ciphertext.length < 16) throw new Error("stored_token_invalid");
  const ivBuffer = iv.buffer.slice(iv.byteOffset, iv.byteOffset + iv.byteLength) as ArrayBuffer;
  const cipherBuffer = ciphertext.buffer.slice(ciphertext.byteOffset, ciphertext.byteOffset + ciphertext.byteLength) as ArrayBuffer;
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: ivBuffer }, await tokenEncryptionKey(), cipherBuffer);
  return new TextDecoder("utf-8", { fatal: true }).decode(plain);
}

async function sha256Hex(value: string): Promise<string> {
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)));
  return Array.from(digest, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function concatBytes(parts: Uint8Array[]): Uint8Array {
  const total = parts.reduce((sum, part) => sum + part.length, 0);
  const output = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) { output.set(part, offset); offset += part.length; }
  return output;
}

async function googleTokenRequest(params: URLSearchParams) {
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: params,
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const code = String(body.error || "google_token_exchange_failed");
    throw new Error(code === "invalid_grant" ? "google_authorization_expired" : "google_token_exchange_failed");
  }
  return body as { access_token?: string; refresh_token?: string; scope?: string; expires_in?: number };
}

async function getDriveAccessToken(admin: any, userId: string) {
  const { data, error } = await admin.from("moalem_drive_connections")
    .select("refresh_token_ciphertext,refresh_token_iv,token_key_version")
    .eq("user_id", userId).maybeSingle();
  if (error) throw new Error("drive_connection_lookup_failed");
  if (!data) throw new Error("drive_not_connected");
  const refreshToken = await decryptRefreshToken(data);
  const token = await googleTokenRequest(new URLSearchParams({
    client_id: readSecret("GOOGLE_CLIENT_ID"),
    client_secret: readSecret("GOOGLE_CLIENT_SECRET"),
    refresh_token: refreshToken,
    grant_type: "refresh_token",
  }));
  if (!token.access_token) throw new Error("google_access_token_missing");
  return token.access_token;
}

async function driveRequest(url: string, accessToken: string, init: RequestInit = {}) {
  const response = await fetch(url, {
    ...init,
    headers: { ...(init.headers || {}), Authorization: "Bearer " + accessToken },
  });
  if (!response.ok) {
    if (response.status === 404) throw new Error("drive_file_not_found");
    if (response.status === 401 || response.status === 403) throw new Error("google_drive_access_denied");
    throw new Error("google_drive_request_failed");
  }
  return response;
}

async function handleAction(action: string, body: Record<string, unknown>, userId: string, admin: any) {
  if (action === "connect") {
    const code = String(body.authorizationCode || "");
    if (!code || code.length > 8192) throw new Error("authorization_code_invalid");
    const params = new URLSearchParams({
      code,
      client_id: readSecret("GOOGLE_CLIENT_ID"),
      client_secret: readSecret("GOOGLE_CLIENT_SECRET"),
      grant_type: "authorization_code",
      redirect_uri: "",
    });
    const token = await googleTokenRequest(params);
    const scopes = String(token.scope || "").split(/\s+/).filter(Boolean);
    if (!scopes.includes(DRIVE_SCOPE)) throw new Error("drive_file_scope_not_granted");

    const { data: existing, error: lookupError } = await admin.from("moalem_drive_connections")
      .select("refresh_token_ciphertext,refresh_token_iv,token_key_version")
      .eq("user_id", userId).maybeSingle();
    if (lookupError) throw new Error("drive_connection_lookup_failed");
    const refreshToken = token.refresh_token || (existing ? await decryptRefreshToken(existing) : "");
    if (!refreshToken) throw new Error("google_refresh_token_missing_reconnect");
    const encrypted = await encryptRefreshToken(refreshToken);
    const now = new Date().toISOString();
    const { error } = await admin.from("moalem_drive_connections").upsert({
      user_id: userId,
      ...encrypted,
      granted_scopes: scopes,
      connected_at: existing ? undefined : now,
      updated_at: now,
    }, { onConflict: "user_id" });
    if (error) throw new Error("drive_connection_save_failed");
    return { connected: true, grantedScopes: scopes };
  }

  if (action === "status") {
    const { data, error } = await admin.from("moalem_drive_connections")
      .select("user_id,granted_scopes,connected_at,updated_at")
      .eq("user_id", userId).maybeSingle();
    if (error) throw new Error("drive_status_failed");
    const { data: backups, error: backupError } = await admin.from("moalem_drive_backups")
      .select("id,file_name,size_bytes,created_at")
      .eq("user_id", userId).order("created_at", { ascending: false }).limit(STATUS_BACKUP_LIMIT);
    if (backupError) throw new Error("drive_status_failed");
    return { connected: !!data, connectedAt: data?.connected_at || null, backups: backups || [] };
  }

  if (action === "backup") {
    const envelope = String(body.encryptedEnvelope || "");
    const backupType = String(body.backupType || "manual");
    if (!["initial", "manual", "daily", "weekly", "monthly"].includes(backupType)) throw new Error("backup_type_invalid");
    const byteLength = new TextEncoder().encode(envelope).length;
    if (!envelope || byteLength > MAX_ENVELOPE_BYTES) throw new Error("backup_size_invalid");
    let parsed: Record<string, unknown>;
    try { parsed = JSON.parse(envelope); } catch { throw new Error("backup_envelope_invalid"); }
    if (parsed.format !== "moalem-encrypted-v1" || parsed.algorithm !== "AES-256-GCM"
      || parsed.kdf !== "PBKDF2-SHA256" || parsed.iterations !== 210000
      || typeof parsed.salt !== "string" || typeof parsed.iv !== "string" || typeof parsed.data !== "string") {
      throw new Error("backup_envelope_invalid");
    }
    const accessToken = await getDriveAccessToken(admin, userId);
    const checksum = await sha256Hex(envelope);
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    const fileName = "Moalem-Backup-" + backupType + "-" + stamp + ".encrypted.json";
    const boundary = "moalem_" + crypto.randomUUID().replaceAll("-", "");
    const metadata = JSON.stringify({
      name: fileName,
      mimeType: "application/json",
      appProperties: { moalemBackup: "v1", backupType },
    });
    const encoder = new TextEncoder();
    const multipart = concatBytes([
      encoder.encode("--" + boundary + "\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n" + metadata + "\r\n"),
      encoder.encode("--" + boundary + "\r\nContent-Type: application/json\r\n\r\n"),
      encoder.encode(envelope),
      encoder.encode("\r\n--" + boundary + "--"),
    ]);
    const response = await driveRequest(
      "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,size,createdTime",
      accessToken,
      { method: "POST", headers: { "Content-Type": "multipart/related; boundary=" + boundary }, body: multipart.buffer as ArrayBuffer },
    );
    const file = await response.json();
    if (!file.id) throw new Error("google_drive_file_id_missing");
    // Read the uploaded object back and verify its exact encrypted bytes before indexing or pruning.
    try {
      const verification = await driveRequest(
        "https://www.googleapis.com/drive/v3/files/" + encodeURIComponent(file.id) + "?alt=media",
        accessToken,
      );
      const verifiedEnvelope = await verification.text();
      if (await sha256Hex(verifiedEnvelope) !== checksum) throw new Error("drive_backup_verification_failed");
    } catch (verificationError) {
      await fetch("https://www.googleapis.com/drive/v3/files/" + encodeURIComponent(file.id), {
        method: "DELETE", headers: { Authorization: "Bearer " + accessToken },
      }).catch(() => {});
      throw verificationError;
    }

    const { data: record, error: insertError } = await admin.from("moalem_drive_backups").insert({
      user_id: userId,
      drive_file_id: file.id,
      file_name: file.name || fileName,
      size_bytes: byteLength,
      encrypted_sha256: checksum,
    }).select("id,file_name,size_bytes,created_at").single();
    if (insertError) {
      await fetch("https://www.googleapis.com/drive/v3/files/" + encodeURIComponent(file.id), {
        method: "DELETE", headers: { Authorization: "Bearer " + accessToken },
      }).catch(() => {});
      throw new Error("drive_backup_index_failed");
    }

    const { data: allRows, error: retentionReadError } = await admin.from("moalem_drive_backups")
      .select("id,drive_file_id,file_name,created_at").eq("user_id", userId)
      .order("created_at", { ascending: false });
    if (!retentionReadError && allRows) {
      const retainedIds = retainedDriveBackupIds(allRows);
      for (const old of allRows) {
        if (retainedIds.has(old.id)) continue;
        try {
          const deleted = await fetch("https://www.googleapis.com/drive/v3/files/" + encodeURIComponent(old.drive_file_id), {
            method: "DELETE", headers: { Authorization: "Bearer " + accessToken },
          });
          if (deleted.ok || deleted.status === 404) {
            await admin.from("moalem_drive_backups").delete().eq("id", old.id).eq("user_id", userId);
          }
        } catch {
          // A retention cleanup outage must not turn a verified backup upload into a reported failure.
        }
      }
    }
    return { backup: record };
  }

  if (action === "restore") {
    const backupId = String(body.backupId || "");
    if (!/^[0-9a-f-]{36}$/i.test(backupId)) throw new Error("backup_id_invalid");
    const { data: record, error } = await admin.from("moalem_drive_backups")
      .select("drive_file_id,encrypted_sha256,file_name")
      .eq("id", backupId).eq("user_id", userId).maybeSingle();
    if (error) throw new Error("backup_lookup_failed");
    if (!record) throw new Error("backup_not_found");
    const accessToken = await getDriveAccessToken(admin, userId);
    const response = await driveRequest(
      "https://www.googleapis.com/drive/v3/files/" + encodeURIComponent(record.drive_file_id) + "?alt=media",
      accessToken,
    );
    const envelope = await response.text();
    if (new TextEncoder().encode(envelope).length > MAX_ENVELOPE_BYTES) throw new Error("backup_size_invalid");
    if (await sha256Hex(envelope) !== record.encrypted_sha256) throw new Error("backup_integrity_check_failed");
    return { encryptedEnvelope: envelope, fileName: record.file_name };
  }

  if (action === "disconnect") {
    const { data: row } = await admin.from("moalem_drive_connections")
      .select("refresh_token_ciphertext,refresh_token_iv,token_key_version")
      .eq("user_id", userId).maybeSingle();
    if (row) {
      try {
        const refreshToken = await decryptRefreshToken(row);
        await fetch("https://oauth2.googleapis.com/revoke", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({ token: refreshToken }),
        });
      } catch { /* Remove the local credential even if Google's revoke endpoint is unavailable. */ }
    }
    const { error } = await admin.from("moalem_drive_connections").delete().eq("user_id", userId);
    if (error) throw new Error("drive_disconnect_failed");
    return { connected: false, backupsRemainInDrive: true };
  }

  throw new Error("action_not_supported");
}

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return json(405, { error: "method_not_allowed" });

  try {
    const authorization = request.headers.get("Authorization") || "";
    const match = authorization.match(/^Bearer\s+(.+)$/i);
    if (!match) return json(401, { error: "unauthorized" });

    const supabaseUrl = readSecret("SUPABASE_URL");
    const anonKey = readSecret("SUPABASE_ANON_KEY");
    const serviceRoleKey = readSecret("SUPABASE_SERVICE_ROLE_KEY");
    const authClient = createClient(supabaseUrl, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: authorization } },
    });
    const { data: userData, error: authError } = await authClient.auth.getUser(match[1]);
    if (authError || !userData.user) return json(401, { error: "unauthorized" });

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object" || Array.isArray(body)) return json(400, { error: "invalid_request" });
    const result = await handleAction(String(body.action || ""), body, userData.user.id, admin);
    return json(200, { ok: true, ...result });
  } catch (error) {
    const code = error instanceof Error ? error.message : "internal_error";
    const status = code === "drive_not_connected" ? 409
      : code === "google_authorization_expired" ? 409
      : code === "backup_not_found" ? 404
      : code === "backup_size_invalid" ? 413
      : code.includes("missing") || code.includes("invalid_encryption_key") ? 503
      : 400;
    return json(status, { ok: false, error: code });
  }
});
