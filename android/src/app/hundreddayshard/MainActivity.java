package app.hundreddayshard;

import android.app.Activity;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.app.ActivityOptions;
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
    private static final int REQ_ROUTE = 8;
    private static final int REQ_KEEP = 9; // where a copy of the backup is kept
    static volatile boolean visible = false; // goal notifications stay quiet while the app is on screen
    private static final String BACKUP_NAME = "100-days-hard-backup.json";
    static final String BACKUP_DIR = Environment.DIRECTORY_DOWNLOADS + "/100 Days Hard";

    private WebView web;
    private RepSensor reps; // the push-up counter's sensors, while it's counting
    private MoveSensor moves; // the same for squats and sit-ups
    private LaySensor lays; // while a workout's log is up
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
        if (black(theme())) setTheme(R.style.AppThemeOnyx);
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
        s.setMediaPlaybackRequiresUserGesture(false); // a cheer that was waiting lands by itself, and is heard
        setVolumeControlStream(android.media.AudioManager.STREAM_MUSIC); // the volume keys are for the app's own sounds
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
                if (early && page != 0 && page == Page.on(MainActivity.this)) { early = false; Page.late(MainActivity.this); } // left before it said anything, and it went down all the same
                long now = SystemClock.elapsedRealtime();
                if (now - goneAt < 60000) return false;
                goneAt = now;
                boolean seen = visible;
                loaded = false;
                died = true;
                if (reps != null) reps.stop();
                if (moves != null) moves.stop();
                if (lays != null) lays.stop();
                root.removeView(web);
                web.destroy();
                if (seen) startActivity(new Intent(MainActivity.this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK));
                else finish(); // not on screen: it opens afresh next time
                return true;
            }
        });
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);

        readShortcut(getIntent());
        if (!opened) Update.opening(this); // a newer page is here already: it's the one that opens
        opened = true;
        String url = Page.open(this);
        page = Page.on(this);
        version = Page.version(this);
        here = this;
        if (state != null && !afresh && state.getLong("page", -1) == page) web.restoreState(state);
        else web.loadUrl(url);
        afresh = false;
        root.postDelayed(waiting, PAGE_WAIT);
    }

    // ---------- the page, when it isn't the one that was installed (Page) ----------
    private static final long PAGE_WAIT = 12000; // the first start of a page takes a second or two; the slowest phone, a few
    private static volatile MainActivity here = null;
    private volatile long page = 0; // the one that's open, by its code
    private volatile String version = "";

    /** Another page is the one to open since a moment ago. Behind something else it opens at once, so it's there when the app comes back. */
    static void turned() {
        MainActivity a = here;
        if (a != null) a.runOnUiThread(() -> { if (!a.isDestroyed() && Page.on(a) != a.page && Update.still(a)) a.turn(); });
    }

    /** The screen starts over with the page that's the one to open now, exactly as when the app is opened: a browser part of its own, never
     *  one page after another in the same. Android keeps what's on the screen until the new one is drawn. */
    private void turn() {
        if (isFinishing() || isDestroyed() || afresh) return;
        root.removeCallbacks(waiting);
        afresh = true;
        setIntent(new Intent(Intent.ACTION_MAIN).setClass(this, MainActivity.class)); // what it was opened for has been done
        recreate();
        new android.os.Handler(android.os.Looper.getMainLooper()).postDelayed(() -> afresh = false, 5000); // should Android not have done it: the next time isn't held up
    }

    private static boolean afresh = false; // it's starting over
    private static boolean opened = false; // in this process: only a start from nothing changes the page as it opens

    private static volatile int empties = 0;
    private boolean died = false; // the page's process went: that counts against a page that hasn't said it's up
    private boolean early = false; // this start doesn't count against it: it was left before it could say so

    /** What's logged didn't come up with the page, which did nothing then. It opens again, a little later each time. After the fifth time it's really gone, and the page starts afresh. */
    private void empty() {
        int n = ++empties;
        if (Page.wasUp(this)) Page.early(this); // a page that has worked here isn't to blame. One that never has makes way as it opens for the third time
        if (n == 5) getSharedPreferences("app", MODE_PRIVATE).edit().remove("backupUri").commit(); // it starts afresh: its backup is a new file, and the last whole one stays
        root.postDelayed(() -> { if (!isDestroyed()) turn(); }, 60L * n * n);
    }

    /** The page that's open was taken in without an install, and hasn't said it's up yet. One that's only waiting to be opened isn't judged. */
    private boolean doubtful() { return page != 0 && page == Page.on(this) && !Page.isUp(this); }

    /** It hasn't said it's up. While the app is on the screen that's its last chance: the one before it opens again. */
    private final Runnable waiting = new Runnable() {
        @Override
        public void run() {
            if (isDestroyed() || !doubtful()) return;
            if (!visible) { root.postDelayed(this, PAGE_WAIT); return; }
            Page.back(MainActivity.this);
            turn();
        }
    };

    // Long-pressing the app icon offers "Log Push day" and so on (dynamic shortcuts the page sends, setShortcuts());
    // a notification opens Today.
    private void readShortcut(Intent i) {
        Uri d = i == null ? null : i.getData();
        if (d == null || !"hundreddayshard".equals(d.getScheme())) return;
        if (d.getHost() != null && d.getHost().matches("today|update|race|workout|new|fix")) { shortcut = d.getHost(); return; } // a notification or the widget: Now, the update, the leaderboard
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
        if (lays != null) lays.stop();
    }

    @Override
    protected void onStop() {
        super.onStop();
        // Gone before the page could say what's going. Not when it's this app that came up over it (onRenderProcessGone)
        if (!loaded) io.execute(() -> { if (!visible) Live.back(this); });
        if (!loaded && !died && !early && doubtful()) { early = true; Page.early(this); }
        root.postDelayed(MainActivity::turned, 4000); // taken in already, and its page was closed before it could take over. By then the page has said what's going
        io.execute(() -> { if (!visible) Update.left(this); }); // an update that's here goes in about a minute from now, once the screen is off
    }

    @Override
    protected void onDestroy() {
        root.removeCallbacks(waiting);
        if (here == this) here = null;
        if (isChangingConfigurations()) { // another one of these is taking over: this page mustn't go on, or two would write to one storage
            root.removeView(web);
            web.destroy();
        }
        super.onDestroy();
    }

    @Override
    protected void onResume() {
        super.onResume();
        visible = true;
        if (doubtful()) { root.removeCallbacks(waiting); root.postDelayed(waiting, PAGE_WAIT); }
        io.execute(() -> { if (visible) Live.away(this); }); // the workout's own screen has it now, unless it's been left again by the time this runs
        if (loaded) js("window.__onResume && window.__onResume()");
    }

    private void js(String code) {
        runOnUiThread(() -> web.evaluateJavascript(code, null));
    }

    /** The black ones: Onyx, and the limited themes, which go by its rules for the bars, the launch screen and night mode. */
    private static boolean black(String t) { return "onyx".equals(t) || Art.edition(t); }

    // The theme picked in the app's Settings: "auto" (the phone's), "light", "dark", "onyx" (true black) or a limited one ("ny27")
    private String theme() { return getSharedPreferences("app", MODE_PRIVATE).getString("theme", "auto"); }

    private boolean isDark() {
        String t = theme();
        if (!"auto".equals(t)) return !"light".equals(t);
        return (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK)
                == Configuration.UI_MODE_NIGHT_YES;
    }

    private void applyTheme() {
        boolean dark = isDark();
        int bg = "ny27".equals(theme()) ? Color.parseColor("#03050C") : black(theme()) ? Color.BLACK : dark ? Color.parseColor("#141518") : Color.parseColor("#F4F4F2");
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
                new Thread(() -> { if (Keep.again(this, next[0])) js("window.__keptAgain && window.__keptAgain()"); }).start(); // the copy in Drive takes its own time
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
        // The question about routes closed by itself (that session is gone): the long way
        if (requestCode == REQ_ROUTE && resultCode != RESULT_OK && SystemClock.uptimeMillis() - healthAskedAt < 1000) healthHome(ROUTES_WAY);
        if (requestCode == REQ_TEXT && (resultCode != RESULT_OK || data == null || data.getData() == null)) { js("window.__pickedText && window.__pickedText(null)"); return; }
        if ((requestCode != REQ_RESTORE && requestCode != REQ_TEXT && requestCode != REQ_KEEP) || resultCode != RESULT_OK || data == null || data.getData() == null) return;
        Uri uri = data.getData();
        if (requestCode == REQ_KEEP) { js("window.__keepPicked && window.__keepPicked(" + Keep.picked(this, data) + ")"); return; }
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
        // Refused twice, Android answers no by itself, at once: then Health Connect's own page is the way
        boolean no = false; // no answers at all: another question was up
        for (int r : results) if (r != PackageManager.PERMISSION_GRANTED) no = true;
        if (no && SystemClock.uptimeMillis() - healthAskedAt < 600) healthHome("Tap App permissions, then 100 Days Hard");
    }

    private long healthAskedAt = 0; // when Health Connect's question was last asked for

    /** Health Connect's front page (an app isn't let any further in), with where to go from there. */
    private void healthHome(String way) {
        try {
            startActivity(new Intent("android.health.connect.action.HEALTH_HOME_SETTINGS"));
            if (way != null) android.widget.Toast.makeText(getApplicationContext(), way, android.widget.Toast.LENGTH_LONG).show();
        } catch (Exception ignored) { }
    }

    private static final String ROUTES_WAY = "App permissions, 100 Days Hard, Additional access, Access exercise routes";

    // ---------- updates by tap, with the app open (Update has the steps, and does the ones with it closed) ----------
    private static final String ACTION_INSTALLED = "app.hundreddayshard.INSTALL_STATUS";
    private volatile boolean updating = false;
    private volatile int installing = -1; // the installer's number for the update it was last given

    /** Something stopped it: what, in words (Stop.says()), for the note. */
    private void updateStopped(String who) {
        try {
            js("window.__updateState && window.__updateState(" + new JSONObject().put("state", "stopped").put("says", Stop.says(this, who)) + ")");
        } catch (Exception ignored) { }
    }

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

    /** rel: the version to get ({v, name, about, url, size, sha}); before: everything the page has, as a backup, or empty. */
    private void startUpdate(String rel, String before) {
        if (updating) return;
        if ("going".equals(updateStep())) { updateState("confirm", 100, null); return; } // it's being installed: another try would call it off
        updating = true;
        new Thread(() -> { // not on io, where health reads, backups and the coach would wait for it to finish
            boolean got = false; // downloaded: from there on it's the phone that won't take it
            try {
                Update.again(this); // a tap starts afresh, whatever stopped it before
                Update.found(this, new JSONObject(rel));
                Update.get(this, pct -> updateState("downloading", pct, null));
                java.io.File apk = Update.sound(this);
                if (apk == null) throw new Update.Stopped("file");
                got = true;
                if (Page.fits(this, apk)) { // no install: the new page takes this one's place as soon as it says so (updateGo()), or once the app is left
                    updateState("page", 100, null);
                    if (!before.isEmpty()) Update.keep(this, before);
                    String was = Update.installed(this);
                    boolean in = false;
                    try {
                        Page.take(this, apk, rel);
                        in = true;
                    } catch (Exception e) {
                        if (String.valueOf(e.getMessage()).contains("ENOSPC")) throw e;
                        Page.unfit(this, new JSONObject(rel).optString("v")); // not on this phone: installed, as before v1.30
                    }
                    if (in) {
                        Update.prefs(this).edit().putString("from", was).putString("by", "tap").commit();
                        Update.replaced(this);
                        updating = false;
                        updateState("turn", 100, null);
                        turned(); // left meanwhile
                        return;
                    }
                }
                if (!getPackageManager().canRequestPackageInstalls()) throw new Update.Stopped(Stop.who(this, PackageInstaller.STATUS_FAILURE, "", "", false)); // the switch, or what keeps it off
                updateState("installing", 100, null);
                if (!before.isEmpty()) {
                    Update.hand(this, before);
                    Update.keep(this, before);
                }
                Update.prefs(this).edit().putString("from", Update.installed(this)).putString("by", "tap").commit();
                Intent done = new Intent(this, MainActivity.class).setAction(ACTION_INSTALLED);
                Bundle may = null; // the new version may open by itself, if Android lets it
                if (Build.VERSION.SDK_INT >= 35) may = ActivityOptions.makeBasic().setPendingIntentCreatorBackgroundActivityStartMode(ActivityOptions.MODE_BACKGROUND_ACTIVITY_START_ALLOWED).toBundle();
                installing = 0;
                installing = Update.put(this, apk, PendingIntent.getActivity(this, 7, done, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_MUTABLE, may).getIntentSender());
            } catch (Update.Stopped e) {
                updating = false;
                if (e.who.equals("current")) { updateState("current", 100, null); return; }
                Update.stop(this, e.who, false);
                updateStopped(e.who);
            } catch (Exception e) {
                updating = false;
                String m = String.valueOf(e.getMessage()), who = Stop.who(this, PackageInstaller.STATUS_FAILURE, m, "", false);
                if (!got && !who.equals("room")) { updateState("failed", 0, m); return; } // the connection
                Update.stop(this, who, false);
                updateStopped(who);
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
                try { startActivity(confirm); return; } catch (Exception ignored) { }
            }
        }
        if (status == PackageInstaller.STATUS_SUCCESS) { updateState("done", 100, null); return; } // Android restarts the app with the new version
        String who = UpdateReceiver.who(this, intent, status);
        if (!who.equals("cancelled")) Update.stop(this, who, false);
        updateStopped(who);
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

        /** The head to head, for while the app is closed (Duo): cheers, and training together from the lock screen. "" = nobody. */
        @JavascriptInterface
        public void duo(String json) { io.execute(() -> Duo.from(MainActivity.this, json)); }

        /** Cheers given from a notification, [{id: which of them (the id in duo()), k: what for, at}], until the page has said it has them. */
        @JavascriptInterface
        public String cheersGiven() { return Duo.given(MainActivity.this); }

        @JavascriptInterface
        public void cheersTaken(String json) { Duo.givenTaken(MainActivity.this, json); }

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

        /** What the phone knows about updates: {auto, quiet: it can go in without Android asking, waits: one to be installed waits for a tap, ready: downloaded, stop: what stopped it
         *  (Stop.says()), fresh: the version that has just come in, told: a notification says so}. */
        @JavascriptInterface
        public String updateInfo() {
            JSONObject o = new JSONObject();
            try {
                Update.replaced(MainActivity.this);
                JSONObject stop = Update.stopped(MainActivity.this);
                o.put("auto", Update.auto(MainActivity.this)).put("quiet", Update.quiet(MainActivity.this)).put("ready", Update.ready(MainActivity.this) != null)
                        .put("page", Update.page(MainActivity.this)).put("waits", true).put("bad", Page.bad(MainActivity.this, String.valueOf(Update.known(MainActivity.this) == null ? "" : Update.known(MainActivity.this).optString("v"))))
                        .put("fresh", Update.prefs(MainActivity.this).getString("fresh", "")).put("told", Note.updateUp(MainActivity.this));
                if (stop != null && !stop.optString("who").equals("ask")) o.put("stop", Stop.says(MainActivity.this, stop.optString("who")));
            } catch (Exception ignored) { }
            return o.toString();
        }

        /** Settings, "Update automatically". */
        @JavascriptInterface
        public void updateAuto(boolean on) {
            if (on == Update.auto(MainActivity.this)) return;
            Update.prefs(MainActivity.this).edit().putBoolean("auto", on).commit();
            io.execute(() -> Update.next(MainActivity.this));
        }

        /** The page found a newer version: {v, name, about, url, size, sha}. */
        @JavascriptInterface
        public void updateFound(String rel) {
            io.execute(() -> { try { Update.found(MainActivity.this, new JSONObject(rel)); } catch (Exception ignored) { } });
        }

        /** The page is leaving: something's going until then that an update must not cut short (0: nothing), and there's data to copy first. */
        @JavascriptInterface
        public void updateHold(double until, boolean data) {
            Update.prefs(MainActivity.this).edit().putLong("hold", (long) until).putBoolean("data", data).commit();
        }

        /** Gets this version and installs it now. Answers through window.__updateState. */
        @JavascriptInterface
        public void updateNow(String rel, String before) { startUpdate(rel, before == null ? "" : before); }

        /** The new page may take this one's place now. */
        @JavascriptInterface
        public void updateGo() { runOnUiThread(() -> { if (Page.on(MainActivity.this) != page) turn(); }); }

        /** Something was logged on this phone, as far as the page last said. */
        @JavascriptInterface
        public boolean dataKnown() { return empties < 5 && Update.prefs(MainActivity.this).getBoolean("data", false); }

        /** The page finds nothing at all where everything is kept, and stops there. */
        @JavascriptInterface
        public void storageEmpty() { runOnUiThread(MainActivity.this::empty); }

        /** The page is up: everything in it has run, and there's something on the screen. */
        @JavascriptInterface
        public void pageUp() { empties = 0; Page.up(MainActivity.this, page); }

        /** What the version before this one had a moment before it was replaced, once. */
        @JavascriptInterface
        public String updateBefore() { return Update.handed(MainActivity.this); }

        /** What's new has been seen, or put away. */
        @JavascriptInterface
        public void updateNewsSeen() {
            Update.prefs(MainActivity.this).edit().putString("fresh", "").apply();
            getSystemService(android.app.NotificationManager.class).cancel(Note.UPDATE);
        }

        /** Android's prompt went away without a word. */
        @JavascriptInterface
        public String updateEnded() {
            String who = Stop.who(MainActivity.this, PackageInstaller.STATUS_FAILURE_ABORTED, "User rejected", "", false);
            if (!who.equals("cancelled")) Update.stop(MainActivity.this, who, false);
            return Stop.says(MainActivity.this, who).toString();
        }

        /** The screen that puts it right (Stop.open()). False if none would open. */
        @JavascriptInterface
        public boolean openStop(String who, boolean wide) {
            java.util.concurrent.FutureTask<Boolean> t = new java.util.concurrent.FutureTask<>(() -> Stop.open(MainActivity.this, who, wide));
            runOnUiThread(t);
            try { return t.get(3, java.util.concurrent.TimeUnit.SECONDS); } catch (Exception e) { return false; }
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
            runOnUiThread(() -> { if (!AutoBlocker.open(MainActivity.this)) Stop.open(MainActivity.this, "maybe", true); });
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

        /** What the phone does in your hand: a score like "c60 l30@45" (see Feel). A new one takes over from the one before. */
        @JavascriptInterface
        public void feel(String score) { Feel.play(MainActivity.this, score); }

        @JavascriptInterface
        public void feelStop() { Feel.stop(MainActivity.this); }

        /** What this phone's motor can do, in words. */
        @JavascriptInterface
        public String feelAbout() { return Feel.about(MainActivity.this); }

        /** The push-up counter: sensor readings to window.__rep, and the screen kept on, until repStop(). */
        @JavascriptInterface
        public void repStart() {
            runOnUiThread(() -> { if (reps == null) reps = new RepSensor(MainActivity.this, MainActivity.this::js); reps.start(); });
        }

        @JavascriptInterface
        public void repStop() {
            runOnUiThread(() -> { if (reps != null) reps.stop(); });
        }

        /** A workout's log is up: is the phone lying somewhere, or in a hand (LaySensor), to window.__lay, until layStop(). */
        @JavascriptInterface
        public void layStart() {
            runOnUiThread(() -> { if (lays == null) lays = new LaySensor(MainActivity.this, MainActivity.this::js); lays.start(); });
        }

        @JavascriptInterface
        public void layStop() {
            runOnUiThread(() -> { if (lays != null) lays.stop(); });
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

        /** Whether the phone rings out loud, not on silent or vibrate: the small sounds are only made when it does. */
        @JavascriptInterface
        public boolean loud() {
            try { return ((android.media.AudioManager) getSystemService(AUDIO_SERVICE)).getRingerMode() == android.media.AudioManager.RINGER_MODE_NORMAL; } catch (Exception e) { return true; }
        }

        /** The page's theme, so the bars, the background behind the page and the launch screen match it (kept for the next open). */
        @JavascriptInterface
        public void setTheme(String t) {
            final String v = "light".equals(t) || "dark".equals(t) || black(t) ? t : t == null || t.isEmpty() || "auto".equals(t) ? "auto" : "onyx"; // a limited theme from after this app: they're all black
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
                        getSplashScreen().setSplashScreenTheme(black(v) ? R.style.AppThemeOnyx : R.style.AppTheme);
                    } catch (Exception ignored) { }
                }
                applyTheme();
            });
        }

        /** This app knows the limited themes (v1.35). Without it the page says "onyx" instead. */
        @JavascriptInterface
        public boolean editions() { return true; }

        /** Keeps the screen on while a hold is being timed. */
        @JavascriptInterface
        public void keepAwake(boolean on) {
            runOnUiThread(() -> {
                if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            });
        }

        /** The Easter egg's smashed screen: HDR on for its glare (brighter than the page's white), off again after. */
        @JavascriptInterface
        public void hdr(boolean on) {
            if (Build.VERSION.SDK_INT < 26) return;
            runOnUiThread(() -> {
                try {
                    if (Build.VERSION.SDK_INT >= 35) getWindow().setDesiredHdrHeadroom(0f); // as much as the screen has
                    getWindow().setColorMode(on ? android.content.pm.ActivityInfo.COLOR_MODE_HDR : android.content.pm.ActivityInfo.COLOR_MODE_DEFAULT);
                } catch (Exception ignored) { }
            });
        }

        /**
         * The same for something that stays: your line on the Leaderboard, for as long as you're ahead and looking at it. With a small
         * headroom (three times the page's white, from Android 15), so the screen doesn't turn everything else down for it.
         */
        @JavascriptInterface
        public void hdrSoft(boolean on) {
            if (Build.VERSION.SDK_INT < 34) return; // no pictures brighter than white before Android 14
            runOnUiThread(() -> {
                try {
                    if (Build.VERSION.SDK_INT >= 35) getWindow().setDesiredHdrHeadroom(on ? 3f : 0f);
                    getWindow().setColorMode(on ? android.content.pm.ActivityInfo.COLOR_MODE_HDR : android.content.pm.ActivityInfo.COLOR_MODE_DEFAULT);
                } catch (Exception ignored) { }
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
                o.put("drive", Keep.info(MainActivity.this));
                return o.toString();
            } catch (Exception e) {
                return "{}";
            }
        }

        /** Everything as it is, put aside right before a restore. */
        @JavascriptInterface
        public boolean keepBefore(String json) {
            return Keep.before(MainActivity.this, json);
        }

        /** A copy somewhere else, kept up to date: asks where, or stops. */
        @JavascriptInterface
        public void driveKeep(boolean on) {
            if (!on) { Keep.off(MainActivity.this); return; }
            runOnUiThread(() -> {
                try { startActivityForResult(Keep.pick(), REQ_KEEP); } catch (Exception e) { js("window.__keepPicked && window.__keepPicked(false)"); }
            });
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
            return version; // the page's own: it can be newer than what was installed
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
            runOnUiThread(() -> {
                healthAskedAt = SystemClock.uptimeMillis();
                requestPermissions(HealthReader.ASK, REQ_HEALTH);
            });
        }

        /** GPS routes, for the distance of a row on the water: Android's own question about the last one without a distance.
         *  "Allow all routes" on it is the permission. */
        @JavascriptInterface
        public void healthRoutes() {
            runOnUiThread(() -> {
                String id = prefs.getString("rowRoute", "");
                healthAskedAt = SystemClock.uptimeMillis();
                try {
                    if (id.isEmpty()) healthHome(ROUTES_WAY);
                    else startActivityForResult(new Intent("android.health.connect.action.REQUEST_EXERCISE_ROUTE").putExtra("android.health.connect.extra.SESSION_ID", id), REQ_ROUTE);
                } catch (Exception e) {
                    healthHome(ROUTES_WAY);
                }
            });
        }

        @JavascriptInterface
        public void healthSettings() {
            runOnUiThread(() -> healthHome(null));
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
        out.putLong("page", page);
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("window.__appBack ? window.__appBack() : false", value -> {
            if (!"true".equals(value)) finish();
        });
    }
}
