package com.alkadisiya.moalem;

import android.Manifest;
import androidx.fragment.app.FragmentActivity;
import androidx.biometric.BiometricPrompt;
import androidx.biometric.BiometricManager;
import androidx.core.content.ContextCompat;
import android.os.CancellationSignal;
import android.os.Handler;
import android.os.Looper;
import android.content.Context;
import android.content.ContentValues;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.print.PrintDocumentAdapter;
import android.print.PrintManager;
import android.provider.Settings;
import android.provider.MediaStore;
import android.speech.RecognizerIntent;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import android.util.Log;
import android.widget.Toast;
import androidx.credentials.Credential;
import androidx.credentials.ClearCredentialStateRequest;
import androidx.credentials.CredentialManager;
import androidx.credentials.CredentialManagerCallback;
import androidx.credentials.CustomCredential;
import androidx.credentials.GetCredentialRequest;
import androidx.credentials.GetCredentialResponse;
import androidx.credentials.exceptions.GetCredentialException;
import androidx.credentials.exceptions.ClearCredentialException;
import androidx.credentials.exceptions.NoCredentialException;
import com.google.android.libraries.identity.googleid.GetGoogleIdOption;
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption;
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential;
import com.google.android.gms.auth.api.identity.AuthorizationRequest;
import com.google.android.gms.auth.api.identity.AuthorizationResult;
import com.google.android.gms.auth.api.identity.Identity;
import com.google.android.gms.common.api.Scope;
import java.util.Collections;
import org.json.JSONObject;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayOutputStream;
import java.io.PrintWriter;
import java.io.StringWriter;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.Locale;
import java.util.concurrent.Executor;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;
import javax.xml.parsers.DocumentBuilderFactory;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import org.w3c.dom.Document;
import org.w3c.dom.Element;
import org.w3c.dom.NodeList;
import java.io.ByteArrayInputStream;

public class MainActivity extends FragmentActivity {
    private static final int FILE_CHOOSER_REQUEST = 901;
    private static final int BACKUP_CREATE_REQUEST = 903;
    private static final int SPREADSHEET_PICK_REQUEST = 904;
    private static final int VOICE_NOTE_REQUEST = 905;
    private static final int DOCUMENT_CREATE_REQUEST = 906;
    private static final int DRIVE_AUTH_REQUEST = 907;
    private static final String GOOGLE_DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.file";
    private static final String SECRET_KEY_ALIAS = "moalem_manager_private_key";
    private static final String SECRET_PREFS = "moalem_manager_private_values";
    private static final String GOOGLE_WEB_CLIENT_ID = "130736194566-6jhl6jtc1p9cb6159gl6g84c998pi2sf.apps.googleusercontent.com";
    private static final String GOOGLE_AUTH_TAG = "MoalemGoogleAuth";
    private WebView webView;
    private boolean hasResumedOnce = false;
    private boolean appWentToBackground = false;
    private boolean biometricPromptActive = false;
    private boolean initialLockCheckDone = false;
    private volatile long biometricPinRecoveryUntilMs = 0L;
    private volatile long pinManagementAuthorizedUntilMs = 0L;
    private ValueCallback<Uri[]> filePathCallback;
    private String pendingFileContent;
    private byte[] pendingDocumentBytes;
    private String pendingDocumentMimeType;
    private volatile String pendingOAuthCallback;
    private static final String GOOGLE_DIAGNOSTICS_PREFS = "moalem_google_auth_diagnostics";
    private volatile long googleAuthStartedAtMs = 0L;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        installCrashDiagnostics();
        showPreviousCrashIfAny();
        pendingOAuthCallback = validatedOAuthCallback(getIntent());
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 902);
        }
        webView = new WebView(this);
        setContentView(webView);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setAllowContentAccess(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setMediaPlaybackRequiresUserGesture(true);

        webView.addJavascriptInterface(new AppBridge(), "Android");
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                if (!initialLockCheckDone && "file:///android_asset/index.html".equals(url)) {
                    initialLockCheckDone = true;
                    if (isAppLockEnabled()) authenticateAppLock();
                }
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if ("file".equals(uri.getScheme()) && uri.toString().startsWith("file:///android_asset/")) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, uri)); }
                catch (Exception ignored) { }
                return true;
            }
        });
        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onConsoleMessage(android.webkit.ConsoleMessage message) {
                Log.i("MoalemWebView", "[JS] " + message.message()
                    + " -- " + message.sourceId() + ":" + message.lineNumber());
                return true;
            }

            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (filePathCallback != null) filePathCallback.onReceiveValue(null);
                filePathCallback = callback;
                Intent chooser = params.createIntent();
                try { startActivityForResult(chooser, FILE_CHOOSER_REQUEST); }
                catch (Exception error) { filePathCallback = null; return false; }
                return true;
            }
        });
        webView.loadUrl("file:///android_asset/index.html");
    }



    @Override
    protected void onPause() {
        // BiometricPrompt may temporarily pause the host Activity; do not queue a second prompt.
        if (hasResumedOnce && !isChangingConfigurations() && !biometricPromptActive) appWentToBackground = true;
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (!hasResumedOnce) { hasResumedOnce = true; return; }
        if (appWentToBackground) {
            appWentToBackground = false;
            if (isAppLockEnabled()) authenticateAppLock();
        }
    }

    private boolean isAppLockEnabled() {
        return getSharedPreferences(SECRET_PREFS, MODE_PRIVATE).getBoolean("app_lock_enabled", false);
    }

    private void notifyPinRequired() {
        runOnUiThread(() -> {
            if (webView != null) webView.evaluateJavascript("window.MoalemAppLock&&window.MoalemAppLock.requirePin()", null);
        });
    }

    private void authenticateAppLock() {
        if (biometricPromptActive) return;
        int biometricStatus = BiometricManager.from(this).canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_WEAK);
        if (biometricStatus != BiometricManager.BIOMETRIC_SUCCESS) {
            notifyPinRequired();
            return;
        }
        Executor executor = ContextCompat.getMainExecutor(this);
        BiometricPrompt prompt = new BiometricPrompt(this, executor, new BiometricPrompt.AuthenticationCallback() {
            @Override public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult result) {
                biometricPromptActive = false;
                long authorizationUntil = System.currentTimeMillis() + 120_000L;
                pinManagementAuthorizedUntilMs = authorizationUntil;
                if (!hasStoredAppLockPin()) biometricPinRecoveryUntilMs = authorizationUntil;
                runOnUiThread(() -> { if (webView != null) webView.evaluateJavascript("window.MoalemAppLock&&window.MoalemAppLock.unlock()", null); });
            }
            @Override public void onAuthenticationError(int errorCode, CharSequence errString) {
                biometricPromptActive = false;
                notifyPinRequired();
            }
        });
        BiometricPrompt.PromptInfo info = new BiometricPrompt.PromptInfo.Builder()
                .setTitle("قفل مساعد المعلم")
                .setSubtitle("استخدم بصمة الجهاز أو رمز PIN الاحتياطي")
                .setNegativeButtonText("استخدام رمز PIN")
                .setAllowedAuthenticators(BiometricManager.Authenticators.BIOMETRIC_WEAK)
                .build();
        biometricPromptActive = true;
        prompt.authenticate(info);
    }

    private void installCrashDiagnostics() {
        final Thread.UncaughtExceptionHandler previous = Thread.getDefaultUncaughtExceptionHandler();
        Thread.setDefaultUncaughtExceptionHandler((thread, error) -> {
            try {
                StringWriter writer = new StringWriter();
                error.printStackTrace(new PrintWriter(writer));
                getSharedPreferences("moalem_crash_diagnostics", MODE_PRIVATE)
                        .edit()
                        .putString("last_exception", error.getClass().getName() + ": " + String.valueOf(error.getMessage()))
                        .putString("last_stack", writer.toString())
                        .putLong("last_time", System.currentTimeMillis())
                        .apply();
                Log.e("MoalemCrash", "Uncaught application exception on thread " + thread.getName(), error);
            } catch (Throwable ignored) { }
            if (previous != null) previous.uncaughtException(thread, error);
        });
    }

    private void showPreviousCrashIfAny() {
        android.content.SharedPreferences prefs = getSharedPreferences("moalem_crash_diagnostics", MODE_PRIVATE);
        String message = prefs.getString("last_exception", null);
        if (message != null && !message.isEmpty()) {
            Toast.makeText(this, "تشخيص التوقف السابق: " + message, Toast.LENGTH_LONG).show();
            Log.e("MoalemCrash", "Previous crash: " + message + "\\n" + prefs.getString("last_stack", ""));
            // Keep the diagnostic until the user explicitly decides to clear app data.

        }
    }

    private void reportNativeGoogleProgress(String message) {
        if (message == null || message.trim().isEmpty()) return;
        String script = "window.dispatchEvent(new CustomEvent('moalem-google-auth-progress',{detail:{message:"
                + JSONObject.quote(message) + "}}));";
        runOnUiThread(() -> {
            if (webView != null) webView.evaluateJavascript(script, null);
        });
    }

    private void recordGoogleAuthDiagnostic(String stage, String detail, Throwable error) {
        try {
            if ("START".equals(stage)) {
                reportNativeGoogleProgress("جارٍ تجهيز تسجيل الدخول بواسطة Google...");
            } else if ("REQUEST".equals(stage)) {
                reportNativeGoogleProgress(detail != null && detail.contains("authorizedOnly=true")
                        ? "جارٍ البحث عن حساب Google محفوظ..."
                        : "جارٍ البحث عن حسابات Google المتاحة...");
            } else if ("FALLBACK_REQUEST".equals(stage)) {
                reportNativeGoogleProgress("جارٍ فتح اختيار حساب Google...");
            } else if ("CREDENTIAL_RESULT".equals(stage) || "FALLBACK_RESULT".equals(stage)) {
                reportNativeGoogleProgress("تم اختيار الحساب، جارٍ قراءة بياناته...");
            } else if ("TOKEN_RECEIVED".equals(stage)) {
                reportNativeGoogleProgress("تم استلام الحساب، جارٍ تأكيده مع الخادم...");
            }
            StringBuilder entry = new StringBuilder();
            entry.append(new java.util.Date()).append(" | ").append(stage);
            long elapsedMs = googleAuthStartedAtMs > 0L ? System.currentTimeMillis() - googleAuthStartedAtMs : -1L;
            if (elapsedMs >= 0L) entry.append(" | elapsed=").append(elapsedMs).append("ms");
            if (detail != null && !detail.trim().isEmpty()) entry.append(" | ").append(detail);
            if (error != null) {
                entry.append(" | ").append(error.getClass().getName());
                if (error.getMessage() != null) entry.append(": ").append(error.getMessage());
            }
            SharedPreferences prefs = getSharedPreferences(GOOGLE_DIAGNOSTICS_PREFS, MODE_PRIVATE);
            String previous = prefs.getString("log", "");
            String combined = previous.isEmpty() ? entry.toString() : previous + "\n" + entry;
            String[] lines = combined.split("\\n");
            StringBuilder limited = new StringBuilder();
            for (int i = Math.max(0, lines.length - 30); i < lines.length; i++) {
                if (limited.length() > 0) limited.append("\n");
                limited.append(lines[i]);
            }
            prefs.edit().putString("log", limited.toString()).apply();
            Log.i(GOOGLE_AUTH_TAG, entry.toString(), error);
        } catch (Throwable ignored) { }
    }

    private boolean hasStoredAppLockPin() {
        try {
            String saved = readEncryptedSecret("app_lock_pin");
            return saved != null && saved.matches("[0-9]{6}");
        } catch (Exception ignored) {
            return false;
        }
    }

    private void beginGoogleDriveAuthorization() {
        try {
            AuthorizationRequest request = AuthorizationRequest.builder()
                    .requestOfflineAccess(GOOGLE_WEB_CLIENT_ID, true)
                    .setRequestedScopes(Collections.singletonList(new Scope(GOOGLE_DRIVE_SCOPE)))
                    .build();
            Identity.getAuthorizationClient(this).authorize(request)
                    .addOnSuccessListener(result -> handleGoogleDriveAuthorizationResult(result))
                    .addOnFailureListener(error -> reportGoogleDriveAuthorizationError(
                            "تعذر طلب صلاحية Google Drive: " + error.getClass().getSimpleName()));
        } catch (Throwable error) {
            reportGoogleDriveAuthorizationError("تعذر بدء تفويض Google Drive: " + error.getClass().getSimpleName());
        }
    }

    private void handleGoogleDriveAuthorizationResult(AuthorizationResult result) {
        if (result == null) {
            reportGoogleDriveAuthorizationError("لم تصل نتيجة تفويض Google Drive.");
            return;
        }
        if (result.hasResolution()) {
            try {
                startIntentSenderForResult(
                        result.getPendingIntent().getIntentSender(),
                        DRIVE_AUTH_REQUEST, null, 0, 0, 0, null);
            } catch (android.content.IntentSender.SendIntentException error) {
                reportGoogleDriveAuthorizationError("تعذر فتح نافذة صلاحية Google Drive.");
            }
            return;
        }
        String code = result.getServerAuthCode();
        if (code == null || code.trim().isEmpty()) {
            reportGoogleDriveAuthorizationError("لم يُرجع Google رمز التفويض للخادم.");
            return;
        }
        String script = "window.MoalemCloud&&window.MoalemCloud.handleDriveAuthorizationCode("
                + JSONObject.quote(code) + ").catch(function(e){window.MoalemCloud.handleDriveAuthorizationError(e&&e.message||'تعذر ربط Google Drive.');});";
        runOnUiThread(() -> { if (webView != null) webView.evaluateJavascript(script, null); });
    }

    private void reportGoogleDriveAuthorizationError(String message) {
        String safeMessage = message == null || message.trim().isEmpty()
                ? "تعذر تفويض Google Drive." : message;
        String script = "window.MoalemCloud&&window.MoalemCloud.handleDriveAuthorizationError("
                + JSONObject.quote(safeMessage) + ");";
        runOnUiThread(() -> {
            Toast.makeText(MainActivity.this, safeMessage, Toast.LENGTH_LONG).show();
            if (webView != null) webView.evaluateJavascript(script, null);
        });
    }

    private void beginNativeGoogleSignIn(boolean forceAccountSelection) {
        try {
            googleAuthStartedAtMs = System.currentTimeMillis();
            recordGoogleAuthDiagnostic("START", "Google sign-in requested; forceAccountSelection=" + forceAccountSelection, null);
            Log.i(GOOGLE_AUTH_TAG, "Google sign-in requested; forceAccountSelection=" + forceAccountSelection);
            CredentialManager manager = CredentialManager.create(getApplicationContext());
            // Account switching must include every Google account on the device,
            // not only accounts that previously authorized this app.
            requestGoogleCredential(manager, !forceAccountSelection);
        } catch (Throwable error) {
            Log.e(GOOGLE_AUTH_TAG, "Unable to initialize Credential Manager", error);
            reportNativeGoogleError("تعذر تشغيل تسجيل Google: " + error.getClass().getSimpleName()
                    + (error.getMessage() == null ? "" : " — " + error.getMessage()));
        }
    }

    private void requestGoogleCredential(CredentialManager manager, boolean authorizedOnly) {
        try {
            recordGoogleAuthDiagnostic("REQUEST", "GetGoogleIdOption authorizedOnly=" + authorizedOnly, null);
            Log.i(GOOGLE_AUTH_TAG, "Building Google credential request; authorizedOnly=" + authorizedOnly);
            GetGoogleIdOption option = new GetGoogleIdOption.Builder()
                    .setFilterByAuthorizedAccounts(authorizedOnly)
                    .setServerClientId(GOOGLE_WEB_CLIENT_ID)
                    .build();
            GetCredentialRequest request = new GetCredentialRequest.Builder()
                    .addCredentialOption(option)
                    .build();
            Handler mainHandler = new Handler(Looper.getMainLooper());
            manager.getCredentialAsync(
                    this,
                    request,
                    new CancellationSignal(),
                    command -> mainHandler.post(command),
                    new CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
                        @Override
                        public void onResult(GetCredentialResponse result) {
                            recordGoogleAuthDiagnostic("CREDENTIAL_RESULT", "Credential Manager returned a result", null);
                            try {
                                handleGoogleCredential(result);
                            } catch (Throwable failure) {
                                Log.e(GOOGLE_AUTH_TAG, "Credential result handling failed", failure);
                                reportNativeGoogleError("تعذر معالجة حساب Google: " + failure.getClass().getSimpleName());
                            }
                        }

                        @Override
                        public void onError(GetCredentialException error) {
                            recordGoogleAuthDiagnostic("CREDENTIAL_ERROR", error.getClass().getSimpleName(), error);
                            try {
                                if (authorizedOnly && error instanceof NoCredentialException) {
                                    Log.i(GOOGLE_AUTH_TAG, "No authorized account; retrying with all Google accounts");
                                    requestGoogleCredential(manager, false);
                                    return;
                                }
                                if (!authorizedOnly && error instanceof NoCredentialException) {
                                    Log.i(GOOGLE_AUTH_TAG, "No Google ID credential from account chooser; trying explicit Google sign-in flow");
                                    requestGoogleButtonCredential(manager);
                                    return;
                                }
                                Log.e(GOOGLE_AUTH_TAG, "Credential Manager returned an error", error);
                                reportNativeGoogleError(error instanceof NoCredentialException
                                        ? "لم يُعثر على حساب Google مسجل على هذا الجهاز."
                                        : error.getClass().getSimpleName() + (error.getMessage() == null ? "" : ": " + error.getMessage()));
                            } catch (Throwable failure) {
                                Log.e(GOOGLE_AUTH_TAG, "Credential error callback failed", failure);
                                reportNativeGoogleError("تعذر إكمال نافذة Google: " + failure.getClass().getSimpleName());
                            }
                        }
                    });
        } catch (Throwable error) {
            Log.e(GOOGLE_AUTH_TAG, "Credential request failed before callback", error);
            reportNativeGoogleError("تعذر فتح نافذة حساب Google: " + error.getClass().getSimpleName()
                    + (error.getMessage() == null ? "" : " — " + error.getMessage()));
        }
    }

    private void requestGoogleButtonCredential(CredentialManager manager) {
        try {
            recordGoogleAuthDiagnostic("FALLBACK_REQUEST", "GetSignInWithGoogleOption", null);
            Log.i(GOOGLE_AUTH_TAG, "Building explicit Sign in with Google request");
            GetSignInWithGoogleOption option =
                    new GetSignInWithGoogleOption.Builder(GOOGLE_WEB_CLIENT_ID).build();
            GetCredentialRequest request = new GetCredentialRequest.Builder()
                    .addCredentialOption(option)
                    .build();
            Handler mainHandler = new Handler(Looper.getMainLooper());
            manager.getCredentialAsync(
                    this,
                    request,
                    new CancellationSignal(),
                    command -> mainHandler.post(command),
                    new CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
                        @Override
                        public void onResult(GetCredentialResponse result) {
                            recordGoogleAuthDiagnostic("FALLBACK_RESULT", "Explicit Google credential returned", null);
                            try {
                                handleGoogleCredential(result);
                            } catch (Throwable failure) {
                                Log.e(GOOGLE_AUTH_TAG, "Explicit Google sign-in result handling failed", failure);
                                reportNativeGoogleError("تعذرت معالجة نتيجة تسجيل Google: " + failure.getClass().getSimpleName());
                            }
                        }

                        @Override
                        public void onError(GetCredentialException error) {
                            recordGoogleAuthDiagnostic("FALLBACK_ERROR", error.getClass().getSimpleName(), error);
                            Log.e(GOOGLE_AUTH_TAG, "Explicit Google sign-in flow failed", error);
                            reportNativeGoogleError("تعذر تسجيل الدخول بواسطة Google: "
                                    + error.getClass().getSimpleName()
                                    + (error.getMessage() == null ? "" : " — " + error.getMessage()));
                        }
                    });
        } catch (Throwable error) {
            Log.e(GOOGLE_AUTH_TAG, "Unable to start explicit Google sign-in flow", error);
            reportNativeGoogleError("تعذر فتح تسجيل Google المباشر: " + error.getClass().getSimpleName()
                    + (error.getMessage() == null ? "" : " — " + error.getMessage()));
        }
    }

    private void handleGoogleCredential(GetCredentialResponse response) {
        try {
            Credential credential = response.getCredential();
            if (!(credential instanceof CustomCredential)
                    || !GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL.equals(credential.getType())) {
                reportNativeGoogleError("نوع بيانات حساب Google المستلم غير مدعوم.");
                return;
            }
            GoogleIdTokenCredential googleCredential = GoogleIdTokenCredential.createFrom(
                    ((CustomCredential) credential).getData());
            recordGoogleAuthDiagnostic("TOKEN_CREDENTIAL", "Google ID credential parsed", null);
            String idToken = googleCredential.getIdToken();
            if (idToken == null || idToken.trim().isEmpty()) {
                reportNativeGoogleError("لم يُرجع Google رمز تحقق صالحاً.");
                return;
            }
            recordGoogleAuthDiagnostic("TOKEN_RECEIVED", "Google ID token received; length=" + idToken.length(), null);
            reportNativeGoogleToken(idToken);
        } catch (Throwable error) {
            Log.e(GOOGLE_AUTH_TAG, "Google ID token extraction failed", error);
            reportNativeGoogleError("تعذر قراءة حساب Google: " + error.getClass().getSimpleName()
                    + (error.getMessage() == null ? "" : " — " + error.getMessage()));
        }
    }

    private void reportNativeGoogleToken(String token) {
        String script = "window.MoalemCloud&&window.MoalemCloud.handleNativeGoogleToken("
                + JSONObject.quote(token) + ").catch(function(e){window.MoalemCloud.handleNativeGoogleError(e&&e.message||'تعذر إكمال تسجيل الدخول بحساب Google.');});";
        runOnUiThread(() -> {
            if (webView != null) webView.evaluateJavascript(script, null);
        });
    }

    private void reportGoogleCredentialStateCleared(boolean success, String message) {
        String script = "window.dispatchEvent(new CustomEvent('moalem-google-credential-state-cleared', {detail:{success:"
                + success + ",message:" + JSONObject.quote(message == null ? "" : message) + "}}));";
        runOnUiThread(() -> {
            if (webView != null) webView.evaluateJavascript(script, null);
        });
    }

    private void reportNativeGoogleError(String message) {
        String safeMessage = message == null || message.trim().isEmpty()
                ? "تعذر تسجيل الدخول بحساب Google." : message;
        String script = "window.MoalemCloud&&window.MoalemCloud.handleNativeGoogleError("
                + JSONObject.quote(safeMessage) + ");";
        runOnUiThread(() -> {
            Toast.makeText(MainActivity.this, safeMessage, Toast.LENGTH_LONG).show();
            if (webView != null) webView.evaluateJavascript(script, null);
        });
    }

    private String validatedOAuthCallback(Intent intent) {
        if (intent == null || intent.getData() == null) return null;
        Uri uri = intent.getData();
        if (!"com.alkadisiya.moalem".equals(uri.getScheme())
                || !"auth".equals(uri.getHost())
                || !"/callback".equals(uri.getPath())) return null;
        return uri.toString();
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        String callback = validatedOAuthCallback(intent);
        if (callback == null) return;
        pendingOAuthCallback = callback;
        if (webView != null) {
            webView.post(() -> webView.evaluateJavascript(
                    "if(window.MoalemCloud&&window.MoalemCloud.consumeNativeCallback){window.MoalemCloud.consumeNativeCallback();}",
                    null));
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == DRIVE_AUTH_REQUEST) {
            if (resultCode != RESULT_OK || data == null) {
                reportGoogleDriveAuthorizationError("أُلغي تفويض Google Drive.");
                return;
            }
            try {
                AuthorizationResult authorizationResult =
                        Identity.getAuthorizationClient(this).getAuthorizationResultFromIntent(data);
                handleGoogleDriveAuthorizationResult(authorizationResult);
            } catch (Exception error) {
                reportGoogleDriveAuthorizationError("تعذر قراءة نتيجة تفويض Google Drive: " + error.getClass().getSimpleName());
            }
            return;
        }
        if (requestCode == BACKUP_CREATE_REQUEST) {
            boolean saved = false;
            if (resultCode == RESULT_OK && data != null && data.getData() != null && pendingFileContent != null) {
                try (OutputStream output = getContentResolver().openOutputStream(data.getData())) {
                    if (output == null) throw new IllegalStateException("No output stream");
                    output.write(pendingFileContent.getBytes(StandardCharsets.UTF_8));
                    saved = true;
                    Toast.makeText(this, "تم حفظ ملف النسخة الاحتياطية", Toast.LENGTH_LONG).show();
                } catch (Exception error) {
                    Toast.makeText(this, "تعذر حفظ النسخة", Toast.LENGTH_LONG).show();
                }
            }
            pendingFileContent = null;
            reportBackupSave(saved);
            return;
        }
        if (requestCode == DOCUMENT_CREATE_REQUEST) {
            boolean saved = false;
            if (resultCode == RESULT_OK && data != null && data.getData() != null && pendingDocumentBytes != null) {
                try (OutputStream output = getContentResolver().openOutputStream(data.getData())) {
                    if (output == null) throw new IllegalStateException("No output stream");
                    output.write(pendingDocumentBytes);
                    saved = true;
                    Toast.makeText(this, "تم حفظ ملف التقرير", Toast.LENGTH_LONG).show();
                } catch (Exception error) {
                    Toast.makeText(this, "تعذر حفظ ملف التقرير", Toast.LENGTH_LONG).show();
                }
            }
            pendingDocumentBytes = null;
            pendingDocumentMimeType = null;
            reportDocumentSave(saved);
            return;
        }
        if (requestCode == SPREADSHEET_PICK_REQUEST) {
            if (resultCode == RESULT_OK && data != null && data.getData() != null) {
                try { reportSpreadsheetImport(readSpreadsheet(data.getData()), null); }
                catch (Exception error) { reportSpreadsheetImport("", "تعذر قراءة ملف Excel أو CSV"); }
            }
            return;
        }
        if (requestCode == VOICE_NOTE_REQUEST) {
            if (resultCode == RESULT_OK && data != null) {
                ArrayList<String> matches = data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
                reportVoiceNote(matches != null && !matches.isEmpty() ? matches.get(0) : "", null);
            } else reportVoiceNote("", "تم إلغاء الإملاء الصوتي");
            return;
        }
        if (requestCode != FILE_CHOOSER_REQUEST || filePathCallback == null) return;
        Uri[] result = WebChromeClient.FileChooserParams.parseResult(resultCode, data);
        filePathCallback.onReceiveValue(result);
        filePathCallback = null;
    }

    @Override
    public void onBackPressed() {
        if (webView.canGoBack()) webView.goBack(); else super.onBackPressed();
    }

    private class AppBridge {
        @JavascriptInterface
        public String getLastCrashDiagnostic() {
            StringBuilder diagnostic = new StringBuilder();
            android.content.SharedPreferences prefs = getSharedPreferences("moalem_crash_diagnostics", MODE_PRIVATE);
            String exception = prefs.getString("last_exception", "");
            String stack = prefs.getString("last_stack", "");
            long time = prefs.getLong("last_time", 0L);
            if (!exception.isEmpty() || !stack.isEmpty()) {
                diagnostic.append("Java exception: ").append(exception).append("\n");
                if (time > 0) diagnostic.append("Time: ").append(new java.util.Date(time)).append("\n");
                diagnostic.append(stack);
                return diagnostic.toString();
            }
            if (Build.VERSION.SDK_INT >= 30) {
                try {
                    android.app.ActivityManager activityManager =
                            (android.app.ActivityManager) getSystemService(ACTIVITY_SERVICE);
                    if (activityManager != null) {
                        java.util.List<android.app.ApplicationExitInfo> exits =
                                activityManager.getHistoricalProcessExitReasons(getPackageName(), 0, 5);
                        if (exits != null && !exits.isEmpty()) {
                            android.app.ApplicationExitInfo exit = exits.get(0);
                            diagnostic.append("Android previous process exit\n")
                                    .append("Reason code: ").append(exit.getReason()).append("\n")
                                    .append("Time: ").append(new java.util.Date(exit.getTimestamp())).append("\n");
                            String description = exit.getDescription();
                            if (description != null && !description.isEmpty()) {
                                diagnostic.append("Description: ").append(description).append("\n");
                            }
                            diagnostic.append("Note: Android exit history is not a full native stack trace.");
                            return diagnostic.toString();
                        }
                    }
                } catch (Throwable error) {
                    Log.w("MoalemCrash", "Could not read Android process exit history", error);
                }
            }
            return "";
        }

        @JavascriptInterface
        public void logGoogleAuthDiagnostic(String detail) {
            recordGoogleAuthDiagnostic("WEB_AUTH", detail, null);
        }

        @JavascriptInterface
        public synchronized String getGoogleAuthDiagnostic() {
            return getSharedPreferences(GOOGLE_DIAGNOSTICS_PREFS, MODE_PRIVATE).getString("log", "");
        }

        @JavascriptInterface
        public synchronized String consumeOAuthCallback() {
            String value = pendingOAuthCallback;
            pendingOAuthCallback = null;
            return value == null ? "" : value;
        }

        @JavascriptInterface
        public void printPage() {
            runOnUiThread(() -> {
                PrintManager printManager = (PrintManager) getSystemService(Context.PRINT_SERVICE);
                PrintDocumentAdapter adapter = webView.createPrintDocumentAdapter("مساعد المعلم");
                printManager.print("مساعد المعلم", adapter, null);
            });
        }

        @JavascriptInterface
        public void openAppSettings() {
            Intent intent = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                    Uri.parse("package:" + getPackageName()));
            startActivity(intent);
        }

        @JavascriptInterface
        public void authorizeGoogleDrive() {
            runOnUiThread(() -> beginGoogleDriveAuthorization());
        }

        @JavascriptInterface
        public void signInWithGoogle(boolean forceAccountSelection) {
            try {
                runOnUiThread(() -> {
                    try {
                        beginNativeGoogleSignIn(forceAccountSelection);
                    } catch (Throwable error) {
                        Log.e(GOOGLE_AUTH_TAG, "Unhandled Google sign-in bridge failure", error);
                        reportNativeGoogleError("تعذر بدء تسجيل Google: " + error.getClass().getSimpleName());
                    }
                });
            } catch (Throwable error) {
                Log.e(GOOGLE_AUTH_TAG, "Google JavaScript bridge invocation failed", error);
                reportNativeGoogleError("تعذر الاتصال بمكوّن Google داخل التطبيق.");
            }
        }

        @JavascriptInterface
        public void clearGoogleCredentialState() {
            try {
                runOnUiThread(() -> {
                    try {
                        CredentialManager manager = CredentialManager.create(getApplicationContext());
                        Handler mainHandler = new Handler(Looper.getMainLooper());
                        manager.clearCredentialStateAsync(
                                new ClearCredentialStateRequest(),
                                new CancellationSignal(),
                                command -> mainHandler.post(command),
                                new CredentialManagerCallback<Void, ClearCredentialException>() {
                                    @Override
                                    public void onResult(Void result) {
                                        reportGoogleCredentialStateCleared(true, "");
                                    }

                                    @Override
                                    public void onError(ClearCredentialException error) {
                                        Log.w(GOOGLE_AUTH_TAG, "Unable to clear Google credential provider state", error);
                                        reportGoogleCredentialStateCleared(false,
                                                error.getMessage() == null ? error.getClass().getSimpleName() : error.getMessage());
                                    }
                                });
                    } catch (Throwable error) {
                        Log.w(GOOGLE_AUTH_TAG, "Google credential state clear failed", error);
                        reportGoogleCredentialStateCleared(false, error.getMessage());
                    }
                });
            } catch (Throwable error) {
                reportGoogleCredentialStateCleared(false, error.getMessage());
            }
        }

        @JavascriptInterface
        public void openExternal(String url) {
            runOnUiThread(() -> {
                try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); }
                catch (Exception ignored) { }
            });
        }

        @JavascriptInterface
        public void syncBellSchedule(String json) {
            BellScheduler.sync(MainActivity.this, json);
        }

        @JavascriptInterface
        public void saveImageToGallery(String dataUrl, String filename) {
            if (Build.VERSION.SDK_INT < 29) {
                reportGallerySave(false, "حفظ الصور المباشر يتطلب Android 10 أو أحدث.");
                return;
            }
            new Thread(() -> {
                Uri imageUri = null;
                try {
                    String encoded = dataUrl != null && dataUrl.contains(",") ? dataUrl.substring(dataUrl.indexOf(",") + 1) : "";
                    byte[] imageBytes = Base64.decode(encoded, Base64.DEFAULT);
                    if (imageBytes.length == 0) throw new IllegalArgumentException("الصورة فارغة");
                    ContentValues values = new ContentValues();
                    values.put(MediaStore.Images.Media.DISPLAY_NAME, filename == null || filename.trim().isEmpty() ? "moalem-page.png" : filename);
                    values.put(MediaStore.Images.Media.MIME_TYPE, "image/png");
                    values.put(MediaStore.Images.Media.RELATIVE_PATH, "Pictures/Moalem");
                    values.put(MediaStore.Images.Media.IS_PENDING, 1);
                    imageUri = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values);
                    if (imageUri == null) throw new IllegalStateException("تعذر إنشاء ملف الصورة");
                    try (OutputStream output = getContentResolver().openOutputStream(imageUri)) {
                        if (output == null) throw new IllegalStateException("تعذر فتح ملف الصورة");
                        output.write(imageBytes);
                    }
                    ContentValues ready = new ContentValues();
                    ready.put(MediaStore.Images.Media.IS_PENDING, 0);
                    getContentResolver().update(imageUri, ready, null, null);
                    reportGallerySave(true, null);
                } catch (Exception error) {
                    if (imageUri != null) getContentResolver().delete(imageUri, null, null);
                    reportGallerySave(false, error.getMessage());
                }
            }).start();
        }

        @JavascriptInterface
        public void saveTextFile(String filename, String content) {
            runOnUiThread(() -> {
                if (pendingFileContent != null) {
                    Toast.makeText(MainActivity.this,
                            "توجد عملية حفظ نسخة احتياطية قيد التنفيذ", Toast.LENGTH_LONG).show();
                    return;
                }
                try {
                    if (content == null || content.isEmpty()) {
                        throw new IllegalArgumentException("محتوى النسخة الاحتياطية فارغ");
                    }
                    byte[] contentBytes = content.getBytes(StandardCharsets.UTF_8);
                    if (contentBytes.length > 50 * 1024 * 1024) {
                        throw new IllegalArgumentException("حجم النسخة الاحتياطية يتجاوز 50 ميغابايت");
                    }
                    if (pendingFileContent != null) {
                        throw new IllegalStateException("توجد عملية حفظ نسخة احتياطية قيد التنفيذ");
                    }
                    pendingFileContent = content;
                    Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                    intent.addCategory(Intent.CATEGORY_OPENABLE);
                    intent.setType("application/json");
                    String safeFilename = filename == null || filename.trim().isEmpty()
                            ? "moalem-backup.json" : filename.trim();
                    intent.putExtra(Intent.EXTRA_TITLE, safeFilename);
                    startActivityForResult(intent, BACKUP_CREATE_REQUEST);
                } catch (Exception error) {
                    pendingFileContent = null;
                    reportBackupSave(false);
                    Toast.makeText(MainActivity.this,
                            error.getMessage() == null ? "تعذر فتح نافذة الحفظ" : error.getMessage(),
                            Toast.LENGTH_LONG).show();
                }
            });
        }

        @JavascriptInterface
        public void saveDocumentFile(String filename, String mimeType, String base64Content) {
            runOnUiThread(() -> {
                try {
                    String[] allowedTypes = {
                            "application/pdf",
                            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                            "image/png",
                            "image/jpeg",
                            "text/csv"
                    };
                    boolean allowed = false;
                    for (String allowedType : allowedTypes) {
                        if (allowedType.equals(mimeType)) { allowed = true; break; }
                    }
                    if (!allowed) throw new IllegalArgumentException("نوع ملف غير مدعوم");
                    byte[] decoded = Base64.decode(base64Content, Base64.DEFAULT);
                    if (decoded.length == 0 || decoded.length > 30 * 1024 * 1024) {
                        throw new IllegalArgumentException("حجم الملف غير صالح");
                    }
                    pendingDocumentBytes = decoded;
                    pendingDocumentMimeType = mimeType;
                    Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                    intent.addCategory(Intent.CATEGORY_OPENABLE);
                    intent.setType(mimeType);
                    intent.putExtra(Intent.EXTRA_TITLE, filename == null || filename.trim().isEmpty() ? "moalem-report" : filename);
                    startActivityForResult(intent, DOCUMENT_CREATE_REQUEST);
                } catch (Exception error) {
                    pendingDocumentBytes = null;
                    pendingDocumentMimeType = null;
                    reportDocumentSave(false);
                    Toast.makeText(MainActivity.this, "تعذر تجهيز ملف التقرير للحفظ", Toast.LENGTH_LONG).show();
                }
            });
        }

        @JavascriptInterface
        public void pickStudentSpreadsheet() {
            runOnUiThread(() -> {
                Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType("*/*");
                intent.putExtra(Intent.EXTRA_MIME_TYPES, new String[]{"text/csv","text/plain","application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});
                try { startActivityForResult(intent, SPREADSHEET_PICK_REQUEST); }
                catch (Exception error) { reportSpreadsheetImport("", "تعذر فتح نافذة اختيار الملف"); }
            });
        }

        @JavascriptInterface
        public boolean isAppLockEnabled() { return MainActivity.this.isAppLockEnabled(); }

        @JavascriptInterface
        public boolean hasAppLockPin() {
            String saved = readSecret("app_lock_pin");
            return saved != null && saved.matches("[0-9]{6}");
        }

        @JavascriptInterface
        public boolean setAppLockEnabled(boolean enabled) {
            boolean currentlyEnabled = isAppLockEnabled();
            if (enabled && !hasAppLockPin()) return false;
            if (currentlyEnabled && !enabled && System.currentTimeMillis() > pinManagementAuthorizedUntilMs) return false;
            getSharedPreferences(SECRET_PREFS, MODE_PRIVATE).edit().putBoolean("app_lock_enabled", enabled).apply();
            pinManagementAuthorizedUntilMs = 0L;
            return true;
        }

        @JavascriptInterface
        public boolean saveAppLockPin(String pin) {
            if (pin == null || !pin.matches("[0-9]{6}")) return false;
            if (isAppLockEnabled()) {
                long now = System.currentTimeMillis();
                if (!hasAppLockPin() && now > biometricPinRecoveryUntilMs) return false;
                if (hasAppLockPin() && now > pinManagementAuthorizedUntilMs) return false;
            }
            boolean saved = saveSecret("app_lock_pin", pin);
            if (saved) biometricPinRecoveryUntilMs = 0L;
            return saved;
        }

        @JavascriptInterface
        public boolean verifyAppLockPin(String pin) {
            if (pin == null || !pin.matches("[0-9]{6}")) return false;
            android.content.SharedPreferences prefs = getSharedPreferences(SECRET_PREFS, MODE_PRIVATE);
            long now = System.currentTimeMillis();
            long lockoutUntil = prefs.getLong("app_lock_pin_lockout_until", 0L);
            if (now < lockoutUntil) return false;
            if (lockoutUntil > 0L) prefs.edit().remove("app_lock_pin_lockout_until").putInt("app_lock_pin_failed_attempts", 0).apply();
            String saved = readSecret("app_lock_pin");
            boolean valid = !saved.isEmpty() && java.security.MessageDigest.isEqual(saved.getBytes(StandardCharsets.UTF_8), pin.getBytes(StandardCharsets.UTF_8));
            if (valid) {
                prefs.edit().remove("app_lock_pin_lockout_until")
                        .putInt("app_lock_pin_failed_attempts", 0)
                        .putInt("app_lock_pin_lockout_level", 0).apply();
                pinManagementAuthorizedUntilMs = now + 120_000L;
                return true;
            }
            int attempts = prefs.getInt("app_lock_pin_failed_attempts", 0) + 1;
            android.content.SharedPreferences.Editor editor = prefs.edit();
            if (attempts >= 5) {
                int level = Math.min(3, prefs.getInt("app_lock_pin_lockout_level", 0));
                long[] lockoutDurations = {30_000L, 60_000L, 300_000L, 900_000L};
                editor.putInt("app_lock_pin_failed_attempts", 0)
                        .putInt("app_lock_pin_lockout_level", Math.min(3, level + 1))
                        .putLong("app_lock_pin_lockout_until", now + lockoutDurations[level]);
            } else {
                editor.putInt("app_lock_pin_failed_attempts", attempts);
            }
            editor.apply();
            return false;
        }

        @JavascriptInterface
        public int getAppLockPinLockoutSeconds() {
            long remaining = getSharedPreferences(SECRET_PREFS, MODE_PRIVATE)
                    .getLong("app_lock_pin_lockout_until", 0L) - System.currentTimeMillis();
            return remaining > 0L ? (int) Math.ceil(remaining / 1000.0) : 0;
        }

        @JavascriptInterface
        public boolean saveSecret(String name, String value) {
            try { return saveEncryptedSecret(name, value); }
            catch (Exception error) { return false; }
        }

        @JavascriptInterface
        public String readSecret(String name) {
            try { return readEncryptedSecret(name); }
            catch (Exception error) { return ""; }
        }

        @JavascriptInterface
        public void removeSecret(String name) {
            getSharedPreferences(SECRET_PREFS, MODE_PRIVATE).edit().remove(name).apply();
        }

        @JavascriptInterface
        public void pickVoiceNote() {
            runOnUiThread(() -> {
                Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
                intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
                intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "ar-IQ");
                intent.putExtra(RecognizerIntent.EXTRA_PROMPT, "تحدث بملاحظتك عن التلميذ");
                try { startActivityForResult(intent, VOICE_NOTE_REQUEST); }
                catch (Exception error) { reportVoiceNote("", "خدمة الإملاء الصوتي غير متوفرة على الهاتف"); }
            });
        }
    }

    private SecretKey getOrCreateSecretKey() throws Exception {
        KeyStore store = KeyStore.getInstance("AndroidKeyStore");
        store.load(null);
        if (store.containsAlias(SECRET_KEY_ALIAS)) return (SecretKey) store.getKey(SECRET_KEY_ALIAS, null);
        KeyGenerator generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
        generator.init(new KeyGenParameterSpec.Builder(SECRET_KEY_ALIAS,
                KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setRandomizedEncryptionRequired(true)
                .build());
        return generator.generateKey();
    }

    private boolean saveEncryptedSecret(String name, String value) throws Exception {
        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(Cipher.ENCRYPT_MODE, getOrCreateSecretKey());
        byte[] encrypted = cipher.doFinal(value.getBytes(StandardCharsets.UTF_8));
        String packed = Base64.encodeToString(cipher.getIV(), Base64.NO_WRAP) + ":" +
                Base64.encodeToString(encrypted, Base64.NO_WRAP);
        getSharedPreferences(SECRET_PREFS, MODE_PRIVATE).edit().putString(name, packed).apply();
        return true;
    }

    private String readEncryptedSecret(String name) throws Exception {
        String packed = getSharedPreferences(SECRET_PREFS, MODE_PRIVATE).getString(name, "");
        if (packed == null || !packed.contains(":")) return "";
        String[] parts = packed.split(":", 2);
        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(Cipher.DECRYPT_MODE, getOrCreateSecretKey(),
                new GCMParameterSpec(128, Base64.decode(parts[0], Base64.NO_WRAP)));
        return new String(cipher.doFinal(Base64.decode(parts[1], Base64.NO_WRAP)), StandardCharsets.UTF_8);
    }

    private void reportVoiceNote(String text, String error) {
        String value = Base64.encodeToString(text.getBytes(StandardCharsets.UTF_8), Base64.NO_WRAP);
        String message = error == null ? "null" : "\"" + error.replace("\\", "\\\\").replace("\"", "\\\"") + "\"";
        webView.post(() -> webView.evaluateJavascript("window.__voiceNoteResult(\"" + value + "\"," + message + ")", null));
    }

    private void reportGallerySave(boolean success, String error) {
        String message = error == null ? "null" : JSONObject.quote(error);
        webView.post(() -> webView.evaluateJavascript(
                "window.__gallerySaveResult&&window.__gallerySaveResult(" + success + "," + message + ")", null));
    }

    private void reportBackupSave(boolean success) {
        webView.post(() -> webView.evaluateJavascript("window.__backupSaveResult&&window.__backupSaveResult(" + success + ")", null));
    }

    private void reportDocumentSave(boolean success) {
        webView.post(() -> webView.evaluateJavascript(
                "window.__documentSaveResult&&window.__documentSaveResult(" + success + ")", null));
    }

    private void reportSpreadsheetImport(String text, String error) {
        String value=Base64.encodeToString(text.getBytes(StandardCharsets.UTF_8),Base64.NO_WRAP);
        String message=error==null?"null":"\""+error.replace("\\","\\\\").replace("\"","\\\"")+"\"";
        webView.post(() -> webView.evaluateJavascript("window.__spreadsheetImportResult(\""+value+"\","+message+")",null));
    }

    private String readSpreadsheet(Uri uri) throws Exception {
        byte[] bytes;
        try(InputStream input=getContentResolver().openInputStream(uri)){if(input==null)throw new IllegalStateException();bytes=readAll(input);}
        if(bytes.length>=2&&bytes[0]=='P'&&bytes[1]=='K')return readXlsx(bytes);
        return new String(bytes,StandardCharsets.UTF_8).replace("\uFEFF","");
    }

    private byte[] readAll(InputStream input) throws Exception {
        ByteArrayOutputStream output=new ByteArrayOutputStream();byte[] buffer=new byte[8192];int count;
        while((count=input.read(buffer))!=-1)output.write(buffer,0,count);return output.toByteArray();
    }

    private String readXlsx(byte[] bytes) throws Exception {
        Map<String,byte[]> entries=new HashMap<>();
        try(ZipInputStream zip=new ZipInputStream(new ByteArrayInputStream(bytes))){ZipEntry entry;while((entry=zip.getNextEntry())!=null){String name=entry.getName();if(name.equals("xl/sharedStrings.xml")||name.equals("xl/worksheets/sheet1.xml"))entries.put(name,readAll(zip));}}
        byte[] sheet=entries.get("xl/worksheets/sheet1.xml");if(sheet==null)throw new IllegalArgumentException("No worksheet");
        List<String> shared=new ArrayList<>();byte[] sharedXml=entries.get("xl/sharedStrings.xml");
        if(sharedXml!=null){Document doc=parseXml(sharedXml);NodeList items=doc.getElementsByTagName("si");for(int i=0;i<items.getLength();i++){Element item=(Element)items.item(i);NodeList texts=item.getElementsByTagName("t");StringBuilder value=new StringBuilder();for(int j=0;j<texts.getLength();j++)value.append(texts.item(j).getTextContent());shared.add(value.toString());}}
        Document doc=parseXml(sheet);NodeList rows=doc.getElementsByTagName("row");StringBuilder result=new StringBuilder();
        for(int i=0;i<rows.getLength();i++){Element row=(Element)rows.item(i);NodeList cells=row.getElementsByTagName("c");TreeMap<Integer,String> values=new TreeMap<>();int max=-1;for(int j=0;j<cells.getLength();j++){Element cell=(Element)cells.item(j);int column=columnIndex(cell.getAttribute("r"));String type=cell.getAttribute("t"),value="";NodeList direct=cell.getElementsByTagName("v");if(direct.getLength()>0)value=direct.item(0).getTextContent();else{NodeList inline=cell.getElementsByTagName("t");if(inline.getLength()>0)value=inline.item(0).getTextContent();}if("s".equals(type)&&!value.isEmpty()){int index=Integer.parseInt(value);value=index>=0&&index<shared.size()?shared.get(index):"";}values.put(column,value.replace('\t',' ').replace('\n',' '));max=Math.max(max,column);}for(int column=0;column<=max;column++){if(column>0)result.append('\t');result.append(values.getOrDefault(column,""));}if(i<rows.getLength()-1)result.append('\n');}
        return result.toString();
    }

    private Document parseXml(byte[] xml) throws Exception {DocumentBuilderFactory factory=DocumentBuilderFactory.newInstance();factory.setNamespaceAware(false);return factory.newDocumentBuilder().parse(new ByteArrayInputStream(xml));}
    private int columnIndex(String reference){int value=0;for(int i=0;i<reference.length();i++){char c=reference.charAt(i);if(c<'A'||c>'Z')break;value=value*26+(c-'A'+1);}return Math.max(0,value-1);}
}
