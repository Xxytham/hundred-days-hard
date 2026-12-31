package app.hundreddayshard;

import android.app.Activity;
import android.app.ActivityManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.usage.UsageStatsManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.PowerManager;
import android.provider.Settings;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/**
 * Whether notifications can reach the person at all, and the screen that fixes what's in the way: Android's permission, a kind
 * switched off in Android, a phone that keeps the app from running in the background, or health data that can't be read while
 * it's closed. All of those used to fail without a word (v1.12). Also posts one of each kind to look at.
 */
final class Alerts {
    private static final String RUNS = "syncRuns", SINCE = "syncSince";
    private static final long DAY = 24 * 60 * 60 * 1000L;

    private Alerts() { }

    private static SharedPreferences prefs(Context c) { return c.getSharedPreferences("app", Context.MODE_PRIVATE); }

    /** The hourly check just ran: when, for the last day. */
    static void ran(Context c) { prefs(c).edit().putString(RUNS, runs(prefs(c).getString(RUNS, "[]"), System.currentTimeMillis())).apply(); }

    /** That one added, and the ones over a day old gone. */
    static String runs(String was, long now) {
        JSONArray out = new JSONArray();
        try {
            JSONArray l = new JSONArray(was);
            for (int i = Math.max(0, l.length() - 60); i < l.length(); i++) if (l.optLong(i) > now - DAY && l.optLong(i) <= now) out.put(l.optLong(i));
        } catch (Exception ignored) { }
        return out.put(now).toString();
    }

    /** The hourly check is on from now (or since before). */
    static void since(Context c, boolean on) {
        SharedPreferences p = prefs(c);
        if (on && p.getLong(SINCE, 0) == 0) p.edit().putLong(SINCE, System.currentTimeMillis()).apply();
        if (!on) p.edit().remove(SINCE).remove(RUNS).apply();
    }

    /** Has the phone kept it from running? It should run about every hour, less at night. Only known after a full day. */
    static boolean held(String runs, long since, long now) {
        if (since <= 0 || now - since < DAY) return false;
        int n = 0;
        try {
            JSONArray l = new JSONArray(runs);
            for (int i = 0; i < l.length(); i++) if (l.optLong(i) > now - DAY) n++;
        } catch (Exception ignored) { }
        return n < 4;
    }

    /** {"ok": Android lets the app post, "off": kinds switched off in Android, "held": the phone stops the hourly check, "bg": it
     *  can read health data while closed, "last": when it last ran, "n": times in a day, "free": no battery limits, "bucket"} */
    static String state(Context c) {
        JSONObject o = new JSONObject();
        try {
            NotificationManager nm = c.getSystemService(NotificationManager.class);
            Note.channels(c);
            JSONArray off = new JSONArray();
            for (String id : Note.KINDS) {
                NotificationChannel ch = nm.getNotificationChannel(id);
                if (ch != null && ch.getImportance() == NotificationManager.IMPORTANCE_NONE) off.put(id);
            }
            NotificationChannel live = nm.getNotificationChannel(Live.CHANNEL);
            if (live != null && live.getImportance() == NotificationManager.IMPORTANCE_NONE) off.put(Live.CHANNEL);
            String runs = prefs(c).getString(RUNS, "[]");
            JSONArray l = new JSONArray(runs);
            boolean free = c.getSystemService(PowerManager.class).isIgnoringBatteryOptimizations(c.getPackageName()), stopped = c.getSystemService(ActivityManager.class).isBackgroundRestricted();
            o.put("ok", Note.may(c) && nm.areNotificationsEnabled()).put("off", off)
                    .put("held", stopped || !free && held(runs, prefs(c).getLong(SINCE, 0), System.currentTimeMillis()))
                    .put("bg", HealthReader.inBackground(c)).put("last", l.length() == 0 ? 0 : l.optLong(l.length() - 1)).put("n", l.length()).put("free", free)
                    .put("bucket", c.getSystemService(UsageStatsManager.class).getAppStandbyBucket());
        } catch (Exception ignored) { }
        return o.toString();
    }

    /** The screen that puts it right. "off": the app's notifications in Android, or one kind of them. "held": Android's own
     *  question about running in the background, or the app's page in the phone's settings when it's stopped outright. */
    static void fix(Activity a, String what, String kind) {
        List<Intent> tries = new ArrayList<>();
        Uri me = Uri.parse("package:" + a.getPackageName());
        if ("held".equals(what)) {
            if (!a.getSystemService(ActivityManager.class).isBackgroundRestricted()) tries.add(new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, me));
        } else {
            if (kind != null && !kind.isEmpty()) tries.add(new Intent(Settings.ACTION_CHANNEL_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, a.getPackageName()).putExtra(Settings.EXTRA_CHANNEL_ID, kind));
            tries.add(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, a.getPackageName()));
        }
        tries.add(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, me));
        for (Intent i : tries) try { a.startActivity(i); return; } catch (Exception ignored) { }
    }

    /** One to look at, with today's own numbers. It comes the way a real one does, and nothing is marked as said. */
    static void show(Context c, String kind, String version, String name, String about) {
        try {
            JSONObject s = Today.read(c);
            Today.roll(s);
            if ("updates".equals(kind)) { Note.update(c, version, name, about); return; }
            if ("cheers".equals(kind)) { Note.cheer(c, name.isEmpty() ? "Them" : name, about, "race"); return; }
            if ("board".equals(kind)) { Duo.show(c, name); return; }
            if ("evening".equals(kind)) {
                if (Left.tasks(s).isEmpty()) { // everything's done: as it would look with the day ahead
                    JSONArray t = s.optJSONArray("tasks");
                    for (int i = 0; t != null && i < t.length(); i++) t.getJSONObject(i).put("d", 0);
                    s.put("steps", 0).put("sleepMin", 0).put("protein", 0);
                }
                Note.evening(c, s, false);
                return;
            }
            s.put("steps", Math.max(Today.num(s, "steps"), s.optDouble("stepsTarget", 10000)));
            Note.day(c, s, Collections.singletonList("steps"), false, false, false, true);
        } catch (Exception ignored) { }
    }
}
