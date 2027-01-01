package app.hundreddayshard;

import android.app.NotificationManager;
import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.Calendar;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Updates while the app is closed (Update has the steps). Three jobs: about every hour, with a connection, it asks GitHub
 * for the newest release (an answer of a few bytes when it's the same one); a new one is downloaded over Wi-Fi; and it goes in
 * about a minute after the phone is locked, or once it has been put down (v1.21); one that only changes the page, a minute after the app
 * is left (v1.30). Android runs all three when it's up anyway, and none on a low battery.
 *
 * Switched off, or where Android wants a tap, it says so instead: one notification per version, in the daytime only. Tapping
 * it opens the app and starts the update. A version the app has already shown its own note for isn't announced (seen()). With
 * Settings, Notifications, Updates off nothing is said at all; the note on Now is still there.
 */
public class UpdateJob extends JobService {
    private static final int HOW = 3; // the check's own settings below: a different number sets it up again on phones that have it already
    private static final String LATEST = "https://api.github.com/repos/Xxytham/hundred-days-hard/releases/latest", TOLD = "updateTold";
    private static final ExecutorService IO = Executors.newSingleThreadExecutor();

    static void schedule(Context c) {
        try {
            JobScheduler js = c.getSystemService(JobScheduler.class);
            if (js == null) return;
            if (js.getPendingJob(Update.CHECK) == null || Update.prefs(c).getInt("how", 0) != HOW) {
                js.schedule(new JobInfo.Builder(Update.CHECK, new ComponentName(c, UpdateJob.class))
                        .setPeriodic(60 * 60 * 1000L, 30 * 60 * 1000L) // any time in the second half of the hour: whenever the phone is up for something else
                        .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                        .setRequiresBatteryNotLow(true)
                        .setPersisted(true)
                        .build());
                Update.prefs(c).edit().putInt("how", HOW).apply();
            }
            Update.next(c);
        } catch (Exception ignored) { }
    }

    /** The app shows this version itself, or is on it: nothing to announce, and an announcement already up goes away. */
    static void seen(Context c, String version) {
        prefs(c).edit().putString(TOLD, version).apply();
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        if (nm != null) nm.cancel(Note.UPDATE);
    }

    private static SharedPreferences prefs(Context c) { return c.getSharedPreferences("app", Context.MODE_PRIVATE); }

    private volatile Thread getting; // the download, to stop it when Android takes the job back

    @Override
    public boolean onStartJob(JobParameters params) {
        IO.execute(() -> {
            boolean again = false, put = params.getJobId() == Update.PUT;
            try {
                switch (params.getJobId()) {
                    case Update.GET: again = !get(this); break;
                    case Update.PUT: // something's going, or the screen is still on: in a minute or two, for as long as the app was just left. Then once the phone's put down
                        boolean left = params.getExtras().getInt("left") == 1;
                        again = !Update.away(this) && Update.ready(this) != null && Update.stopped(this) == null && (!left || Update.soon(this));
                        break;
                    default: check(this);
                }
            } catch (Throwable ignored) { // no connection, or GitHub is busy: the next one says it
            } finally {
                jobFinished(params, again);
                if (put && !again) Update.next(this);
            }
        });
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters params) {
        Thread t = getting;
        if (params.getJobId() == Update.GET && t != null) t.interrupt();
        return true;
    }

    /** The download. False to try again later: what's there already is kept. */
    private boolean get(Context c) {
        SharedPreferences p = Update.prefs(c);
        p.edit().putInt("gets", p.getInt("gets", 0) + 1).commit();
        getting = Thread.currentThread();
        try {
            Update.get(c, null);
        } catch (Update.Stopped e) { // it isn't what it should be
            if (!"current".equals(e.who) && p.getInt("gets", 0) > 1) Update.stop(c, e.who, false); // twice the same: the note in the app says it
            return "current".equals(e.who) || p.getInt("gets", 0) > 1;
        } catch (Exception e) {
            if (String.valueOf(e.getMessage()).contains("ENOSPC")) { Update.stop(c, "room", true); return true; }
            return p.getInt("gets", 0) >= Update.GETS;
        } finally {
            getting = null;
            Thread.interrupted();
        }
        if (MainActivity.visible) Update.next(c); else Update.left(c);
        announce(c);
        return true;
    }

    private static void check(Context c) throws Exception {
        String[] said = fetch(c);
        if (said != null) {
            Update.found(c, Update.release(new JSONObject(said[0]), Update.installed(c)));
            Update.prefs(c).edit().putString("etag", said[1]).apply(); // only once it's written down
        }
        Update.next(c);
        announce(c);
    }

    /** Says there's one, when it won't go in by itself. That's only sure once it's here. */
    private static void announce(Context c) {
        JSONObject r = Update.known(c), stop = Update.stopped(c);
        if (r == null || stop != null && !"ask".equals(stop.optString("who")) || Page.bad(c, r.optString("v"))) return; // said already, or not worth saying
        if (stop == null && Update.auto(c) && (Update.quiet(c) || Update.ready(c) == null && Update.prefs(c).getInt("gets", 0) < Update.GETS || Update.page(c))) return; // on its way by itself
        ready(c, r);
    }

    /** Once for a version, by day, and not with the switch off. At night the next check in the morning says it. */
    static void ready(Context c, JSONObject r) {
        int hour = Calendar.getInstance().get(Calendar.HOUR_OF_DAY);
        if (MainActivity.visible || !Note.wants(c, "updates") || hour < 9 || hour >= 21 || r.optString("v").equals(prefs(c).getString(TOLD, ""))) return;
        Note.update(c, r.optString("v"), r.optString("name"), r.optString("about"));
        prefs(c).edit().putString(TOLD, r.optString("v")).apply();
    }

    /** What GitHub calls the latest release, and its mark; or null when it's the one it said last time. */
    private static String[] fetch(Context c) throws Exception {
        String tag = Update.prefs(c).getString("etag", "");
        HttpURLConnection h = (HttpURLConnection) new URL(LATEST).openConnection();
        try {
            h.setConnectTimeout(15000);
            h.setReadTimeout(15000);
            h.setUseCaches(false);
            h.setRequestProperty("Accept", "application/vnd.github+json");
            h.setRequestProperty("User-Agent", "100-days-hard"); // nothing about the phone
            if (!tag.isEmpty()) h.setRequestProperty("If-None-Match", tag);
            if (h.getResponseCode() == 304) return null;
            if (h.getResponseCode() != 200) throw new Exception("status " + h.getResponseCode());
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] b = new byte[8192];
            try (InputStream in = h.getInputStream()) {
                for (int n; (n = in.read(b)) > 0 && out.size() < 1 << 20; ) out.write(b, 0, n);
            }
            String e = h.getHeaderField("ETag");
            return new String[] {new String(out.toByteArray(), StandardCharsets.UTF_8), e == null ? "" : e};
        } finally {
            h.disconnect();
        }
    }

    /** What a release is called: {version, name, what's in it}, the last two may be empty; or null when it isn't newer or its APK isn't up yet. Its name
     *  is like "v1.13 · The Party update: pass the phone around", up to five words before the colon. Only JSON in here, so it runs on a computer too. */
    static String[] words(JSONObject rel, String installed) {
        String v = rel.optString("tag_name").replaceFirst("^v", "");
        if (rel.optBoolean("draft") || rel.optBoolean("prerelease") || !newer(v, installed)) return null;
        JSONArray files = rel.optJSONArray("assets");
        boolean apk = false;
        for (int i = 0; files != null && i < files.length(); i++) apk |= files.optJSONObject(i) != null && files.optJSONObject(i).optString("name").endsWith(".apk");
        if (!apk) return null;
        String about = rel.optString("name").replaceFirst("^100 Days Hard\\s*", "").replaceFirst("^v?\\d+(\\.\\d+)*\\s*", "").replaceFirst("^[·—–:-]\\s*", "").trim(), name = "";
        java.util.regex.Matcher m = java.util.regex.Pattern.compile("^([A-Z0-9][^:\\s]*(?: [^:\\s]+){0,4}): (.+)$").matcher(about);
        if (m.matches()) { name = m.group(1); about = m.group(2); }
        if (!about.isEmpty()) about = about.substring(0, 1).toUpperCase(java.util.Locale.US) + about.substring(1);
        return new String[] {v, name, about};
    }

    /** Is version a later than b? Numbers only: 1.10 comes after 1.9.2. */
    static boolean newer(String a, String b) {
        String[] x = nums(a), y = nums(b);
        if (x.length == 0 || y.length == 0) return false;
        for (int i = 0; i < Math.max(x.length, y.length); i++) {
            int p = i < x.length ? Integer.parseInt(x[i]) : 0, q = i < y.length ? Integer.parseInt(y[i]) : 0;
            if (p != q) return p > q;
        }
        return false;
    }

    private static String[] nums(String v) {
        java.util.regex.Matcher m = java.util.regex.Pattern.compile("^v?(\\d{1,6}(?:\\.\\d{1,6})*)").matcher(v == null ? "" : v);
        return m.find() ? m.group(1).split("\\.") : new String[0];
    }
}
