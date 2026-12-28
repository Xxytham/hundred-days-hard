package app.hundreddayshard;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.VibrationAttributes;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.VibratorManager;
import android.util.Base64;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;

/**
 * The workout on the lock screen. While one's going and the app isn't on screen, a quiet ongoing notification has the next
 * set, the bar it goes on, the rest running since the last one, and a button that logs that set as planned and moves to the
 * next. On Android 16 it asks to be a live update, which Samsung puts in the Now Bar.
 *
 * The page is asleep meanwhile. As it leaves it hands over every set still to come ("live.json"), sets logged here go into a
 * list of their own ("liveLog"), written down before the button does anything else, and stay there until the page has saved
 * them and says so.
 *
 * With someone to train with (Duo), a set logged here goes across at once, and how far they are stands above the next set.
 */
public class Live extends BroadcastReceiver {
    static final String CHANNEL = "live";
    private static final int NOTE = 10, LOOK = 11;
    private static final String LOG = "liveLog", OFF = "liveOff", STATE = "live.json";

    // ---------- from the page ----------

    /** The page is leaving with a workout going: {id, d, y, name, at: when the last set was ticked, need: how long they usually
     *  rest after it (s), till: when it stops being a workout that's going, sets: [{e, k, n, g, u, w, r, kind?, t: the big words,
     *  s: the small ones, ask?: can't be logged from here, need, p?: its picture}], pics: {name: a PNG in base64}}. */
    static synchronized void from(Context c, String json, boolean onScreen) {
        try {
            JSONObject s = new JSONObject(json);
            s.put("i", 0);
            if (!write(c, s)) return;
            if (!onScreen) post(c, s);
        } catch (Exception ignored) { }
    }

    /** No workout going any more, or the switch is off. Sets the page hasn't taken yet stay. */
    static synchronized void end(Context c) {
        away(c);
        new File(c.getFilesDir(), STATE).delete();
        prefs(c).edit().remove(OFF).apply();
    }

    /** The app is on screen: the log itself has everything. */
    static synchronized void away(Context c) {
        c.getSystemService(NotificationManager.class).cancel(NOTE);
        c.getSystemService(AlarmManager.class).cancel(ready(c));
    }

    /** The app went away again before its page was up to hand anything over: what was there comes back. */
    static synchronized void back(Context c) {
        JSONObject s = read(c);
        if (s != null) post(c, s);
    }

    /** Is a workout going? As far as is known here: the page hands one over as it leaves, unless the lock screen is off for it. */
    static synchronized boolean going(Context c) {
        JSONObject s = read(c);
        return s != null && s.optLong("till") > System.currentTimeMillis();
    }

    static synchronized String log(Context c) { return prefs(c).getString(LOG, "[]"); }

    /** The page has saved these: only what came since stays. */
    static synchronized void taken(Context c, String json) {
        try {
            JSONArray was = new JSONArray(log(c)), got = new JSONArray(json), now = new JSONArray();
            for (int i = 0; i < was.length(); i++) {
                boolean in = false;
                for (int j = 0; j < got.length(); j++) in |= key(was.getJSONObject(i)).equals(key(got.getJSONObject(j)));
                if (!in) now.put(was.getJSONObject(i));
            }
            prefs(c).edit().putString(LOG, now.toString()).commit();
        } catch (Exception ignored) { }
    }

    private static String key(JSONObject o) { return o.optLong("t") + "|" + o.optString("e") + "|" + o.optInt("k"); }

    // ---------- the button, the buzz, swiped away ----------

    @Override
    public void onReceive(Context c, Intent i) {
        String what = i.getAction() == null ? "" : i.getAction();
        if (what.startsWith("log:")) { if (tick(c, i.getLongExtra("id", 0), i.getIntExtra("i", -1))) across(c, true); }
        else if (what.equals("ready")) { buzzReady(c); across(c, false); }
        else if (what.equals("off")) { // swiped away: not again for this workout. After 90 minutes without a set Android says the same, and then it may
            JSONObject s = read(c);
            if (s == null || s.optLong("till") > System.currentTimeMillis()) prefs(c).edit().putLong(OFF, i.getLongExtra("id", 0)).apply();
            away(c);
        } else if (what.equals("look")) c.getSystemService(NotificationManager.class).cancel(LOOK);
    }

    private static final java.util.concurrent.ExecutorService NET = java.util.concurrent.Executors.newSingleThreadExecutor(); // one after the other, so the newest is the last to arrive

    /** What was logged goes to whoever's training too, and theirs comes back. Not on the main thread: Android gives a tap about ten seconds. */
    private void across(Context c, boolean send) {
        JSONObject was = read(c);
        if (was == null || was.optJSONObject("duo") == null) return;
        PendingResult done = goAsync();
        NET.execute(() -> {
            try {
                JSONObject s = read(c); // with whatever was logged while the one before was on its way
                if (s == null) return;
                String say = Duo.live(c, s, send);
                if (say != null) with(c, s.optLong("id"), say);
            } catch (Throwable ignored) {
            } finally { done.finish(); }
        });
    }

    private static synchronized void with(Context c, long id, String say) {
        try {
            JSONObject s = read(c); // it may have moved on meanwhile
            if (s == null || MainActivity.visible || s.optLong("id") != id || say.equals(s.optString("with"))) return;
            s.put("with", say);
            if (write(c, s)) post(c, s);
        } catch (Exception ignored) { }
    }

    /** Logs the set that was shown, and says whether it did. at = its place in the list, so a second tap on the same button does nothing. */
    private static synchronized boolean tick(Context c, long id, int at) {
        try {
            JSONObject s = read(c);
            long now = System.currentTimeMillis();
            if (s == null || s.optLong("id") != id || s.optInt("i") != at) return false;
            if (now - s.optLong("here") < 1000) return false; // a double tap isn't two sets
            JSONArray sets = s.getJSONArray("sets");
            if (at < 0 || at >= sets.length()) return false;
            JSONObject x = sets.getJSONObject(at);
            if (x.optInt("ask") == 1) return false;
            JSONObject o = new JSONObject().put("id", id).put("d", s.optString("d")).put("y", s.optString("y")).put("e", x.optString("e")).put("k", x.optInt("k")).put("n", x.optString("n"))
                    .put("g", x.optString("g")).put("u", x.optString("u")).put("w", x.optDouble("w", 0)).put("r", x.optInt("r")).put("t", now / 1000);
            if (x.has("kind")) o.put("kind", x.optString("kind"));
            JSONArray log = new JSONArray(log(c));
            log.put(o);
            if (!prefs(c).edit().putString(LOG, log.toString()).commit()) return false; // not written down: the button stays as it is
            s.put("i", at + 1).put("at", now).put("here", now).put("need", x.optInt("need")).put("till", now + 90 * 60000L);
            Duo.set(s, x, now);
            write(c, s);
            buzz(c, new long[] {0, 45}, new int[] {0, 255});
            post(c, s);
            return true;
        } catch (Exception e) { return false; }
    }

    /** About when this person is usually ready for the next set. Never late: a buzz that comes minutes after says nothing. */
    private static synchronized void buzzReady(Context c) {
        JSONObject s = read(c);
        if (s == null || MainActivity.visible || s.optInt("i") >= s.optJSONArray("sets").length()) return;
        if (Math.abs(System.currentTimeMillis() - s.optLong("at") - s.optLong("need") * 1000) > 15000) return;
        buzz(c, new long[] {0, 90, 70, 280}, new int[] {0, 255, 0, 255});
    }

    private static void buzz(Context c, long[] t, int[] a) {
        try {
            Vibrator v = Build.VERSION.SDK_INT >= 31 ? ((VibratorManager) c.getSystemService(Context.VIBRATOR_MANAGER_SERVICE)).getDefaultVibrator() : (Vibrator) c.getSystemService(Context.VIBRATOR_SERVICE);
            if (v == null || !v.hasVibrator()) return;
            VibrationEffect e = v.hasAmplitudeControl() ? VibrationEffect.createWaveform(t, a, -1) : VibrationEffect.createWaveform(t, -1);
            // An app in the background may only buzz as something that matters now; a timer someone started is an alarm
            if (Build.VERSION.SDK_INT >= 33) v.vibrate(e, VibrationAttributes.createForUsage(VibrationAttributes.USAGE_ALARM));
            else v.vibrate(e, new android.media.AudioAttributes.Builder().setUsage(android.media.AudioAttributes.USAGE_ALARM).build());
        } catch (Exception ignored) { }
    }

    // ---------- the notification ----------

    static String channel(Context c) {
        NotificationChannel ch = new NotificationChannel(CHANNEL, "Workout", NotificationManager.IMPORTANCE_DEFAULT); // the lock screen can hide the silent kinds, so it's an ordinary one without a sound
        ch.setDescription("Your next set while a workout is going, with the rest running");
        ch.setSound(null, null);
        ch.enableVibration(false);
        ch.setShowBadge(false);
        ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        c.getSystemService(NotificationManager.class).createNotificationChannel(ch);
        return CHANNEL;
    }

    private static void post(Context c, JSONObject s) {
        long now = System.currentTimeMillis(), till = s.optLong("till");
        if (!Note.may(c) || till <= now || prefs(c).getLong(OFF, 0) == s.optLong("id") && s.optLong("id") != 0) { away(c); return; }
        c.getSystemService(NotificationManager.class).notify(NOTE, build(c, s, false));
        // The buzz when they're usually ready
        long due = s.optLong("at") + s.optLong("need") * 1000;
        AlarmManager am = c.getSystemService(AlarmManager.class);
        am.cancel(ready(c));
        if (s.optLong("need") > 0 && due > now + 2000 && s.optInt("i") < s.optJSONArray("sets").length()) try {
            if (Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms()) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, due, ready(c));
            else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, due, ready(c));
        } catch (Exception ignored) { }
    }

    static Notification build(Context c, JSONObject s, boolean look) {
        JSONArray sets = s.optJSONArray("sets");
        int i = s.optInt("i");
        JSONObject x = sets != null && i < sets.length() ? sets.optJSONObject(i) : null;
        long at = s.optLong("at"), id = s.optLong("id");
        Notification.Builder b = new Notification.Builder(c, channel(c));
        // Plain on purpose: a live update may not have a layout of its own
        b.setSmallIcon(R.drawable.ic_stat).setColor(Art.RED).setOngoing(true).setOnlyAlertOnce(true).setCategory(Notification.CATEGORY_WORKOUT).setVisibility(Notification.VISIBILITY_PUBLIC)
                .setContentTitle(x != null ? x.optString("t") : "Every set is done").setContentText(x != null ? x.optString("s") : "Tap to finish " + s.optString("name", "the workout").toLowerCase(java.util.Locale.US))
                .setContentIntent(open(c)).setTimeoutAfter(Math.max(1000, s.optLong("till") - System.currentTimeMillis()));
        if (!s.optString("with").isEmpty()) b.setSubText(s.optString("with"));
        if (at > 0 && x != null) b.setWhen(at).setShowWhen(true).setUsesChronometer(true); else b.setShowWhen(false);
        if (x != null) {
            Bitmap pic = pic(s.optJSONObject("pics"), x.optString("p"));
            if (pic != null) { pic.setDensity(c.getResources().getDisplayMetrics().densityDpi); b.setLargeIcon(pic); }
            if (x.optInt("ask") != 1) b.addAction(new Notification.Action.Builder(null, "Log set", look ? tap(c, "look", 0, 0) : tap(c, "log:" + i, id, i)).build());
        }
        if (!look) b.setDeleteIntent(tap(c, "off", id, 0));
        Bundle more = new Bundle();
        more.putBoolean("android.requestPromotedOngoing", true); // Android 16: a live update (Notification.EXTRA_REQUEST_PROMOTED_ONGOING)
        b.addExtras(more);
        return b.build();
    }

    /** One to look at, from Settings. */
    static void show(Context c, String json) {
        try { if (Note.may(c)) c.getSystemService(NotificationManager.class).notify(LOOK, build(c, new JSONObject(json), true)); } catch (Exception ignored) { }
    }

    private static Bitmap pic(JSONObject pics, String k) {
        try {
            if (pics == null || k.isEmpty() || !pics.has(k)) return null;
            byte[] b = Base64.decode(pics.getString(k), Base64.DEFAULT);
            return BitmapFactory.decodeByteArray(b, 0, b.length);
        } catch (Throwable t) { return null; }
    }

    private static PendingIntent tap(Context c, String what, long id, int i) {
        return PendingIntent.getBroadcast(c, 40, new Intent(what, null, c, Live.class).putExtra("id", id).putExtra("i", i), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static PendingIntent ready(Context c) { return tap(c, "ready", 0, 0); }

    private static PendingIntent open(Context c) {
        return PendingIntent.getActivity(c, 41, new Intent(Intent.ACTION_VIEW, Uri.parse("hundreddayshard://workout"), c, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    // ---------- kept ----------

    private static SharedPreferences prefs(Context c) { return c.getSharedPreferences("app", Context.MODE_PRIVATE); }

    private static JSONObject read(Context c) {
        try {
            File f = new File(c.getFilesDir(), STATE);
            return f.exists() ? new JSONObject(new String(Files.readAllBytes(f.toPath()), StandardCharsets.UTF_8)) : null;
        } catch (Exception e) { return null; }
    }

    private static boolean write(Context c, JSONObject s) {
        File f = new File(c.getFilesDir(), STATE), t = new File(c.getFilesDir(), STATE + ".new");
        try (FileOutputStream o = new FileOutputStream(t)) { o.write(s.toString().getBytes(StandardCharsets.UTF_8)); } catch (Exception e) { return false; }
        return t.renameTo(f); // whole or not at all
    }
}
