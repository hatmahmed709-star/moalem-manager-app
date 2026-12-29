(function () {
  "use strict";

  const SUPABASE_URL = "https://ezhaviwnuruiquzfvumb.supabase.co";
  const SUPABASE_KEY = "sb_publishable_4fssVggmt8N8w1oXjRCEww_yfOYqrkT";
  const REDIRECT_URL = "com.alkadisiya.moalem://auth/callback";
  const META_PREFIX = "moalem_sync_meta_v1_";
  const PENDING_PREFIX = "moalem_sync_pending_v1_";
  const PENDING_VERSION_KEY = "moalem_sync_pending_version_v1_";
  const CONFLICT_PREFIX = "moalem_sync_conflict_v1_";
  const FILE_DELETE_PREFIX = "moalem_sync_file_deletions_v1_";
  const FILE_MARKER_PREFIX = "moalem_sync_files_v1_";
  const CURRICULUM_BUCKET = "moalem-curriculum";
  const DEVICE_KEY = "moalem_sync_device_v1";
  const AUTH_STORAGE_KEY = "moalem_supabase_auth_v1";
  const GOOGLE_ACCOUNT_PICKER_KEY = "moalem_google_force_account_picker_v1";

  let client = null;
  let nativeGoogleSignInPromise = null;
  let syncTimer = null;
  let syncRetryTimer = null;
  let syncRetryAttempt = 0;
  let activeUserId = null;
  let syncing = false;
  let syncRequested = false;
  let syncWaiters = [];
  let filesSyncing = false;
  let filesSyncRequested = false;
  let lastStatus = {
    state: "غير متصل",
    lastSuccessAt: "",
    pending: false,
    conflict: null,
    lastError: ""
  };

  function getClient() {
    if (client) return client;
    if (!window.supabase || typeof window.supabase.createClient !== "function") {
      throw new Error("تعذر تحميل مكتبة الاتصال الآمن. تحقق من تحديث التطبيق.");
    }
    client = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: {
        flowType: "pkce",
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
        storageKey: AUTH_STORAGE_KEY,
        storage: window.localStorage
      },
      global: {
        clientInfo: { via: "moalem-manager-android/2.6.0" },
        fetch: (input, init = {}) => {
          const requestUrl = typeof input === "string" ? input : input?.url || "";
          const timeoutMs = requestUrl.includes("/storage/v1/object") ? 120000 : 15000;
          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), timeoutMs);
          const callerSignal = init.signal || input?.signal;
          const abortFromCaller = () => controller.abort();
          if (callerSignal) {
            if (callerSignal.aborted) controller.abort();
            else callerSignal.addEventListener("abort", abortFromCaller, { once: true });
          }
          return fetch(input, { ...init, signal: controller.signal }).finally(() => {
            clearTimeout(timeout);
            callerSignal?.removeEventListener("abort", abortFromCaller);
          });
        }
      }
    });
    return client;
  }

  function emitStatus(patch) {
    lastStatus = { ...lastStatus, ...patch };
    try {
      window.dispatchEvent(new CustomEvent("moalem-sync-status", { detail: getStatus() }));
    } catch (_) {}
  }

  function getStatus() {
    return { ...lastStatus, online: navigator.onLine !== false };
  }

  function userKey(prefix, userId) {
    return prefix + String(userId || "");
  }

  function getMeta(userId) {
    try {
      return JSON.parse(localStorage.getItem(userKey(META_PREFIX, userId)) || "null") || {
        initialized: false,
        revision: 0,
        lastSuccessAt: ""
      };
    } catch (_) {
      return { initialized: false, revision: 0, lastSuccessAt: "" };
    }
  }

  function setMeta(userId, values, syncedGeneration = null) {
    const next = { ...getMeta(userId), ...values };
    localStorage.setItem(userKey(META_PREFIX, userId), JSON.stringify(next));
    const pendingKey = userKey(PENDING_PREFIX, userId);
    const currentGeneration = Number(localStorage.getItem(userKey(PENDING_VERSION_KEY, userId)) || "0");
    const hasNewerChanges = syncedGeneration === null
      ? localStorage.getItem(pendingKey) === "1"
      : currentGeneration !== Number(syncedGeneration);
    if (hasNewerChanges) localStorage.setItem(pendingKey, "1");
    else localStorage.removeItem(pendingKey);
    if (activeUserId === userId) {
      clearSyncRetry(true);
      window.MoalemApp?.markCloudInitialized?.();
      emitStatus({
        state: hasNewerChanges ? "تغييرات أحدث بانتظار المزامنة" : "تمت المزامنة",
        pending: hasNewerChanges,
        conflict: null,
        lastError: "",
        lastSuccessAt: next.lastSuccessAt || new Date().toISOString()
      });
    }
  }

  function getDeviceId() {
    let id = localStorage.getItem(DEVICE_KEY);
    if (!id) {
      id = window.crypto && typeof window.crypto.randomUUID === "function"
        ? window.crypto.randomUUID()
        : "device-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2);
      localStorage.setItem(DEVICE_KEY, id);
    }
    return id;
  }

  function cleanPayload(source) {
    const payload = JSON.parse(JSON.stringify(source || {}));
    if (payload.settings) {
      delete payload.settings.telegramBotToken;
      delete payload.settings.geminiApiKey;
      delete payload.settings.backendPassword;
      delete payload.settings.serviceRoleKey;
    }
    delete payload.security;
    return payload;
  }

  async function sha256(value) {
    if (!window.crypto || !window.crypto.subtle) return "";
    const bytes = new TextEncoder().encode(value);
    const digest = await window.crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
  }

  function readCachedSession() {
    try {
      const stored = JSON.parse(localStorage.getItem(AUTH_STORAGE_KEY) || "null");
      return stored && stored.access_token && stored.user ? stored : stored?.currentSession || stored?.session || null;
    } catch (_) { return null; }
  }

  function isRetryableAuthError(error) {
    return !!error && (
      error.name === "AuthRetryableFetchError"
      || error.name === "AbortError"
      || /fetch|network|timeout|connection|abort|temporar|offline/i.test(error.message || "")
    );
  }

  async function currentSession() {
    const auth = getClient().auth;
    const { data, error } = await auth.getSession();
    const session = data && data.session ? data.session : null;
    if (session) {
      const expiresAt = Number(session.expires_at || 0);
      const nowSeconds = Math.floor(Date.now() / 1000);
      // Refresh shortly before expiry so the next database/storage request does
      // not pay for a token refresh or fail with a stale bearer token.
      if (navigator.onLine !== false && expiresAt > 0 && expiresAt <= nowSeconds + 90) {
        const refreshed = await auth.refreshSession(session);
        if (refreshed.data && refreshed.data.session) return refreshed.data.session;
        // Keep the current identity available for local/offline use if the
        // refresh endpoint is temporarily unreachable; the next sync retries.
        if (refreshed.error && isRetryableAuthError(refreshed.error)) return session;
        if (refreshed.error) throw refreshed.error;
      }
      return session;
    }
    const cached = readCachedSession();
    if (cached && (navigator.onLine === false || isRetryableAuthError(error))) return cached;
    if (error) throw error;
    return null;
  }

  function signInWithGoogle(forceAccountSelection = false) {
    let forcePicker = Boolean(forceAccountSelection);
    try { forcePicker = forcePicker || localStorage.getItem(GOOGLE_ACCOUNT_PICKER_KEY) === "1"; } catch (_) {}
    if (window.Android && typeof window.Android.signInWithGoogle === "function") {
      if (nativeGoogleSignInPromise) return nativeGoogleSignInPromise;
      const pending = new Promise((resolve, reject) => {
        let settled = false;
        const cleanup = () => {
          clearTimeout(timeoutId);
          window.removeEventListener("moalem-native-google-signed-in", onSuccess);
          window.removeEventListener("moalem-auth-error", onError);
        };
        const finish = (error, user) => {
          if (settled) return;
          settled = true;
          cleanup();
          if (error) reject(error);
          else resolve(user || null);
        };
        const onSuccess = event => {
          if (forcePicker) { try { localStorage.removeItem(GOOGLE_ACCOUNT_PICKER_KEY); } catch (_) {} }
          finish(null, event.detail?.user || null);
        };
        const onError = event => finish(new Error(event.detail?.message || "تعذر تسجيل الدخول بحساب Google."));
        const timeoutId = setTimeout(() => finish(new Error("انتهت مهلة تسجيل الدخول بواسطة Google. أعد المحاولة.")), 120000);
        window.addEventListener("moalem-native-google-signed-in", onSuccess);
        window.addEventListener("moalem-auth-error", onError);
        try { window.Android.signInWithGoogle(forcePicker); }
        catch (error) { finish(error); }
      });
      nativeGoogleSignInPromise = pending.finally(() => {
        nativeGoogleSignInPromise = null;
      });
      return nativeGoogleSignInPromise;
    }
    return (async () => {
      const { data, error } = await getClient().auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: REDIRECT_URL,
          skipBrowserRedirect: true,
          queryParams: { prompt: "select_account" }
        }
      });
      if (error) throw error;
      if (!data || !data.url) throw new Error("لم يُنشئ مزود Google رابط تسجيل الدخول.");
      window.location.href = data.url;
      return data;
    })();
  }

  function logNativeGoogleStage(detail) {
    const message = String(detail || "");
    try {
      if (window.Android && typeof window.Android.logGoogleAuthDiagnostic === "function") {
        window.Android.logGoogleAuthDiagnostic(message);
      }
    } catch (_) {}
    if (message.includes("Supabase ID-token exchange started")) {
      window.dispatchEvent(new CustomEvent("moalem-google-auth-progress", {
        detail: { message: "تم استلام الحساب، جارٍ تأكيده مع الخادم..." }
      }));
    }
  }

  async function handleNativeGoogleToken(idToken) {
    const startedAt = Date.now();
    const token = String(idToken || "").trim();
    logNativeGoogleStage("Supabase ID-token exchange started; tokenPresent=" + Boolean(token));
    if (!token) throw new Error("لم يصل رمز Google إلى التطبيق.");
    const { data, error } = await getClient().auth.signInWithIdToken({ provider: "google", token });
    if (error) {
      logNativeGoogleStage("Supabase ID-token exchange failed: " + (error.message || error.name || "unknown"));
      throw error;
    }
    logNativeGoogleStage("Supabase ID-token exchange succeeded in " + (Date.now() - startedAt) + "ms");
    window.dispatchEvent(new CustomEvent("moalem-native-google-signed-in", {
      detail: { user: data?.user || data?.session?.user || null }
    }));
    return data;
  }

  function handleNativeGoogleError(message) {
    const error = String(message || "تعذر تسجيل الدخول بحساب Google.");
    logNativeGoogleStage("Native bridge reported error: " + error);
    window.dispatchEvent(new CustomEvent("moalem-auth-error", { detail: { message: error } }));
    console.error("Native Google sign-in:", error);
  }

  function authErrorMessage(error, fallback = "تعذر إكمال المصادقة.") {
    const code = String(error?.code || error?.name || "").toLowerCase();
    const message = String(error?.message || "").toLowerCase();
    if (code === "email_not_confirmed" || /email not confirmed|email_not_confirmed/.test(message)) return "هذا الحساب لم يؤكد بريده الإلكتروني بعد. افتح رسالة التفعيل أو أعد إرسالها من الزر أدناه.";
    if (code === "email_address_not_authorized" || /email address not authorized/.test(message)) return "خدمة البريد الافتراضية في Supabase لا تسمح بالإرسال إلى هذا العنوان. يلزم إعداد SMTP مخصص للمشروع.";
    if (code === "over_email_send_rate_limit" || /email rate limit exceeded/.test(message)) return "تجاوز المشروع حد إرسال رسائل البريد. انتظر قبل إعادة المحاولة أو اضبط خدمة SMTP مخصصة.";
    if (code === "invalid_credentials" || /invalid login credentials/.test(message)) return "البريد الإلكتروني أو الرمز السري غير صحيح.";
    if (code === "user_already_exists" || /user already registered|already been registered/.test(message)) return "هذا البريد مسجل مسبقاً. انتقل إلى تسجيل الدخول أو استخدم استعادة كلمة المرور.";
    if (code === "weak_password" || /password should be at least/.test(message)) return "الرمز السري ضعيف؛ استخدم ستة أحرف على الأقل ورمزاً أقوى.";
    if (code === "too_many_requests" || /too many requests/.test(message)) return "محاولات كثيرة خلال وقت قصير. انتظر قليلاً ثم أعد المحاولة.";
    if (error?.name === "AuthRetryableFetchError" || /failed to fetch|network|timeout/.test(message)) return "تعذر الاتصال بخدمة الحسابات. تحقق من الإنترنت ثم أعد المحاولة.";
    return error?.message || fallback;
  }

  async function signUp({ firstName, secondName, age, fullName, email, password }) {
    const first = String(firstName || "").trim();
    const second = String(secondName || "").trim();
    const displayName = [first, second].filter(Boolean).join(" ") || String(fullName || "").trim();
    const parsedAge = Number(age);
    const address = String(email || "").trim().toLowerCase();
    const secret = String(password || "");
    if (!first || !second) throw new Error("يرجى إدخال الاسم الأول والاسم الثاني.");
    if (!Number.isInteger(parsedAge) || parsedAge < 1) throw new Error("أدخل عمراً صحيحاً بالأرقام.");
    if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(address)) throw new Error("أدخل بريداً إلكترونياً صحيحاً.");
    if (secret.length < 6) throw new Error("الرمز السري يجب أن يتكون من ستة أحرف على الأقل.");
    const { data, error } = await getClient().auth.signUp({
      email: address,
      password: secret,
      options: { data: { first_name: first, last_name: second, full_name: displayName, age: parsedAge }, emailRedirectTo: REDIRECT_URL }
    });
    if (error) throw error;
    return data;
  }

  async function signInWithPassword({ email, password }) {
    const address = String(email || "").trim().toLowerCase();
    if (!address || !String(password || "")) throw new Error("أدخل البريد الإلكتروني والرمز السري.");
    const { data, error } = await getClient().auth.signInWithPassword({
      email: address,
      password: String(password || "")
    });
    if (error) throw error;
    return data;
  }

  async function resendSignupConfirmation(email) {
    const address = String(email || "").trim().toLowerCase();
    if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(address)) throw new Error("أدخل بريداً إلكترونياً صحيحاً أولاً.");
    const { data, error } = await getClient().auth.resend({
      type: "signup",
      email: address,
      options: { emailRedirectTo: REDIRECT_URL }
    });
    if (error) throw error;
    return data;
  }

  async function sendPasswordReset(email) {
    const address = String(email || "").trim();
    if (!address) throw new Error("أدخل البريد الإلكتروني أولاً.");
    const { data, error } = await getClient().auth.resetPasswordForEmail(address, { redirectTo: REDIRECT_URL + "?flow=recovery" });
    if (error) throw error;
    return data;
  }

  async function updatePassword(password) {
    const value = String(password || "");
    if (value.length < 6) throw new Error("الرمز السري يجب أن يتكون من ستة أحرف على الأقل.");
    const { data, error } = await getClient().auth.updateUser({ password: value });
    if (error) throw error;
    try { sessionStorage.removeItem("moalem_password_recovery"); } catch (_) {}
    return data;
  }

  async function refreshUser() {
    const { data, error } = await getClient().auth.getUser();
    if (error) throw error;
    return data.user;
  }

  async function clearNativeGoogleCredentialState() {
    if (!window.Android || typeof window.Android.clearGoogleCredentialState !== "function") return true;
    return new Promise(resolve => {
      let settled = false;
      const finish = success => {
        if (settled) return;
        settled = true;
        clearTimeout(timeoutId);
        window.removeEventListener("moalem-google-credential-state-cleared", onCleared);
        resolve(success);
      };
      const onCleared = event => {
        const success = event.detail?.success === true;
        if (!success) console.warn("Google credential provider state was not cleared:", event.detail?.message || "unknown error");
        finish(success);
      };
      const timeoutId = setTimeout(() => finish(false), 5000);
      window.addEventListener("moalem-google-credential-state-cleared", onCleared);
      try { window.Android.clearGoogleCredentialState(); }
      catch (error) {
        console.warn("Google credential state clear bridge failed:", error);
        finish(false);
      }
    });
  }

  async function signOut() {
    const { error } = await getClient().auth.signOut();
    if (error) throw error;
    // Remember that the next Google login must show all device accounts.
    // Keep the flag after cancellation and clear it only after Supabase accepts
    // the newly selected Google identity.
    try { localStorage.setItem(GOOGLE_ACCOUNT_PICKER_KEY, "1"); } catch (_) {}
    // Supabase logout is authoritative. Credential Manager cleanup is best-effort
    // and must never turn a successful logout into a reported failure.
    await clearNativeGoogleCredentialState();
  }

  async function handleNativeAuthCallback(rawUrl) {
    const url = new URL(String(rawUrl || ""));
    const providerError = url.searchParams.get("error_description") || url.searchParams.get("error");
    if (providerError) throw new Error(providerError.replace(/\+/g, " "));
    const code = url.searchParams.get("code");
    if (!code) throw new Error("لم يصل رمز إكمال تسجيل الدخول.");
    const isRecovery = url.searchParams.get("flow") === "recovery";
    if (isRecovery) { try { sessionStorage.setItem("moalem_password_recovery", "1"); } catch (_) {} }
    const { data, error } = await getClient().auth.exchangeCodeForSession(code);
    if (error) throw error;
    if (isRecovery) window.dispatchEvent(new CustomEvent("moalem-password-recovery"));
    else window.dispatchEvent(new CustomEvent("moalem-auth-callback-complete", { detail: { user: data.session && data.session.user } }));
    return data.session;
  }

  function consumeNativeCallback() {
    try {
      if (window.Android && typeof window.Android.consumeOAuthCallback === "function") {
        const url = window.Android.consumeOAuthCallback();
        if (url) handleNativeAuthCallback(url).catch(error => {
          window.dispatchEvent(new CustomEvent("moalem-auth-error", { detail: { message: error.message } }));
        });
      }
    } catch (error) {
      window.dispatchEvent(new CustomEvent("moalem-auth-error", { detail: { message: error.message } }));
    }
  }

  function localState() {
    return window.MoalemApp && typeof window.MoalemApp.getState === "function"
      ? window.MoalemApp.getState()
      : {};
  }

  function localHasData() {
    return !!(window.MoalemApp && typeof window.MoalemApp.hasLocalData === "function" && window.MoalemApp.hasLocalData());
  }

  function applyCloudState(payload) {
    if (!payload || typeof payload !== "object") throw new Error("بيانات السحابة غير صالحة.");
    if (!window.MoalemApp || typeof window.MoalemApp.replaceState !== "function") {
      throw new Error("لم تكتمل تهيئة التطبيق لاستعادة البيانات.");
    }
    const current = localState();
    if (payload.settings && current.settings?.telegramBotToken) {
      payload.settings.telegramBotToken = current.settings.telegramBotToken;
    }
    window.MoalemApp.replaceState(payload);
  }

  async function writeSnapshot(userId, payload, expectedRevision) {
    const session = await currentSession();
    if (!session?.user || session.user.id !== userId || activeUserId !== userId) {
      throw new Error("تغير الحساب أثناء المزامنة؛ أُبقيت التغييرات محلياً.");
    }
    const serialized = JSON.stringify(payload);
    const digest = await sha256(serialized);
    const { data, error } = await getClient().rpc("sync_moalem_app_state", {
      p_payload: payload,
      p_expected_revision: expectedRevision,
      p_device_id: getDeviceId(),
      p_payload_sha256: digest
    }, { headers: { Authorization: "Bearer " + session.access_token } });
    if (error) throw error;
    const result = Array.isArray(data) ? data[0] : data;
    if (!result || !result.status) throw new Error("لم يصل تأكيد واضح من خادم المزامنة.");
    return result;
  }

  async function readRemoteState(userId) {
    const { data, error } = await getClient()
      .from("moalem_app_state")
      .select("payload,revision,updated_at,payload_sha256")
      .eq("user_id", userId)
      .maybeSingle();
    if (error) throw error;
    return data || null;
  }

  async function syncCurriculumFiles(userId, payload) {
    const docs = [...(Array.isArray(payload?.curriculumDocuments) ? payload.curriculumDocuments : []), ...(Array.isArray(payload?.curriculumArchive) ? payload.curriculumArchive : [])].filter((item,index,all)=>item&&item.id&&all.findIndex(row=>row?.id===item.id)===index);
    const markerKey = userKey(FILE_MARKER_PREFIX, userId);
    const deleteKey = userKey(FILE_DELETE_PREFIX, userId);
    let markers = {};
    let deletions = [];
    try { markers = JSON.parse(localStorage.getItem(markerKey) || "{}") || {}; } catch (_) {}
    try { deletions = JSON.parse(localStorage.getItem(deleteKey) || "[]") || []; } catch (_) {}

    const failed = [];
    if (activeUserId !== userId) return { total: docs.length, failed, cancelled: true };
    if (deletions.length) {
      if (activeUserId !== userId) return { total: docs.length, failed, cancelled: true };
      const paths = deletions.map(id => userId + "/" + encodeURIComponent(id) + ".pdf");
      const { error } = await getClient().storage.from(CURRICULUM_BUCKET).remove(paths);
      if (error) failed.push("حذف ملفات PDF: " + error.message);
      else {
        deletions.forEach(id => delete markers[id]);
        localStorage.removeItem(deleteKey);
      }
    }

    for (const item of docs) {
      if (activeUserId !== userId) break;
      const id = String(item.id);
      const path = userId + "/" + encodeURIComponent(id) + ".pdf";
      try {
        const localFile = await window.MoalemApp.getCurriculumFile(id, userId);
        if (activeUserId !== userId) break;
        const marker = String(item.sizeBytes || localFile?.size || 0) + "|" + String(item.uploadedAt || "");
        if (localFile) {
          if (markers[id] === marker) continue;
          const { error } = await getClient().storage.from(CURRICULUM_BUCKET).upload(path, localFile, {
            contentType: "application/pdf",
            cacheControl: "3600",
            upsert: true
          });
          if (error) throw error;
          markers[id] = marker;
        } else {
          const { data, error } = await getClient().storage.from(CURRICULUM_BUCKET).download(path);
          if (error) throw error;
          if (activeUserId !== userId) break;
          await window.MoalemApp.putCurriculumFile(id, data, userId);
          markers[id] = marker;
        }
      } catch (error) {
        failed.push((item.title || item.fileName || id) + ": " + (error.message || "تعذر مزامنة الملف"));
      }
    }

    localStorage.setItem(markerKey, JSON.stringify(markers));
    return { total: docs.length, failed };
  }

  function finishSync(userId, payload, lastSuccessAt) {
    if (activeUserId !== userId) return;
    if (filesSyncing) {
      filesSyncRequested = true;
      return;
    }
    filesSyncing = true;
    const docs = [...(Array.isArray(payload?.curriculumDocuments) ? payload.curriculumDocuments : []), ...(Array.isArray(payload?.curriculumArchive) ? payload.curriculumArchive : [])];
    let pendingDeletes = [];
    try { pendingDeletes = JSON.parse(localStorage.getItem(userKey(FILE_DELETE_PREFIX, userId)) || "[]") || []; } catch (_) {}
    const hasFileWork = docs.length > 0 || pendingDeletes.length > 0;
    emitStatus({
      state: hasFileWork ? "تمت مزامنة بيانات المدرسة — جارٍ نقل ملفات PDF" : "تمت مزامنة البيانات",
      pending: hasFileWork,
      lastError: "",
      lastSuccessAt: lastSuccessAt || new Date().toISOString()
    });
    (async () => {
      try {
        const files = await syncCurriculumFiles(userId, payload);
        if (activeUserId !== userId) return;
        const newerChangesPending = localStorage.getItem(userKey(PENDING_PREFIX, userId)) === "1";
        if (files.failed.length || newerChangesPending) {
          emitStatus({
            state: files.failed.length ? "بيانات المدرسة متزامنة — بعض ملفات PDF معلّقة" : "تغييرات أحدث بانتظار المزامنة",
            pending: true,
            lastError: files.failed.length ? files.failed.slice(0, 3).join(" • ") : "هناك تعديلات أحدث من آخر دفعة مزامنة.",
            lastSuccessAt: lastSuccessAt || new Date().toISOString()
          });
        } else {
          emitStatus({
            state: "تمت مزامنة البيانات والملفات",
            pending: false,
            conflict: null,
            lastError: "",
            lastSuccessAt: lastSuccessAt || new Date().toISOString()
          });
          window.dispatchEvent(new CustomEvent("moalem-cloud-sync-success", { detail: { userId } }));
        }
      } catch (error) {
        const offline = navigator.onLine === false;
        emitStatus({
          state: offline ? "غير متصل بالإنترنت — البيانات محفوظة على الجهاز" : "تمت مزامنة البيانات — تعذرت مزامنة ملفات PDF",
          pending: true,
          lastError: offline ? "ملفات الكتب بانتظار عودة الاتصال." : (error.message || "تعذر نقل ملفات الكتب."),
          lastSuccessAt: lastSuccessAt || new Date().toISOString()
        });
        if (!offline) scheduleSyncRetry(userId);
      } finally {
        filesSyncing = false;
        if (filesSyncRequested) {
          filesSyncRequested = false;
          setTimeout(() => syncNow(), 500);
        }
      }
    })();
  }

  async function ensureCurriculumFile(documentId) {
    const session = await currentSession();
    if (!session?.user) throw new Error("سجّل الدخول أولاً لتنزيل الكتاب.");
    const id = String(documentId);
    const localFile = await window.MoalemApp.getCurriculumFile(id, session.user.id);
    if (localFile) return localFile;
    if (navigator.onLine === false) {
      throw new Error("هذا الكتاب غير محفوظ على هذا الجهاز. اتصل بالإنترنت لتنزيله أولاً، ثم يمكنك فتحه دون اتصال.");
    }
    const path = session.user.id + "/" + encodeURIComponent(id) + ".pdf";
    const { data, error } = await getClient().storage.from(CURRICULUM_BUCKET).download(path);
    if (error) throw error;
    const latestSession = await currentSession();
    if (activeUserId !== session.user.id || !latestSession?.user || String(latestSession.user.id) !== String(session.user.id)) {
      throw new Error("تغير الحساب أثناء تنزيل الكتاب؛ لم تُحفظ النسخة على الجهاز.");
    }
    await window.MoalemApp.putCurriculumFile(id, data, session.user.id);
    const markerKey = userKey(FILE_MARKER_PREFIX, session.user.id);
    let markers = {};
    try { markers = JSON.parse(localStorage.getItem(markerKey) || "{}") || {}; } catch (_) {}
    const item = (localState().curriculumDocuments || []).find(doc => String(doc.id) === id);
    markers[id] = String(item?.sizeBytes || data.size || 0) + "|" + String(item?.uploadedAt || "");
    localStorage.setItem(markerKey, JSON.stringify(markers));
    return data;
  }

  async function queueCurriculumFileDeletion(documentId) {
    const session = await currentSession();
    if (!session?.user) return;
    const key = userKey(FILE_DELETE_PREFIX, session.user.id);
    let ids = [];
    try { ids = JSON.parse(localStorage.getItem(key) || "[]") || []; } catch (_) {}
    if (!ids.includes(String(documentId))) ids.push(String(documentId));
    localStorage.setItem(key, JSON.stringify(ids));
  }

  function storeConflict(userId, localPayload, result) {
    const conflict = {
      conflictId: result.conflict_id || null,
      localPayload,
      serverPayload: result.server_payload || null,
      serverRevision: Number(result.revision || 0),
      createdAt: new Date().toISOString(),
      pendingResolution: null
    };
    localStorage.setItem(userKey(CONFLICT_PREFIX, userId), JSON.stringify(conflict));
    if (activeUserId === userId) {
      emitStatus({
        state: "يوجد تعارض يحتاج مراجعة",
        conflict,
        pending: true,
        lastError: "حُفظ الإصداران ولم تُستبدل بيانات أي جهاز."
      });
    }
    return conflict;
  }

  function clearSyncRetry(resetAttempt = false) {
    if (syncRetryTimer) clearTimeout(syncRetryTimer);
    syncRetryTimer = null;
    if (resetAttempt) syncRetryAttempt = 0;
  }

  function clearSyncDebounce() {
    if (syncTimer) clearTimeout(syncTimer);
    syncTimer = null;
  }

  function scheduleSyncRetry(userId) {
    if (!userId || activeUserId !== userId || navigator.onLine === false || syncRetryTimer) return;
    const delays = [5000, 15000, 30000, 60000];
    const delay = delays[Math.min(syncRetryAttempt, delays.length - 1)];
    syncRetryAttempt = Math.min(syncRetryAttempt + 1, delays.length - 1);
    syncRetryTimer = setTimeout(() => {
      syncRetryTimer = null;
      if (activeUserId === userId && navigator.onLine !== false) syncNow();
    }, delay);
  }

  async function syncNow() {
    if (syncing) return waitForCurrentSync();
    const startingUserId = activeUserId;
    let session = null;
    let requestUserId = null;
    try { session = await currentSession(); }
    catch (error) {
      if (activeUserId === startingUserId) {
        emitStatus({ state: "تعذر التحقق من الحساب", pending: true, lastError: error.message || "تعذر قراءة جلسة الحساب." });
        if (isRetryableAuthError(error)) scheduleSyncRetry(startingUserId);
      }
      return getStatus();
    }
    if (!session || !session.user) {
      emitStatus({ state: "بانتظار تسجيل الدخول", pending: false });
      return getStatus();
    }
    requestUserId = String(session.user.id);
    if (!activeUserId || activeUserId !== requestUserId) return getStatus();
    if (navigator.onLine === false) {
      emitStatus({ state: "محفوظ محلياً — بانتظار الإنترنت", pending: true });
      return getStatus();
    }

    const userId = session.user.id;
    const conflictKey = userKey(CONFLICT_PREFIX, userId);
    const existingConflict = localStorage.getItem(conflictKey);
    if (existingConflict) {
      let conflict = null;
      try { conflict = JSON.parse(existingConflict); } catch (_) {}
      emitStatus({ state: "يوجد تعارض يحتاج مراجعة", conflict, pending: true });
      return getStatus();
    }

    if (syncing) return waitForCurrentSync();
    syncing = true;
    const syncGeneration = Number(localStorage.getItem(userKey(PENDING_VERSION_KEY, userId)) || "0");
    emitStatus({ state: "جارٍ مزامنة البيانات", lastError: "" });
    try {
      const meta = getMeta(userId);
      const localPayload = cleanPayload(localState());
      const remote = await readRemoteState(userId);
      if (activeUserId !== userId) return getStatus();

      if (!meta.initialized) {
        if (remote && !localHasData()) {
          if (Number(localStorage.getItem(userKey(PENDING_VERSION_KEY, userId)) || "0") !== syncGeneration) {
            const latestPayload = cleanPayload(localState());
            const firstWrite = await writeSnapshot(userId, latestPayload, 0);
            if (firstWrite.status === "conflict") {
              storeConflict(userId, latestPayload, firstWrite);
              return getStatus();
            }
            setMeta(userId, {
              initialized: true,
              revision: Number(firstWrite.revision),
              lastSuccessAt: firstWrite.updated_at || new Date().toISOString()
            }, syncGeneration);
            await finishSync(userId, latestPayload, firstWrite.updated_at);
            return getStatus();
          }
          applyCloudState(remote.payload);
          setMeta(userId, {
            initialized: true,
            revision: Number(remote.revision || 0),
            lastSuccessAt: remote.updated_at || new Date().toISOString()
          }, syncGeneration);
          await finishSync(userId, remote.payload, remote.updated_at);
          return getStatus();
        }
        const firstWrite = await writeSnapshot(userId, localPayload, 0);
        if (firstWrite.status === "conflict") {
          storeConflict(userId, localPayload, firstWrite);
          return getStatus();
        }
        setMeta(userId, {
          initialized: true,
          revision: Number(firstWrite.revision),
          lastSuccessAt: firstWrite.updated_at || new Date().toISOString()
        }, syncGeneration);
        await finishSync(userId, localPayload, firstWrite.updated_at);
        return getStatus();
      }

      const pending = localStorage.getItem(userKey(PENDING_PREFIX, userId)) === "1";
      if (pending || !remote || Number(remote.revision || 0) < Number(meta.revision || 0)) {
        const result = await writeSnapshot(userId, localPayload, Number(meta.revision || 0));
        if (result.status === "conflict") {
          storeConflict(userId, localPayload, result);
          return getStatus();
        }
        setMeta(userId, {
          initialized: true,
          revision: Number(result.revision),
          lastSuccessAt: result.updated_at || new Date().toISOString()
        }, syncGeneration);
        await finishSync(userId, localPayload, result.updated_at);
        return getStatus();
      }

      if (Number(remote.revision || 0) > Number(meta.revision || 0)) {
        if (Number(localStorage.getItem(userKey(PENDING_VERSION_KEY, userId)) || "0") !== syncGeneration) {
          const latestPayload = cleanPayload(localState());
          const result = await writeSnapshot(userId, latestPayload, Number(meta.revision || 0));
          if (result.status === "conflict") {
            storeConflict(userId, latestPayload, result);
            return getStatus();
          }
          setMeta(userId, {
            initialized: true,
            revision: Number(result.revision),
            lastSuccessAt: result.updated_at || new Date().toISOString()
          }, syncGeneration);
          await finishSync(userId, latestPayload, result.updated_at);
          return getStatus();
        }
        applyCloudState(remote.payload);
        setMeta(userId, {
          initialized: true,
          revision: Number(remote.revision),
          lastSuccessAt: remote.updated_at || new Date().toISOString()
        }, syncGeneration);
        await finishSync(userId, remote.payload, remote.updated_at);
        return getStatus();
      }

      await finishSync(userId, localPayload, remote.updated_at || meta.lastSuccessAt || "");
      return getStatus();
    } catch (error) {
      const message = error && error.message ? error.message : "تعذر إكمال المزامنة.";
      if (!requestUserId || activeUserId === requestUserId) {
        emitStatus({
          state: navigator.onLine === false ? "محفوظ محلياً — بانتظار الإنترنت" : "تعذرت المزامنة",
          pending: true,
          lastError: message
        });
        if (requestUserId && isRetryableAuthError(error)) scheduleSyncRetry(requestUserId);
      }
      return getStatus();
    } finally {
      syncing = false;
      const waiters = syncWaiters.splice(0);
      if (syncRequested) {
        syncRequested = false;
        setTimeout(() => {
          syncNow().then(status => waiters.forEach(resolve => resolve(status))).catch(() => waiters.forEach(resolve => resolve(getStatus())));
        }, 350);
      } else {
        waiters.forEach(resolve => resolve(getStatus()));
      }
    }
  }

  function setActiveUserId(userId) {
    const nextUserId = userId ? String(userId) : null;
    if (activeUserId !== nextUserId) {
      clearSyncRetry(true);
      clearSyncDebounce();
      if (activeUserId && syncing) syncRequested = true;
      activeUserId = nextUserId;
      const meta = nextUserId ? getMeta(nextUserId) : null;
      const hasPending = !!nextUserId && localStorage.getItem(userKey(PENDING_PREFIX, nextUserId)) === "1";
      lastStatus = {
        state: !nextUserId ? "غير متصل" : (navigator.onLine === false ? "محفوظ محلياً — بانتظار الإنترنت" : "جارٍ التحقق من الحساب"),
        pending: hasPending,
        conflict: null,
        lastError: "",
        lastSuccessAt: meta?.lastSuccessAt || ""
      };
      emitStatus(lastStatus);
    }
  }

  function waitForCurrentSync() {
    syncRequested = true;
    return new Promise(resolve => syncWaiters.push(resolve));
  }

  function markPending() {
    if (!activeUserId) return;
    // A new edit deserves the short debounce window, not an older backoff timer.
    clearSyncRetry(true);
    const generation = Number(localStorage.getItem(userKey(PENDING_VERSION_KEY, activeUserId)) || "0") + 1;
    localStorage.setItem(userKey(PENDING_VERSION_KEY, activeUserId), String(generation));
    localStorage.setItem(userKey(PENDING_PREFIX, activeUserId), "1");
    emitStatus({ state: navigator.onLine === false ? "محفوظ محلياً — بانتظار الإنترنت" : "تغييرات بانتظار المزامنة", pending: true });
    if (syncTimer) clearTimeout(syncTimer);
    syncTimer = setTimeout(() => syncNow(), 2200);
  }

  async function resolveConflictRecord(userId, conflict, choice) {
    const db = getClient();
    let conflictId = String(conflict.conflictId || "");

    // Older app versions did not persist the conflict UUID. Recover it only
    // when the exact owner/revision/payload tuple identifies one open row.
    if (!conflictId) {
      let query = db.from("moalem_sync_conflicts")
        .select("id,local_payload,server_payload")
        .eq("user_id", userId)
        .eq("server_revision", Number(conflict.serverRevision || 0))
        .contains("local_payload", conflict.localPayload)
        .is("resolved_at", null);
      if (conflict.serverPayload && typeof conflict.serverPayload === "object") {
        query = query.contains("server_payload", conflict.serverPayload);
      } else {
        query = query.is("server_payload", null);
      }
      const { data, error } = await query.limit(2);
      const canonical = value => {
        if (Array.isArray(value)) return "[" + value.map(canonical).join(",") + "]";
        if (value && typeof value === "object") return "{" + Object.keys(value).sort().map(key => JSON.stringify(key) + ":" + canonical(value[key])).join(",") + "}";
        return JSON.stringify(value);
      };
      const exactMatches = Array.isArray(data) ? data.filter(row =>
        canonical(row.local_payload) === canonical(conflict.localPayload)
        && canonical(row.server_payload) === canonical(conflict.serverPayload)
      ) : [];
      if (error) throw error;
      if (exactMatches.length !== 1 || !exactMatches[0]?.id) {
        throw new Error("تعذر تحديد سجل التعارض القديم بصورة فريدة؛ لم تُغلق أي سجلات ولم تُحذف النسختان.");
      }
      conflictId = String(exactMatches[0].id);
      conflict.conflictId = conflictId;
    }

    const { data, error } = await db.from("moalem_sync_conflicts")
      .update({ resolved_at: new Date().toISOString(), resolution: choice })
      .eq("id", conflictId)
      .eq("user_id", userId)
      .is("resolved_at", null)
      .select("id")
      .maybeSingle();
    if (error) throw error;
    if (data?.id) return conflictId;

    // Idempotent recovery: a previous attempt may have committed the audit
    // update before the app lost its response or was interrupted.
    const { data: closed, error: verifyError } = await db.from("moalem_sync_conflicts")
      .select("id,resolution,resolved_at")
      .eq("id", conflictId)
      .eq("user_id", userId)
      .not("resolved_at", "is", null)
      .maybeSingle();
    if (verifyError) throw verifyError;
    if (closed?.id && closed.resolution === choice && closed.resolved_at) return conflictId;
    throw new Error("لم يؤكد الخادم إغلاق سجل التعارض؛ بقيت النسختان محفوظتين ويمكن إعادة المحاولة.");
  }

  async function resolveConflict(choice) {
    const session = await currentSession();
    if (!session || !session.user) throw new Error("سجّل الدخول أولاً.");
    const userId = session.user.id;
    if (activeUserId !== userId) throw new Error("تغير الحساب؛ أعد فتح شاشة المزامنة.");
    const syncGeneration = Number(localStorage.getItem(userKey(PENDING_VERSION_KEY, userId)) || "0");
    const key = userKey(CONFLICT_PREFIX, userId);
    const conflict = JSON.parse(localStorage.getItem(key) || "null");
    if (!conflict) return getStatus();

    if (conflict.pendingResolution && conflict.pendingResolution.choice !== choice) {
      throw new Error("بدأ اعتماد خيار آخر لهذا التعارض بالفعل؛ أعد المحاولة بالخيار نفسه حتى يكتمل حفظ سجل التدقيق.");
    }

    if (choice === "cloud") {
      if (!conflict.serverPayload) throw new Error("لا توجد نسخة سحابية متاحة لهذا التعارض.");
      if (activeUserId !== userId) throw new Error("تغير الحساب أثناء معالجة التعارض.");
      if (!conflict.pendingResolution) {
        conflict.pendingResolution = { choice: "cloud", revision: Number(conflict.serverRevision || 0), updatedAt: new Date().toISOString() };
        localStorage.setItem(key, JSON.stringify(conflict));
      }
      await resolveConflictRecord(userId, conflict, "cloud");
      if (activeUserId !== userId) throw new Error("تغير الحساب بعد إغلاق سجل التعارض؛ أعد فتح الحساب لإكمال الاستعادة.");
      applyCloudState(conflict.serverPayload);
      setMeta(userId, {
        initialized: true,
        revision: Number(conflict.pendingResolution.revision),
        lastSuccessAt: conflict.pendingResolution.updatedAt
      }, syncGeneration);
      localStorage.removeItem(key);
      await finishSync(userId, conflict.serverPayload, conflict.pendingResolution.updatedAt);
      return getStatus();
    }

    if (choice === "local") {
      let result = null;
      if (conflict.pendingResolution?.choice === "local") {
        result = { status: "synced", revision: Number(conflict.pendingResolution.revision), updated_at: conflict.pendingResolution.updatedAt };
      } else {
        // Use the preserved conflict payload, not the mutable live app state.
        result = await writeSnapshot(userId, cleanPayload(conflict.localPayload), conflict.serverRevision);
        if (activeUserId !== userId) throw new Error("تغير الحساب أثناء حفظ النسخة المحلية؛ بقي سجل التعارض محفوظاً.");
        if (result.status === "conflict") {
          storeConflict(userId, cleanPayload(conflict.localPayload), result);
          return getStatus();
        }
        conflict.pendingResolution = { choice: "local", revision: Number(result.revision), updatedAt: result.updated_at || new Date().toISOString() };
        localStorage.setItem(key, JSON.stringify(conflict));
      }
      await resolveConflictRecord(userId, conflict, "local");
      if (activeUserId !== userId) throw new Error("تغير الحساب بعد إغلاق سجل التعارض؛ أعد فتح الحساب لإكمال المزامنة.");
      applyCloudState(conflict.localPayload);
      setMeta(userId, {
        initialized: true,
        revision: Number(conflict.pendingResolution.revision),
        lastSuccessAt: conflict.pendingResolution.updatedAt
      }, syncGeneration);
      localStorage.removeItem(key);
      await finishSync(userId, conflict.localPayload, conflict.pendingResolution.updatedAt);
      return getStatus();
    }
    throw new Error("خيار معالجة التعارض غير معروف.");
  }

  function getConflict() {
    currentSession().then(session => {
      if (!session || !session.user || activeUserId !== session.user.id) return;
      const raw = localStorage.getItem(userKey(CONFLICT_PREFIX, session.user.id));
      if (!raw) return;
      try {
        const conflict = JSON.parse(raw);
        emitStatus({ state: "يوجد تعارض يحتاج مراجعة", conflict, pending: true });
      } catch (_) {}
    }).catch(() => {});
  }

  async function invokeDriveBackup(action, payload = {}) {
    const session = await currentSession();
    if (!session?.user) throw new Error("سجّل الدخول أولاً.");
    const userId = String(session.user.id);
    if (activeUserId !== userId) throw new Error("تغير الحساب؛ أعد فتح شاشة النسخ الاحتياطي.");
    if (navigator.onLine === false) throw new Error("يلزم الاتصال بالإنترنت للوصول إلى Google Drive.");
    const { data, error } = await getClient().functions.invoke("moalem-drive-backup", {
      body: { action, ...payload }
    });
    if (error) {
      let detail = "";
      try {
        const response = error.context;
        if (response && typeof response.json === "function") {
          const body = await response.json();
          detail = String(body?.error || "");
        }
      } catch (_) {}
      const messages = {
        drive_not_connected: "لم يتم ربط Google Drive بهذا الحساب.",
        google_authorization_expired: "انتهى تفويض Google Drive؛ أعد الربط.",
        google_drive_access_denied: "رفض Google الوصول إلى ملف النسخة.",
        backup_integrity_check_failed: "فشل التحقق من سلامة ملف النسخة؛ لم تُستعد البيانات."
      };
      throw new Error(messages[detail] || "تعذر تنفيذ عملية Google Drive.");
    }
    if (!data || data.ok !== true) throw new Error("لم يؤكد الخادم عملية Google Drive.");
    return data;
  }

  async function handleDriveAuthorizationCode(code) {
    const authorizationCode = String(code || "").trim();
    if (!authorizationCode) throw new Error("لم يصل رمز تفويض Google Drive.");
    const result = await invokeDriveBackup("connect", { authorizationCode });
    window.dispatchEvent(new CustomEvent("moalem-drive-status", { detail: { connected: true } }));
    return result;
  }

  function handleDriveAuthorizationError(message) {
    window.dispatchEvent(new CustomEvent("moalem-drive-error", {
      detail: { message: String(message || "تعذر تفويض Google Drive.") }
    }));
  }

  async function getDriveBackupStatus() {
    return invokeDriveBackup("status");
  }

  async function uploadDriveBackup(encryptedEnvelope, backupType="manual") {
    return invokeDriveBackup("backup", { encryptedEnvelope: String(encryptedEnvelope || ""), backupType: String(backupType || "manual") });
  }

  async function downloadDriveBackup(backupId) {
    return invokeDriveBackup("restore", { backupId: String(backupId || "") });
  }

  async function disconnectDriveBackup() {
    const result = await invokeDriveBackup("disconnect");
    window.dispatchEvent(new CustomEvent("moalem-drive-status", { detail: { connected: false } }));
    return result;
  }

  function init() {
    const auth = getClient().auth;
    auth.onAuthStateChange((event, session) => {
      setTimeout(() => {
        let recovering = false;
        try { recovering = sessionStorage.getItem("moalem_password_recovery") === "1"; } catch (_) {}
        if (recovering && event === "SIGNED_IN") window.dispatchEvent(new CustomEvent("moalem-password-recovery"));
        else window.dispatchEvent(new CustomEvent("moalem-auth-state", { detail: { event, session } }));
        if ((event === "SIGNED_IN" || event === "INITIAL_SESSION") && session && session.user) getConflict();
        if (event === "SIGNED_OUT") { setActiveUserId(null); emitStatus({ state: "غير متصل", pending: false, conflict: null, lastError: "" }); }
      }, 0);
    });

    window.addEventListener("offline", () => {
      if (syncTimer) clearTimeout(syncTimer);
      syncTimer = null;
      clearSyncRetry(false);
      const hasPending = !!activeUserId && localStorage.getItem(userKey(PENDING_PREFIX, activeUserId)) === "1";
      emitStatus({
        state: "غير متصل بالإنترنت — البيانات محفوظة على الجهاز",
        pending: hasPending,
        lastError: hasPending ? "توجد تغييرات محلية ستتم مزامنتها تلقائياً عند عودة الاتصال." : ""
      });
    });
    window.addEventListener("online", () => {
      clearSyncRetry(true);
      if (activeUserId) {
        const hasPending = localStorage.getItem(userKey(PENDING_PREFIX, activeUserId)) === "1";
        emitStatus({ state: "عاد الاتصال — جارٍ استئناف المزامنة", pending: hasPending, lastError: "" });
        syncNow();
      }
    });
    window.addEventListener("focus", () => syncNow());
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") syncNow();
    });
    setInterval(() => {
      if (document.visibilityState === "visible" && navigator.onLine !== false) syncNow();
    }, 60000);
  }

  window.MoalemCloud = {
    init,
    getClient,
    getSession: currentSession,
    setActiveUserId,
    refreshUser,
    signInWithGoogle,
    handleNativeGoogleToken,
    handleNativeGoogleError,
    signUp,
    signInWithPassword,
    resendSignupConfirmation,
    authErrorMessage,
    sendPasswordReset,
    updatePassword,
    signOut,
    handleNativeAuthCallback,
    consumeNativeCallback,
    syncNow,
    markPending,
    getStatus,
    getConflict,
    resolveConflict,
    queueCurriculumFileDeletion,
    ensureCurriculumFile,
    handleDriveAuthorizationCode,
    handleDriveAuthorizationError,
    getDriveBackupStatus,
    uploadDriveBackup,
    downloadDriveBackup,
    disconnectDriveBackup
  };

  try { init(); } catch (error) {
    emitStatus({ state: "تعذر تهيئة الاتصال", lastError: error.message });
  }
})();