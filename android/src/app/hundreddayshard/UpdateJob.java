package app.hundreddayshard;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.net.Uri;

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
 * Says so when there's an update, while the app is closed: every six hours or so, with a connection, it asks GitHub for the
 * newest release, and posts one notification per version, in the daytime only. Tapping it opens the app and starts the
 * update. A version the app has already shown its own banner for isn't announced (seen()).
 */
public class UpdateJob extends JobService {
    private static final int ID = 101, NOTE_ID = 8;
    private static final String LATEST = "https://api.github.com/repos/Xxytham/hundred-days-hard/releases/latest", TOLD = "updateTold", CHANNEL = "updates";
    private static final ExecutorService IO = Executors.newSingleThreadExecutor();

    static void schedule(Context c) {
        try {
            JobScheduler js = c.getSystemService(JobScheduler.class);
            if (js == null || js.getPendingJob(ID) != null) return;
            js.schedule(new JobInfo.Builder(ID, new ComponentName(c, UpdateJob.class))
                    .setPeriodic(6 * 60 * 60 * 1000L)
                    .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                    .setPersisted(true)
                    .build());
        } catch (Exception ignored) { }
    }

    /** The app shows this version itself, or is on it: nothing to announce, and an announcement already up goes away. */
    static void seen(Context c, String version) {
        prefs(c).edit().putString(TOLD, version).apply();
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        if (nm != null) nm.cancel(NOTE_ID);
    }

    private static SharedPreferences prefs(Context c) { return c.getSharedPreferences("app", Context.MODE_PRIVATE); }

    @Override
    public boolean onStartJob(JobParameters params) {
        IO.execute(() -> {
            try {
                check(this);
            } catch (Throwable ignored) { // no connection, or GitHub is busy: the next one says it
            } finally {
                jobFinished(params, false);
            }
        });
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters params) { return true; }

    private static void check(Context c) throws Exception {
        if (MainActivity.visible || c.checkSelfPermission("android.permission.POST_NOTIFICATIONS") != PackageManager.PERMISSION_GRANTED) return;
        int hour = Calendar.getInstance().get(Calendar.HOUR_OF_DAY);
        if (hour < 9 || hour >= 21) return;
        String[] w = words(new JSONObject(fetch()), c.getPackageManager().getPackageInfo(c.getPackageName(), 0).versionName);
        if (w == null || w[0].equals(prefs(c).getString(TOLD, ""))) return;
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        NotificationChannel ch = new NotificationChannel(CHANNEL, "Updates", NotificationManager.IMPORTANCE_DEFAULT);
        ch.setDescription("When there's a new version of the app");
        nm.createNotificationChannel(ch);
        PendingIntent open = PendingIntent.getActivity(c, 4, new Intent(Intent.ACTION_VIEW, Uri.parse("hundreddayshard://update"), c, MainActivity.class)
                .setFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        nm.notify(NOTE_ID, new Notification.Builder(c, CHANNEL).setSmallIcon(R.drawable.ic_stat).setColor(0xFFD4202C)
                .setContentTitle(w[1]).setContentText(w[2]).setStyle(new Notification.BigTextStyle().bigText(w[2]))
                .setContentIntent(open).setAutoCancel(true).build());
        prefs(c).edit().putString(TOLD, w[0]).apply();
    }

    private static String fetch() throws Exception {
        HttpURLConnection h = (HttpURLConnection) new URL(LATEST).openConnection();
        try {
            h.setConnectTimeout(15000);
            h.setReadTimeout(15000);
            h.setUseCaches(false);
            h.setRequestProperty("Accept", "application/vnd.github+json");
            h.setRequestProperty("User-Agent", "100-days-hard"); // nothing about the phone
            if (h.getResponseCode() != 200) throw new Exception("status " + h.getResponseCode());
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] b = new byte[8192];
            try (InputStream in = h.getInputStream()) {
                for (int n; (n = in.read(b)) > 0 && out.size() < 1 << 20; ) out.write(b, 0, n);
            }
            return new String(out.toByteArray(), StandardCharsets.UTF_8);
        } finally {
            h.disconnect();
        }
    }

    /** What to say about a release: {version, title, text}, or null when it isn't newer or its APK isn't up yet. Its name
     *  is like "v1.9.1 · Gold: push-ups in the Workout menu". Only JSON in here, so it runs on a computer too. */
    static String[] words(JSONObject rel, String installed) {
        String v = rel.optString("tag_name").replaceFirst("^v", "");
        if (rel.optBoolean("draft") || rel.optBoolean("prerelease") || !newer(v, installed)) return null;
        JSONArray files = rel.optJSONArray("assets");
        boolean apk = false;
        for (int i = 0; files != null && i < files.length(); i++) apk |= files.optJSONObject(i) != null && files.optJSONObject(i).optString("name").endsWith(".apk");
        if (!apk) return null;
        String about = rel.optString("name").replaceFirst("^100 Days Hard\\s*", "").replaceFirst("^v?\\d+(\\.\\d+)*\\s*", "").replaceFirst("^[·—–:-]\\s*", "").trim(), name = "";
        java.util.regex.Matcher m = java.util.regex.Pattern.compile("^([A-Z][A-Za-z]+): ?(.*)$").matcher(about);
        if (m.matches()) { name = m.group(1); about = m.group(2); }
        if (!about.isEmpty()) about = about.substring(0, 1).toUpperCase(java.util.Locale.US) + about.substring(1) + ". ";
        return new String[] {v, name.isEmpty() ? "Version " + v + " is ready" : "The " + name + " update is ready", about + "Tap to install."};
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
