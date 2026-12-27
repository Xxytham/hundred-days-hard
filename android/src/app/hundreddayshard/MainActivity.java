package app.hundreddayshard;

import android.app.Activity;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.app.PendingIntent;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.content.pm.PackageInstaller;
import android.content.pm.PackageManager;
import android.content.pm.ShortcutInfo;
import android.content.pm.ShortcutManager;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.Insets;
import android.graphics.drawable.Icon;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.SystemClock;
import android.provider.MediaStore;
import android.provider.Settings;
import android.view.HapticFeedbackConstants;
import android.view.View;
import android.view.ViewTreeObserver;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import com.google.common.util.concurrent.ListenableFuture;
import com.google.mlkit.common.MlKit;
import com.google.mlkit.genai.common.DownloadCallback;
import com.google.mlkit.genai.common.FeatureStatus;
import com.google.mlkit.genai.common.GenAiException;
import com.google.mlkit.genai.common.StreamingCallback;
import com.google.mlkit.genai.prompt.GenerateContentRequest;
import com.google.mlkit.genai.prompt.GenerateContentResponse;
import com.google.mlkit.genai.prompt.Generation;
import com.google.mlkit.genai.prompt.TextPart;
import com.google.mlkit.genai.prompt.java.GenerativeModelFutures;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class MainActivity extends Activity {
    private static final int REQ_HEALTH = 1;
    private static final int REQ_RESTORE = 2;
    private static final int REQ_TEXT = 7; // a text file for the page (a rowing logbook's CSV)
    private static final int REQ_NOTIFY = 3;
    static volatile boolean visible = false; // goal notifications stay quiet while the app is on screen
    private static final String BACKUP_NAME = "100-days-hard-backup.json";
    private static final String BACKUP_DIR = Environment.DIRECTORY_DOWNLOADS + "/100 Days Hard";

    private WebView web;
    private RepSensor reps; // the push-up counter's sensors, while it's counting
    private MoveSensor moves; // the same for squats and sit-ups
    private Voice voice; // counts out loud
    private FrameLayout root;
    private float insetTop = 0, insetBottom = 0; // the status bar (and cutout) and navigation bar, in CSS pixels

    private void pushInsets() {
        if (web == null) return;
        final String code = String.format(java.util.Locale.US,
                "(function(s){s.setProperty('--sat','%.1fpx');s.setProperty('--sab','%.1fpx');})(document.documentElement.style)",
                insetTop, insetBottom);
        runOnUiThread(() -> web.evaluateJavascript(code, null));
    }
    private SharedPreferences prefs;
    private final ExecutorService io = Executors.newSingleThreadExecutor();
    private boolean loaded = false;
    private static long goneAt = -60000; // when the page's own process last died
    private String shortcut = ""; // workout type from a home-screen shortcut, waiting for the page

    @Override
    protected void onCreate(Bundle state) {
        if ("onyx".equals(theme())) setTheme(R.style.AppThemeOnyx);
        super.onCreate(state);
        if (getActionBar() != null) getActionBar().hide();
        getWindow().setDecorFitsSystemWindows(false);
        // Edge to edge, into the camera cutout too: the page draws under the status and navigation bars (full-screen
        // effects reach every edge) and keeps its own content clear of them with the sizes passed in pushInsets().
        WindowManager.LayoutParams lp = getWindow().getAttributes();
        lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS;
        getWindow().setAttributes(lp);
        getWindow().setStatusBarColor(Color.TRANSPARENT);
        getWindow().setNavigationBarColor(Color.TRANSPARENT);
        getWindow().setNavigationBarContrastEnforced(false);
        prefs = getSharedPreferences("app", MODE_PRIVATE);

        root = new FrameLayout(this);
        web = new WebView(this);
        // A long press does nothing outside a text box: no buzz, no selection or menu. (The page's own haptics still
        // work; they skip this view setting.) In a text box it still selects and pastes.
        web.setHapticFeedbackEnabled(false);
        web.setOnLongClickListener(v -> web.getHitTestResult().getType() != WebView.HitTestResult.EDIT_TEXT_TYPE);
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        setContentView(root);
        applyTheme();
        io.execute(this::dropBoard);
        // Keep the launch screen (a small day sheet) up until the page has loaded, at most 2 seconds.
        final long shownAt = SystemClock.uptimeMillis();
        root.getViewTreeObserver().addOnPreDrawListener(new ViewTreeObserver.OnPreDrawListener() {
            @Override
            public boolean onPreDraw() {
                if (!loaded && SystemClock.uptimeMillis() - shownAt < 2000) return false;
                root.getViewTreeObserver().removeOnPreDrawListener(this);
                return true;
            }
        });

        // The keyboard still shrinks the page (the page watches for that); the bars don't: their sizes go to the page
        // as CSS properties (--sat, --sab), which it uses wherever it would use the browser's safe areas.
        root.setOnApplyWindowInsetsListener((v, insets) -> {
            Insets bars = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
            Insets ime = insets.getInsets(WindowInsets.Type.ime());
            boolean kb = ime.bottom > 0;
            v.setPadding(bars.left, 0, bars.right, kb ? ime.bottom : 0);
            float d = getResources().getDisplayMetrics().density;
            insetTop = bars.top / d;
            insetBottom = kb ? 0 : bars.bottom / d;
            pushInsets();
            return WindowInsets.CONSUMED;
        });

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(true);
        web.addJavascriptInterface(new Bridge(), "AndroidBridge");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageFinished(WebView view, String url) {
                loaded = true;
                pushInsets();
                io.execute(() -> { Note.channels(MainActivity.this); Live.channel(MainActivity.this); SyncJob.schedule(MainActivity.this); UpdateJob.schedule(MainActivity.this); });
            }

            /** The page's own process died: the phone ran out of memory, or its graphics did. Without this Android closes the
             *  whole app. It starts again at once, and the page offers back what was being counted. Twice within a minute it's
             *  left to close, or it could go round for ever. */
            @Override
            public boolean onRenderProcessGone(WebView view, android.webkit.RenderProcessGoneDetail why) {
                long now = SystemClock.elapsedRealtime();
                if (now - goneAt < 60000) return false;
                goneAt = now;
                boolean seen = visible;
                loaded = false;
                if (reps != null) reps.stop();
                if (moves != null) moves.stop();
                root.removeView(web);
                web.destroy();
                if (seen) startActivity(new Intent(MainActivity.this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK));
                else finish(); // not on screen: it opens afresh next time
                return true;
            }
        });
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);

        readShortcut(getIntent());
        if (state != null) web.restoreState(state);
        else web.loadUrl("file:///android_asset/index.html");
    }

    // Long-pressing the app icon offers "Log Push day" and so on (dynamic shortcuts the page sends, setShortcuts());
    // a notification opens Today.
    private void readShortcut(Intent i) {
        Uri d = i == null ? null : i.getData();
        if (d == null || !"hundreddayshard".equals(d.getScheme())) return;
        if (d.getHost() != null && d.getHost().matches("today|update|race|workout")) { shortcut = d.getHost(); return; } // a notification or the widget: Now, the update, the leaderboard
        if (!"log".equals(d.getHost())) return;
        String type = d.getLastPathSegment();
        if (type != null && type.matches("[a-z]{2,12}")) shortcut = type; // the page checks it's one of the split's day types
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        if (ACTION_INSTALLED.equals(intent.getAction())) { installStatus(intent); return; }
        readShortcut(intent);
        if (loaded && !shortcut.isEmpty()) {
            String type = shortcut;
            shortcut = "";
            js("window.__shortcut && window.__shortcut(" + JSONObject.quote(type) + ")");
        }
    }

    @Override
    protected void onPause() {
        super.onPause();
        visible = false;
        if (reps != null) reps.stop(); // the page puts the counter away when it's hidden
        if (moves != null) moves.stop();
        if (voice != null) voice.release();
    }

    @Override
    protected void onStop() {
        super.onStop();
        // Gone before the page could say what's going. Not when it's this app that came up over it (onRenderProcessGone)
        if (!loaded) io.execute(() -> { if (!visible) Live.back(this); });
    }

    @Override
    protected void onResume() {
        super.onResume();
        visible = true;
        io.execute(() -> { if (visible) Live.away(this); }); // the workout's own screen has it now, unless it's been left again by the time this runs
        if (loaded) js("window.__onResume && window.__onResume()");
    }

    private void js(String code) {
        runOnUiThread(() -> web.evaluateJavascript(code, null));
    }

    // The theme picked in the app's Settings: "auto" (the phone's), "light", "dark" or "onyx" (true black)
    private String theme() { return getSharedPreferences("app", MODE_PRIVATE).getString("theme", "auto"); }

    private boolean isDark() {
        String t = theme();
        if (!"auto".equals(t)) return !"light".equals(t);
        return (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK)
                == Configuration.UI_MODE_NIGHT_YES;
    }

    private void applyTheme() {
        boolean dark = isDark();
        int bg = "onyx".equals(theme()) ? Color.BLACK : dark ? Color.parseColor("#141518") : Color.parseColor("#F4F4F2");
        root.setBackgroundColor(bg);
        web.setBackgroundColor(bg);
        WindowInsetsController c = getWindow().getInsetsController();
        if (c != null) {
            int light = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                    | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
            c.setSystemBarsAppearance(dark ? 0 : light, light);
        }
    }

    // ---------- backup file in Download/100 Days Hard ----------

    private Uri writeBackup(String json) { // on io only
        ContentResolver cr = getContentResolver();
        byte[] bytes = json.getBytes(StandardCharsets.UTF_8);
        String saved = prefs.getString("backupUri", null);
        if (saved != null) {
            Uri uri = Uri.parse(saved);
            try (OutputStream os = cr.openOutputStream(uri, "wt")) {
                if (os != null) {
                    os.write(bytes);
                    markBackup();
                    return uri;
                }
            } catch (Exception ignored) {
                // The file was deleted or moved; make a new one below.
            }
        }
        try {
            ContentValues v = new ContentValues();
            v.put(MediaStore.MediaColumns.DISPLAY_NAME, BACKUP_NAME);
            v.put(MediaStore.MediaColumns.MIME_TYPE, "application/json");
            v.put(MediaStore.MediaColumns.RELATIVE_PATH, BACKUP_DIR);
            Uri uri = cr.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
            if (uri == null) return null;
            try (OutputStream os = cr.openOutputStream(uri, "wt")) {
                if (os == null) return null;
                os.write(bytes);
            }
            prefs.edit().putString("backupUri", uri.toString()).apply();
            markBackup();
            return uri;
        } catch (Exception e) {
            return null;
        }
    }

    private void markBackup() {
        prefs.edit().putLong("backupAt", System.currentTimeMillis()).apply();
    }

    // The next copy of the backup to write. A newer one that comes before its turn takes its place, so a queue of them
    // (while a big read holds things up) is one write, of the newest.
    private String[] backupNext;
    private final Object backupLock = new Object();

    private void queueBackup(String json) {
        synchronized (backupLock) {
            if (backupNext != null) { backupNext[0] = json; return; }
            final String[] next = backupNext = new String[] {json};
            io.execute(() -> {
                synchronized (backupLock) { if (backupNext == next) backupNext = null; }
                writeBackup(next[0]);
            });
        }
    }

    private void shareFile(Uri uri) {
        Intent send = new Intent(Intent.ACTION_SEND);
        send.setType("application/json");
        send.putExtra(Intent.EXTRA_STREAM, uri);
        send.putExtra(Intent.EXTRA_SUBJECT, "100 Days Hard backup");
        send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        startActivity(Intent.createChooser(send, "Save your backup"));
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == REQ_TEXT && (resultCode != RESULT_OK || data == null || data.getData() == null)) { js("window.__pickedText && window.__pickedText(null)"); return; }
        if ((requestCode != REQ_RESTORE && requestCode != REQ_TEXT) || resultCode != RESULT_OK || data == null || data.getData() == null) return;
        Uri uri = data.getData();
        final String cb = requestCode == REQ_TEXT ? "window.__pickedText" : "window.__restoreText";
        io.execute(() -> {
            try (InputStream in = getContentResolver().openInputStream(uri)) {
                ByteArrayOutputStream out = new ByteArrayOutputStream();
                byte[] buf = new byte[8192];
                int n;
                while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
                String text = out.toString("UTF-8");
                js(cb + "(" + JSONObject.quote(text) + ")");
            } catch (Exception e) {
                js(cb + "('')");
            }
        });
    }

    // ---------- Samsung Health via Health Connect ----------

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(requestCode, permissions, results);
        if (requestCode == REQ_NOTIFY) {
            boolean asked = results.length > 0; // empty: another question was up, so this one never showed
            // Android stops asking after two refusals and answers no by itself, at once: then its own page is the way
            if (asked && fixing && !Note.may(this) && SystemClock.uptimeMillis() - askedAt < 600) Alerts.fix(this, "off", null);
            fixing = false;
            js("window.__notifyPermission && window.__notifyPermission(" + JSONObject.quote(asked ? notifyStatus() : "") + ")");
            return;
        }
        if (requestCode != REQ_HEALTH) return;
        String status = HealthReader.status(this);
        io.execute(() -> SyncJob.schedule(this)); // the background permission may be new
        js("window.__healthPermission && window.__healthPermission(" + JSONObject.quote(status) + ")");
    }

    // ---------- updates: download inside the app, then Android's own "Update this app?" prompt ----------
    private static final String ACTION_INSTALLED = "app.hundreddayshard.INSTALL_STATUS";
    private volatile boolean updating = false;
    private volatile int installing = -1; // the installer's number for the update it was last given

    private void updateState(String state, int pct, String error) {
        try {
            JSONObject o = new JSONObject();
            o.put("state", state);
            o.put("pct", pct);
            if (error != null) o.put("error", error);
            js("window.__updateState && window.__updateState(" + o + ")");
        } catch (Exception ignored) { }
    }

    /** What the installer is doing with the update it was given: "waiting" for an answer to Android's prompt, "going" once it
     *  has one (its progress moves on from the copy's 80%), or "gone". */
    private String updateStep() {
        try {
            PackageInstaller.SessionInfo s = installing > 0 ? getPackageManager().getPackageInstaller().getSessionInfo(installing) : null;
            return s == null ? "gone" : s.getProgress() > 0.85f ? "going" : "waiting";
        } catch (Exception e) {
            return "waiting";
        }
    }

    private void downloadAndInstall(String url) {
        if (updating) return;
        if ("going".equals(updateStep())) { updateState("confirm", 100, null); return; } // it's being installed: another try would call it off
        updating = true;
        new Thread(() -> { // not on io, where health reads, backups and the coach would wait for it to finish
            File dir = new File(getCacheDir(), "updates");
            File apk = new File(dir, "update.apk");
            boolean got = false; // downloaded: from there on it's the phone that won't take it
            try {
                dir.mkdirs();
                HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection(); // follows GitHub's redirects
                c.setConnectTimeout(15000);
                c.setReadTimeout(30000);
                if (c.getResponseCode() != 200) throw new Exception("HTTP " + c.getResponseCode());
                long total = c.getContentLengthLong(), sum = 0;
                int last = -1;
                try (InputStream in = c.getInputStream(); OutputStream out = new FileOutputStream(apk)) {
                    byte[] buf = new byte[65536];
                    int n;
                    while ((n = in.read(buf)) > 0) {
                        out.write(buf, 0, n);
                        sum += n;
                        int pct = total > 0 ? (int) (sum * 100 / total) : -1;
                        if (pct != last && (pct - last >= 2 || pct == 100)) { last = pct; updateState("downloading", pct, null); }
                    }
                }
                // Only hand over a newer version of this same app.
                PackageInfo next = getPackageManager().getPackageArchiveInfo(apk.getPath(), 0);
                PackageInfo now = getPackageManager().getPackageInfo(getPackageName(), 0);
                if (next == null || !getPackageName().equals(next.packageName)) throw new Exception("not this app");
                if (next.getLongVersionCode() <= now.getLongVersionCode()) { updating = false; updateState("current", 100, null); return; }
                got = true;
                updateState("installing", 100, null);
                PackageInstaller pi = getPackageManager().getPackageInstaller();
                // One that was left at Android's prompt, or stopped there without a word, makes way for this one
                installing = 0;
                for (PackageInstaller.SessionInfo old : pi.getMySessions()) try { pi.abandonSession(old.getSessionId()); } catch (Exception ignored) { }
                PackageInstaller.SessionParams params = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
                params.setAppPackageName(getPackageName());
                int id = pi.createSession(params);
                installing = id;
                try (PackageInstaller.Session session = pi.openSession(id)) {
                    try (InputStream in = new FileInputStream(apk); OutputStream out = session.openWrite("base.apk", 0, apk.length())) {
                        byte[] buf = new byte[65536];
                        int n;
                        while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
                        session.fsync(out);
                    }
                    Intent done = new Intent(this, MainActivity.class).setAction(ACTION_INSTALLED);
                    PendingIntent pi2 = PendingIntent.getActivity(this, 7, done, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_MUTABLE);
                    session.commit(pi2.getIntentSender());
                }
            } catch (Exception e) {
                updating = false;
                updateState("failed", 0, got ? "install" : String.valueOf(e.getMessage()));
            }
        }, "update").start();
    }

    private void installStatus(Intent intent) {
        int status = intent.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
        if (intent.getIntExtra(PackageInstaller.EXTRA_SESSION_ID, installing) != installing && installing != -1) return; // an earlier try, put aside
        updating = false; // the rest is Android's; it doesn't always say how its prompt ended, so another try has to work
        if (status == PackageInstaller.STATUS_PENDING_USER_ACTION) {
            Intent confirm = intent.getParcelableExtra(Intent.EXTRA_INTENT, Intent.class);
            if (confirm != null) {
                updateState("confirm", 100, null);
                try { startActivity(confirm); } catch (Exception e) { updateState("failed", 0, "install"); }
                return;
            }
        }
        if (status == PackageInstaller.STATUS_SUCCESS) updateState("done", 100, null); // Android restarts the app with the new version
        else updateState("failed", 0, status == PackageInstaller.STATUS_FAILURE_ABORTED ? "cancelled" : status == PackageInstaller.STATUS_FAILURE_BLOCKED ? "blocked" : "install");
    }

    private long askedAt = 0; // when Android's question about notifications was last asked for
    private boolean fixing = false; // by a tap on Turn on

    private void askNotify(boolean fix) {
        askedAt = SystemClock.uptimeMillis();
        fixing = fix;
        requestPermissions(new String[] {"android.permission.POST_NOTIFICATIONS"}, REQ_NOTIFY);
    }

    private String notifyStatus() {
        return checkSelfPermission("android.permission.POST_NOTIFICATIONS") == PackageManager.PERMISSION_GRANTED ? "granted" : "not_granted";
    }

    // ---------- coach: Gemini Nano on the phone (AICore), through ML Kit's Prompt API ----------
    private GenerativeModelFutures model;

    private synchronized GenerativeModelFutures model() {
        if (model == null) {
            MlKit.initialize(getApplicationContext()); // here, not in every start of the app (its provider is taken out in the manifest)
            model = GenerativeModelFutures.from(Generation.INSTANCE.getClient());
        }
        return model;
    }

    // Loads Gemini Nano ahead of time, once, so the coach's first words come quickly.
    private boolean warmed = false;
    private void warmup() {
        if (warmed) return;
        warmed = true;
        try { model().warmup(); } catch (Throwable ignored) { }
    }

    private void aiStatusTo(String status) {
        js("window.__aiStatus && window.__aiStatus(" + JSONObject.quote(status) + ")");
    }

    /** The public leaderboard (v1.9-beta.4 and 5) is gone: its notification channel, and the rows the widget kept. */
    private void dropBoard() {
        if (!prefs.contains("board")) return;
        prefs.edit().remove("board").apply();
        android.app.NotificationManager nm = getSystemService(android.app.NotificationManager.class);
        if (nm != null) nm.deleteNotificationChannel("board");
        Widget.refresh(this);
    }

    class Bridge {
        /** The page's latest numbers for the widget and goal notifications (see Today). */
        @JavascriptInterface
        public void widgetUpdate(String json) {
            io.execute(() -> Today.fromPage(MainActivity.this, json));
        }

        /** Tasks ticked in the widget or a notification since the page last took them: [{d: day, i: task}]. */
        @JavascriptInterface
        public String ticks() { return Left.ticks(MainActivity.this); }

        /** The page has saved these. */
        @JavascriptInterface
        public void ticksTaken(String json) { Left.taken(MainActivity.this, json); }

        /** The workout on the lock screen (Live): the page leaves with one going, none is, sets logged there, and those it has saved. */
        @JavascriptInterface
        public void live(String json) { Live.from(MainActivity.this, json, visible); }

        @JavascriptInterface
        public void liveEnd() { Live.end(MainActivity.this); }

        @JavascriptInterface
        public String liveLog() { return Live.log(MainActivity.this); }

        @JavascriptInterface
        public void liveTaken(String json) { Live.taken(MainActivity.this, json); }

        /** One to look at, from Settings. */
        @JavascriptInterface
        public void liveShow(String json) { Live.show(MainActivity.this, json); }

        @JavascriptInterface
        public String goalsSent() {
            return Today.sentToday(MainActivity.this);
        }

        @JavascriptInterface
        public String notifyStatus() {
            return MainActivity.this.notifyStatus();
        }

        @JavascriptInterface
        public void notifyPermission() {
            runOnUiThread(() -> askNotify(false));
        }

        /** Can notifications get through, and if not, why (Alerts.state()). */
        @JavascriptInterface
        public String alerts() {
            return Alerts.state(MainActivity.this);
        }

        /** Opens what puts it right: "off" (Android's question, or its page once it no longer asks; a kind = that kind's own page) or "held". */
        @JavascriptInterface
        public void alertsFix(String what, String kind) {
            runOnUiThread(() -> {
                if ("off".equals(what) && (kind == null || kind.isEmpty()) && !Note.may(MainActivity.this)) askNotify(true);
                else Alerts.fix(MainActivity.this, what, kind);
            });
        }

        /** Posts one to look at: "goals", "evening" or "updates". */
        @JavascriptInterface
        public void alertsShow(String kind, String version, String name, String about) {
            io.execute(() -> Alerts.show(MainActivity.this, kind, version, name, about));
        }

        /** Downloads the newest release and asks Android to install it. Answers through window.__updateState. */
        @JavascriptInterface
        public void updateApp(String url) {
            if (url == null || !url.startsWith("https://")) return;
            if (!getPackageManager().canRequestPackageInstalls()) {
                // One time only: let this app install its own updates.
                updateState("permission", 0, null);
                runOnUiThread(() -> {
                    try {
                        startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getPackageName())));
                    } catch (Exception ignored) { }
                });
                return;
            }
            downloadAndInstall(url);
        }

        @JavascriptInterface
        public boolean canInstallUpdates() {
            return getPackageManager().canRequestPackageInstalls();
        }

        /** False while something is over the app, Android's own prompt for one. */
        @JavascriptInterface
        public boolean onScreen() {
            return visible;
        }

        @JavascriptInterface
        public String updateStep() {
            return MainActivity.this.updateStep();
        }

        /** Samsung's Auto Blocker, which stops updates: is it here, is it on, can it be paused. */
        @JavascriptInterface
        public String autoBlocker() {
            return AutoBlocker.state(MainActivity.this);
        }

        @JavascriptInterface
        public void openAutoBlocker() {
            runOnUiThread(() -> AutoBlocker.open(MainActivity.this));
        }

        /** Answers through window.__aiStatus: "available", "downloadable", "downloading" or "unavailable". */
        @JavascriptInterface
        public void aiStatus() {
            io.execute(this::askStatus); // loading the library takes a moment; the page is still starting
        }

        private void askStatus() {
            try {
                ListenableFuture<Integer> f = model().checkStatus();
                f.addListener(() -> {
                    String st = "unavailable";
                    try {
                        int v = f.get();
                        st = v == FeatureStatus.AVAILABLE ? "available" : v == FeatureStatus.DOWNLOADABLE ? "downloadable"
                                : v == FeatureStatus.DOWNLOADING ? "downloading" : "unavailable";
                    } catch (Exception ignored) { }
                    if ("available".equals(st)) warmup();
                    aiStatusTo(st);
                }, io);
            } catch (Throwable t) { // no AICore or Play services on this phone
                aiStatusTo("unavailable");
            }
        }

        /** Fetches Gemini Nano when the phone has it but hasn't downloaded it yet. */
        @JavascriptInterface
        public void aiDownload() {
            try {
                model().download(new DownloadCallback() {
                    @Override public void onDownloadStarted(long bytes) { aiStatusTo("downloading"); }
                    @Override public void onDownloadCompleted() { aiStatusTo("available"); }
                    @Override public void onDownloadFailed(GenAiException e) { aiStatusTo("downloadable"); }
                });
            } catch (Throwable t) {
                aiStatusTo("unavailable");
            }
        }

        /** Writes a short reply to the prompt. The text so far streams to window.__aiChunk(text) as it's written;
         *  the whole reply answers through window.__aiResult({ok, text}). */
        @JavascriptInterface
        public void aiGenerate(String prompt) {
            try {
                GenerateContentRequest.Builder b = new GenerateContentRequest.Builder(new TextPart(prompt));
                b.setTemperature(0.5f);
                b.setTopK(24);
                b.setMaxOutputTokens(220);
                final StringBuilder sofar = new StringBuilder();
                StreamingCallback stream = chunk -> {
                    if (chunk == null || chunk.isEmpty()) return;
                    String text;
                    synchronized (sofar) {
                        // Pieces normally arrive one after another; if one repeats everything so far, take it whole.
                        if (sofar.length() > 0 && chunk.startsWith(sofar.toString())) sofar.setLength(0);
                        sofar.append(chunk);
                        text = sofar.toString();
                    }
                    js("window.__aiChunk && window.__aiChunk(" + JSONObject.quote(text) + ")");
                };
                ListenableFuture<GenerateContentResponse> f = model().generateContent(b.build(), stream);
                f.addListener(() -> {
                    JSONObject o = new JSONObject();
                    try {
                        String text = f.get().getCandidates().get(0).getText();
                        if (text == null || text.trim().isEmpty()) synchronized (sofar) { text = sofar.toString(); }
                        o.put("ok", text != null && !text.trim().isEmpty());
                        o.put("text", text == null ? "" : text.trim());
                    } catch (Exception e) {
                        try { o.put("ok", false); o.put("error", String.valueOf(e.getMessage())); } catch (Exception ignored) { }
                    }
                    js("window.__aiResult && window.__aiResult(" + o + ")");
                }, io);
            } catch (Throwable t) {
                js("window.__aiResult && window.__aiResult({ok:false,error:'unavailable'})");
            }
        }

        // Home-screen shortcuts, one per day type of the split (Push / Pull / Legs, or the "Ryans" split's Cardio/Core,
        // Upper and Lower), sent by the page when it starts and when the split changes. They used to be fixed in
        // res/xml/shortcuts.xml; dynamic ones can follow the split. Icons go by position: red, blue and yellow barbells.
        @JavascriptInterface
        public void setShortcuts(String json) {
            try {
                JSONArray a = new JSONArray(json);
                int[] icons = {R.drawable.sc_push, R.drawable.sc_pull, R.drawable.sc_legs, R.drawable.sc_pushups};
                java.util.List<ShortcutInfo> list = new java.util.ArrayList<>();
                for (int i = 0; i < a.length() && i < 4; i++) {
                    JSONObject o = a.getJSONObject(i);
                    String id = o.getString("id"), name = o.getString("name"), day = name + " day";
                    boolean pushups = "pushups".equals(id); // a set on the fly: opens the counter, not a workout
                    if (!id.matches("[a-z]{2,12}")) continue;
                    Intent in = new Intent(Intent.ACTION_VIEW, Uri.parse("hundreddayshard://log/" + id), MainActivity.this, MainActivity.class);
                    list.add(new ShortcutInfo.Builder(MainActivity.this, "day_" + id).setShortLabel(pushups || day.length() > 10 ? name : day).setLongLabel(pushups ? name : "Log " + day)
                            .setIcon(Icon.createWithResource(MainActivity.this, icons[pushups ? 3 : Math.abs(o.optInt("slot", i)) % 3])).setIntent(in).build());
                }
                ShortcutManager sm = getSystemService(ShortcutManager.class);
                if (sm != null) sm.setDynamicShortcuts(list);
            } catch (Exception ignored) { }
        }

        // The page asks once it's ready, in case the app was opened from a shortcut.
        @JavascriptInterface
        public String takeShortcut() {
            String type = shortcut;
            shortcut = "";
            return type;
        }

        // A light buzz through the phone's own haptics (no vibration permission needed).
        @JavascriptInterface
        public void haptic(String kind) {
            int k;
            switch (kind == null ? "" : kind) {
                case "confirm": k = HapticFeedbackConstants.CONFIRM; break;
                case "start": k = HapticFeedbackConstants.GESTURE_START; break;
                case "end": k = HapticFeedbackConstants.GESTURE_END; break;
                case "reject": k = HapticFeedbackConstants.REJECT; break;
                default: k = HapticFeedbackConstants.CLOCK_TICK;
            }
            final int effect = k;
            runOnUiThread(() -> web.performHapticFeedback(effect, HapticFeedbackConstants.FLAG_IGNORE_VIEW_SETTING));
        }

        /** The Easter egg's blast: a sharp crack, then a rumble that dies away (a real waveform, beyond what tap haptics can do). */
        @JavascriptInterface
        public void boom() {
            try {
                android.os.Vibrator v = Build.VERSION.SDK_INT >= 31 ? ((android.os.VibratorManager) getSystemService(VIBRATOR_MANAGER_SERVICE)).getDefaultVibrator()
                        : (android.os.Vibrator) getSystemService(VIBRATOR_SERVICE);
                if (v == null || !v.hasVibrator()) return;
                long[] t = {0, 60, 25, 220, 140, 120, 120};
                int[] a = {0, 255, 0, 210, 140, 90, 45};
                v.vibrate(v.hasAmplitudeControl() ? android.os.VibrationEffect.createWaveform(t, a, -1) : android.os.VibrationEffect.createWaveform(new long[] {0, 60, 25, 300}, -1));
            } catch (Exception ignored) { }
        }

        /** The blast's shake, scaled by how big it is (0 to 1): a small pile is a short thump, a big one a long, heavy
         *  rumble at full strength. Pages from before this method call boom() instead. */
        @JavascriptInterface
        public void boomPower(float p) {
            try {
                float k = Math.max(0f, Math.min(1f, p));
                android.os.Vibrator v = Build.VERSION.SDK_INT >= 31 ? ((android.os.VibratorManager) getSystemService(VIBRATOR_MANAGER_SERVICE)).getDefaultVibrator()
                        : (android.os.Vibrator) getSystemService(VIBRATOR_SERVICE);
                if (v == null || !v.hasVibrator()) return;
                float len = 0.6f + k * 0.9f, amp = 0.5f + k * 0.5f;
                long[] t = {0, (long) (60 * len), 25, (long) (220 * len), (long) (140 * len), (long) (120 * len), (long) (160 * len * k)};
                int[] a = {0, Math.round(255 * Math.min(1f, amp + 0.2f)), 0, Math.round(210 * amp), Math.round(140 * amp), Math.round(90 * amp), Math.round(45 * amp)};
                v.vibrate(v.hasAmplitudeControl() ? android.os.VibrationEffect.createWaveform(t, a, -1) : android.os.VibrationEffect.createWaveform(new long[] {0, (long) (60 * len), 25, (long) (300 * len)}, -1));
            } catch (Exception ignored) { }
        }

        /** The push-up counter: sensor readings to window.__rep, and the screen kept on, until repStop(). */
        @JavascriptInterface
        public void repStart() {
            runOnUiThread(() -> { if (reps == null) reps = new RepSensor(MainActivity.this, MainActivity.this::js); reps.start(); });
        }

        @JavascriptInterface
        public void repStop() {
            runOnUiThread(() -> { if (reps != null) reps.stop(); });
        }

        /** Squats and sit-ups: how the phone moves, to window.__move, and the screen kept on, until moveStop(). */
        @JavascriptInterface
        public void moveStart() {
            runOnUiThread(() -> { if (moves == null) moves = new MoveSensor(MainActivity.this, MainActivity.this::js); moves.start(); });
        }

        @JavascriptInterface
        public void moveStop() {
            runOnUiThread(() -> { if (moves != null) moves.stop(); });
        }

        @JavascriptInterface
        public boolean canMove() { return MoveSensor.has(MainActivity.this); }

        /** Where the charts are on the screen, [[top, bottom], ...] in the page's own pixels: a swipe from the edge there is theirs, not Back. */
        @JavascriptInterface
        public void edges(String json) {
            if (Build.VERSION.SDK_INT < 29) return;
            runOnUiThread(() -> {
                try {
                    org.json.JSONArray l = new org.json.JSONArray(json);
                    float d = getResources().getDisplayMetrics().density;
                    java.util.List<android.graphics.Rect> r = new java.util.ArrayList<>();
                    for (int i = 0; i < l.length(); i++) r.add(new android.graphics.Rect(0, (int) (l.getJSONArray(i).getInt(0) * d), web.getWidth(), (int) (l.getJSONArray(i).getInt(1) * d)));
                    web.setSystemGestureExclusionRects(r);
                } catch (Exception ignored) { }
            });
        }

        /** Says a number or a word out loud, cutting off the one before; "" only gets the voice ready. */
        @JavascriptInterface
        public void say(String text) {
            runOnUiThread(() -> { if (!visible) return; if (voice == null) voice = new Voice(MainActivity.this); voice.say(text == null ? "" : text); });
        }

        @JavascriptInterface
        public void quiet() {
            runOnUiThread(() -> { if (voice != null) voice.quiet(); });
        }

        @JavascriptInterface
        public boolean canSay() { return Voice.has(MainActivity.this); }

        /** The page's theme, so the bars, the background behind the page and the launch screen match it (kept for the next open). */
        @JavascriptInterface
        public void setTheme(String t) {
            final String v = "light".equals(t) || "dark".equals(t) || "onyx".equals(t) ? t : "auto";
            if (v.equals(theme())) return;
            prefs.edit().putString("theme", v).apply();
            io.execute(() -> Widget.refresh(MainActivity.this)); // it wears the app's theme
            runOnUiThread(() -> {
                if (Build.VERSION.SDK_INT >= 31) {
                    // Android keeps both, so the launch screen is right before the app has started
                    try {
                        android.app.UiModeManager um = (android.app.UiModeManager) getSystemService(UI_MODE_SERVICE);
                        um.setApplicationNightMode("light".equals(v) ? android.app.UiModeManager.MODE_NIGHT_NO
                                : "auto".equals(v) ? android.app.UiModeManager.MODE_NIGHT_AUTO : android.app.UiModeManager.MODE_NIGHT_YES);
                        getSplashScreen().setSplashScreenTheme("onyx".equals(v) ? R.style.AppThemeOnyx : R.style.AppTheme);
                    } catch (Exception ignored) { }
                }
                applyTheme();
            });
        }

        /** Keeps the screen on while a hold is being timed. */
        @JavascriptInterface
        public void keepAwake(boolean on) {
            runOnUiThread(() -> {
                if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            });
        }

        /** One rep counted: a firm knock you can feel, and hear through the floor. */
        @JavascriptInterface
        public void repBuzz() {
            try {
                android.os.Vibrator v = Build.VERSION.SDK_INT >= 31 ? ((android.os.VibratorManager) getSystemService(VIBRATOR_MANAGER_SERVICE)).getDefaultVibrator()
                        : (android.os.Vibrator) getSystemService(VIBRATOR_SERVICE);
                if (v != null && v.hasVibrator()) v.vibrate(android.os.VibrationEffect.createOneShot(45, v.hasAmplitudeControl() ? 255 : android.os.VibrationEffect.DEFAULT_AMPLITUDE));
            } catch (Exception ignored) { }
        }

        /** The Easter egg's smashed screen: HDR on for its glare (brighter than the page's white), off again after. */
        @JavascriptInterface
        public void hdr(boolean on) {
            if (Build.VERSION.SDK_INT < 26) return;
            runOnUiThread(() -> {
                try { getWindow().setColorMode(on ? android.content.pm.ActivityInfo.COLOR_MODE_HDR : android.content.pm.ActivityInfo.COLOR_MODE_DEFAULT); } catch (Exception ignored) { }
            });
        }

        @JavascriptInterface
        public void saveBackup(String json) {
            queueBackup(json);
        }

        @JavascriptInterface
        public void shareBackup(String json) {
            synchronized (backupLock) { backupNext = null; } // one that comes after this is written after it
            io.execute(() -> {
                Uri uri = writeBackup(json);
                if (uri != null) runOnUiThread(() -> shareFile(uri));
            });
        }

        @JavascriptInterface
        public String backupInfo() {
            try {
                JSONObject o = new JSONObject();
                o.put("at", prefs.getLong("backupAt", 0));
                o.put("path", "Download/100 Days Hard");
                return o.toString();
            } catch (Exception e) {
                return "{}";
            }
        }

        @JavascriptInterface
        public void restoreBackup() {
            runOnUiThread(() -> {
                Intent pick = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                pick.addCategory(Intent.CATEGORY_OPENABLE);
                pick.setType("*/*");
                startActivityForResult(pick, REQ_RESTORE);
            });
        }

        // Opens the file picker for a text file; its contents go to window.__pickedText (null if none was picked)
        @JavascriptInterface
        public void pickText() {
            runOnUiThread(() -> {
                Intent pick = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                pick.addCategory(Intent.CATEGORY_OPENABLE);
                pick.setType("*/*");
                startActivityForResult(pick, REQ_TEXT);
            });
        }

        /** The page shows this version's banner (or is on it), so it needs no notification. */
        @JavascriptInterface
        public void updateSeen(String version) {
            io.execute(() -> UpdateJob.seen(MainActivity.this, version));
        }

        @JavascriptInterface
        public String appVersion() {
            try {
                return getPackageManager().getPackageInfo(getPackageName(), 0).versionName;
            } catch (Exception e) {
                return "";
            }
        }

        @JavascriptInterface
        public void openUrl(String url) {
            if (url == null || !url.startsWith("https://")) return;
            runOnUiThread(() -> {
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
                } catch (Exception ignored) { }
            });
        }

        @JavascriptInterface
        public void shareText(String text) {
            runOnUiThread(() -> {
                Intent send = new Intent(Intent.ACTION_SEND);
                send.setType("text/plain");
                send.putExtra(Intent.EXTRA_TEXT, text);
                startActivity(Intent.createChooser(send, "Share 100 Days Hard"));
            });
        }

        @JavascriptInterface
        public String healthMissing() {
            return HealthReader.missing(MainActivity.this);
        }

        @JavascriptInterface
        public String healthStatus() {
            return HealthReader.status(MainActivity.this);
        }

        @JavascriptInterface
        public void healthConnect() {
            runOnUiThread(() -> requestPermissions(HealthReader.PERMISSIONS, REQ_HEALTH));
        }

        @JavascriptInterface
        public void healthSettings() {
            runOnUiThread(() -> {
                try {
                    Intent i = new Intent("android.health.connect.action.MANAGE_HEALTH_PERMISSIONS");
                    i.putExtra(Intent.EXTRA_PACKAGE_NAME, getPackageName());
                    startActivity(i);
                } catch (Exception e) {
                    try {
                        startActivity(new Intent("android.health.connect.action.HEALTH_HOME_SETTINGS"));
                    } catch (Exception ignored) { }
                }
            });
        }

        /** Which app's numbers win when several share the same thing through Health Connect: "samsung" or "garmin". */
        @JavascriptInterface
        public void setHealthSource(String source) {
            prefs.edit().putString("healthSource", "garmin".equals(source) ? "garmin" : "samsung").apply();
        }

        /** scope: "today" (what the Today tab needs) or "stats" (everything, for the Stats tab). */
        @JavascriptInterface
        public void healthSync(String fromIso, String toIso, String scope) {
            HealthReader.read(MainActivity.this, fromIso, toIso, "stats".equals(scope) ? HealthReader.STATS : HealthReader.TODAY, io,
                    json -> js("window.__healthResult && window.__healthResult(" + json + ")"));
        }
    }

    @Override
    public void onConfigurationChanged(Configuration newConfig) {
        super.onConfigurationChanged(newConfig);
        applyTheme();
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("window.__appBack ? window.__appBack() : false", value -> {
            if (!"true".equals(value)) finish();
        });
    }
}
