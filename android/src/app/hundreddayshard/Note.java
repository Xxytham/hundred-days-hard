package app.hundreddayshard;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.graphics.Bitmap;
import android.graphics.drawable.Icon;
import android.net.Uri;
import android.service.notification.StatusBarNotification;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;

/**
 * The notifications, laid out by the app (v1.10): a picture that says it (Paper), a few words, and opened up, what's left
 * today. Tasks the app can't tick by itself can be ticked right there. Four kinds: a goal reached (or the calorie range
 * passed), every task done, the evening's reminder, and an update. One of the first two at a time.
 */
final class Note {
    private Note() { }

    static final int DAY = 7, UPDATE = 8, EVENING = 9, CHEER = 12; // 10 and 11 are Live's
    private static final String SHOWN = "noteShown";

    static boolean may(Context c) { return c.checkSelfPermission("android.permission.POST_NOTIFICATIONS") == PackageManager.PERMISSION_GRANTED; }

    interface Draw { Bitmap draw(); }

    /** The small one and the opened one, from the same parts. */
    static final class Parts {
        Draw pic, open;                     // the picture, closed and opened
        String says, shows = "";            // the same in words: read out, and shown when it can't be drawn; and what else the opened one shows
        String title, small, big;           // beside it, closed: two short lines; big = the line under it once it's opened
        List<Left.Row> rows = new ArrayList<>();
        boolean boxes = true;               // the rows can be ticked right there
        int most = 3;                       // rows shown
    }

    /** Goals reached since the last check, or the range passed, or the whole day done. */
    static void day(Context c, JSONObject s, List<String> goals, boolean over, boolean day, boolean quietly) { day(c, s, goals, over, day, quietly, false); }

    /** look: one to look at (Alerts.show()), so it isn't kept up to date afterwards. */
    static void day(Context c, JSONObject s, List<String> goals, boolean over, boolean day, boolean quietly, boolean look) {
        if (!may(c)) return;
        Parts p = day ? dayParts(c, s) : goalParts(c, s, goals, over);
        String[] plain = Today.words(s, goals, over, day); // for a watch, or a phone that shows only text
        PendingIntent open = open(c, 3, "today");
        Notification.Builder b = new Notification.Builder(c, channel(c, "goals"));
        b.setContentTitle(plain[0]).setContentText(plain[1]).setContentIntent(open).setAutoCancel(true).setOnlyAlertOnce(quietly);
        if (day) b.addAction(new Notification.Action.Builder(null, "Cross it off", open).build());
        send(c, DAY, b, p);
        if (look) { c.getSharedPreferences("app", Context.MODE_PRIVATE).edit().remove(SHOWN).apply(); return; }
        try {
            JSONArray g = new JSONArray();
            for (String x : goals) g.put(x);
            c.getSharedPreferences("app", Context.MODE_PRIVATE).edit().putString(SHOWN, new JSONObject().put("d", Today.today()).put("g", g).put("o", over).put("a", day).toString()).apply();
        } catch (Exception ignored) { }
    }

    /** A task was ticked: the notification that's up shows it, and turns into the day's when that was the last one. */
    static void again(Context c) {
        eveningAgain(c, false);
        try {
            NotificationManager nm = c.getSystemService(NotificationManager.class);
            boolean up = false;
            for (StatusBarNotification n : nm.getActiveNotifications()) up |= n.getId() == DAY;
            if (!up) return;
            JSONObject o = new JSONObject(c.getSharedPreferences("app", Context.MODE_PRIVATE).getString(SHOWN, "{}")), s = Today.read(c);
            if (!Today.today().equals(o.optString("d"))) { nm.cancel(DAY); return; }
            List<String> g = new ArrayList<>();
            JSONArray a = o.optJSONArray("g");
            for (int i = 0; a != null && i < a.length(); i++) g.add(a.getString(i));
            boolean all = Left.ready(s);
            if (all) Today.markSent(c, "day");
            if (!all && g.isEmpty() && !o.optBoolean("o")) { nm.cancel(DAY); return; } // it said the day was done, and a tick was taken back
            day(c, s, g, o.optBoolean("o"), all, true);
        } catch (Exception ignored) { }
    }

    /** The evening's reminder: how many tasks are left and which, gone at midnight. Nothing to tick in it (the owner's choice):
     *  a tap opens Now. */
    static void evening(Context c, JSONObject s, boolean quietly) {
        if (!may(c)) return;
        Parts p = eveningParts(c, s);
        PendingIntent open = open(c, 7, "today");
        Notification.Builder b = new Notification.Builder(c, channel(c, "evening"));
        int n = p.rows.size();
        b.setContentTitle(n + (n == 1 ? " task" : " tasks") + " left today").setContentText(p.small).setContentIntent(open).setAutoCancel(true).setOnlyAlertOnce(quietly);
        java.time.ZonedDateTime now = java.time.ZonedDateTime.now();
        b.setTimeoutAfter(Math.max(60000L, java.time.Duration.between(now, now.toLocalDate().plusDays(1).atStartOfDay(now.getZone())).toMillis()));
        send(c, EVENING, b, p);
    }

    static Parts eveningParts(Context c, JSONObject s) {
        Parts p = new Parts();
        p.rows = Left.tasks(s);
        p.boxes = false; p.most = 6;
        int left = p.rows.size(), total = Math.max(left, Left.total(s));
        p.title = "left today"; p.says = left + " left today"; p.shows = "of " + total;
        p.pic = () -> Paper.left(c, left);
        p.open = () -> Paper.leftBig(c, left, total, "left today");
        StringBuilder t = new StringBuilder();
        for (Left.Row r : p.rows) t.append(t.length() > 0 ? ", " : "").append(r.name);
        p.small = p.rows.size() == 1 && !p.rows.get(0).togo.isEmpty() ? t + ", " + p.rows.get(0).togo : t.toString();
        return p;
    }

    /** Something changed while it's up: it shows what's left now, and goes once nothing is, or the app is open. */
    static void eveningAgain(Context c, boolean open) {
        try {
            NotificationManager nm = c.getSystemService(NotificationManager.class);
            boolean up = false;
            for (StatusBarNotification n : nm.getActiveNotifications()) up |= n.getId() == EVENING;
            if (!up) return;
            JSONObject s = Today.read(c);
            if (open || !Today.today().equals(s.optString("date")) || Left.tasks(s).isEmpty()) nm.cancel(EVENING);
            else evening(c, s, true);
        } catch (Exception ignored) { }
    }

    /** Someone cheered: their stamp on a slip, and what for. where: what a tap opens. */
    static void cheer(Context c, String who, String what, String where) {
        if (!may(c)) return;
        Parts p = new Parts();
        p.title = "cheered"; p.says = who + " cheered"; p.small = what; p.big = what.isEmpty() ? null : what;
        p.pic = () -> Paper.cheer(c, who);
        p.open = () -> Paper.cheerBig(c, who);
        Notification.Builder b = new Notification.Builder(c, channel(c, "cheers")).setContentTitle(p.says).setContentText(what).setContentIntent(open(c, 15, where)).setAutoCancel(true);
        b.setCustomContentView(view(c, p, false)).setCustomBigContentView(view(c, p, true)).setSmallIcon(R.drawable.ic_stat).setColor(Art.RED).setStyle(new Notification.DecoratedCustomViewStyle());
        c.getSystemService(NotificationManager.class).notify(who, CHEER, b.build()); // one for each person, so theirs don't push each other out
    }

    static void update(Context c, String version, String name, String about) {
        if (!may(c)) return;
        Parts p = updateParts(c, version, name, about);
        PendingIntent open = open(c, 4, "update");
        Notification.Builder b = new Notification.Builder(c, channel(c, "updates"));
        b.setContentTitle((name.isEmpty() ? "Version " + version : name) + " is ready").setContentText(about.isEmpty() ? "Tap to install" : about).setContentIntent(open).setAutoCancel(true);
        b.addAction(new Notification.Action.Builder(null, "Install", open).build());
        send(c, UPDATE, b, p);
    }

    /** The new version is in. Without a sound when it went in by itself: the phone had been put down, often for the night. */
    static void updated(Context c, String version, String name, boolean quietly) {
        if (!may(c)) return;
        String what = name.isEmpty() ? "Version " + version : name;
        Parts p = new Parts();
        p.title = "is in"; p.says = what + " is in"; p.small = "Tap for what's new"; p.big = p.small;
        p.pic = () -> Paper.update(c, name.isEmpty() ? version : name);
        p.open = () -> Paper.updateBig(c, name.isEmpty() ? version : name, "is in");
        Notification.Builder b = new Notification.Builder(c, channel(c, "updates")).setContentTitle(p.says).setContentText(p.small).setContentIntent(open(c, 13, "new")).setAutoCancel(true);
        send(c, UPDATE, quietly ? hush(b) : b, p);
    }

    /** Something stopped it, and what (Stop.says()). Tapping it goes there, by way of the app. */
    static void stopped(Context c, String version, String name, JSONObject says) {
        if (!may(c)) return;
        Parts p = new Parts();
        String by = says.optString("n"), todo = says.optString("s"), line = by.isEmpty() ? "isn't in yet" : "stopped by " + by;
        p.title = by.isEmpty() ? line : "stopped by"; p.says = says.optString("t"); p.small = by.isEmpty() ? p.says : by; p.big = by.isEmpty() || todo.isEmpty() ? p.says + (todo.isEmpty() ? "" : ". " + todo) : todo;
        p.pic = () -> Paper.update(c, name.isEmpty() ? version : name);
        p.open = () -> Paper.updateBig(c, name.isEmpty() ? version : name, line);
        PendingIntent open = open(c, 14, "fix");
        Notification.Builder b = new Notification.Builder(c, channel(c, "updates")).setContentTitle(p.says).setContentText(says.optString("s")).setContentIntent(open).setAutoCancel(true);
        if (!says.optString("b").isEmpty()) b.addAction(new Notification.Action.Builder(null, says.optString("b"), open).build());
        send(c, UPDATE, hush(b), p);
    }

    /** Shown, not heard: alone in a group whose summary, which never comes, would do the sounding. */
    private static Notification.Builder hush(Notification.Builder b) { return b.setGroup("hush").setGroupAlertBehavior(Notification.GROUP_ALERT_SUMMARY); }

    /** Is one about an update up? */
    static boolean updateUp(Context c) {
        try {
            for (StatusBarNotification n : c.getSystemService(NotificationManager.class).getActiveNotifications()) if (n.getId() == UPDATE) return true;
        } catch (Exception ignored) { }
        return false;
    }

    static Parts updateParts(Context c, String version, String name, String about) {
        Parts p = new Parts();
        String what = name.isEmpty() ? version : name;
        p.title = "is ready"; p.says = (name.isEmpty() ? "Version " + version : name) + " is ready";
        p.small = "Tap to install"; p.big = about.isEmpty() ? "Version " + version : about;
        p.pic = () -> Paper.update(c, what);
        p.open = () -> Paper.updateBig(c, what, "is ready");
        return p;
    }

    static Parts goalParts(Context c, JSONObject s, List<String> goals, boolean over) {
        Parts p = new Parts();
        List<String> order = new ArrayList<>();
        for (String g : new String[] {"steps", "protein", "calories", "sleep"}) if (goals.contains(g)) order.add(g);
        String first = order.isEmpty() ? "calories" : order.get(0);
        boolean build = "build".equals(s.optString("aim"));
        double kcal = Today.num(s, "kcal"), goal = s.optDouble("calorieGoal", 0);
        String[] fig;
        double at, lo, hi = 0, end; // where it stands on a scale, the goal on it (or the range's two ends), and how long the scale is
        boolean past = false;
        switch (first) {
            case "steps": {
                at = Today.num(s, "steps"); lo = s.optDouble("stepsTarget", 1); end = Math.max(at, lo * 1.1);
                fig = new String[] {Today.fmt(at)}; p.title = "steps"; p.small = "Goal reached";
                break;
            }
            case "protein": {
                at = Today.num(s, "protein"); lo = s.optDouble("proteinGoal", 1); end = Math.max(at, lo * 1.1);
                fig = new String[] {Today.fmt(at), " g"}; p.title = "of protein"; p.small = "Goal reached";
                break;
            }
            case "sleep": {
                at = Today.num(s, "sleepMin"); lo = s.optDouble("sleepTarget", 8) * 60; end = Math.max(at, lo * 1.1);
                long m = Math.round(at);
                fig = new String[] {String.valueOf(m / 60), " h ", String.valueOf(m % 60), " m"}; p.title = "of sleep"; p.small = "Goal reached"; p.big = "Past your " + Today.hours(lo / 60) + " h goal";
                break;
            }
            default: {
                double top = goal + 100;
                at = kcal; lo = build ? goal : goal - 100; hi = build ? 0 : top; end = Math.max(at, (build ? goal : top) * 1.1);
                past = !build && kcal > top;
                fig = new String[] {Today.fmt(kcal)}; p.title = "kcal";
                p.small = build ? "Goal reached" : past ? "Over by " + Today.fmt(kcal - top) : "In your range";
                if (!build) p.big = past ? "Over your range by " + Today.fmt(kcal - top) : top - kcal >= 1 ? "In your range, with room for " + Today.fmt(top - kcal) + " more" : "At the top of your range";
            }
        }
        double a = at, l = lo, h = hi, e = end;
        boolean met = !past;
        String unit = p.title;
        p.says = String.join("", fig) + " " + unit; p.shows = a + " " + l + " " + h + " " + e + " " + met;
        p.pic = () -> Paper.goal(c, fig, met);
        p.open = () -> Paper.goalBig(c, fig, unit, met, a, l, h, e);
        if (order.size() > 1) {
            List<String> also = new ArrayList<>();
            for (String g : order.subList(1, order.size())) also.add("protein".equals(g) ? "protein" : "calories".equals(g) ? "calories" : "steps".equals(g) ? "steps" : "sleep");
            p.small = Today.andJoin(also); p.small = Character.toUpperCase(p.small.charAt(0)) + p.small.substring(1) + " too";
            p.big = (p.big == null ? "Goal reached" : p.big) + ", " + Today.andJoin(also) + " too";
        }
        if (p.big == null) p.big = p.small;
        // On the leaderboard: what the goals reached just now are worth
        int[] race = Left.race(s);
        int now = Left.done(s), fresh = 0;
        for (String g : order) fresh += isTask(s, g) ? 1 : 0;
        int up = race == null ? 0 : Left.points(s, now) - Left.points(s, Math.max(0, now - fresh));
        p.big += (up > 0 ? ". +" + up + ", you\u00a0" + race[0] + ", " + s.optJSONObject("race").optString("n", "them") + "\u00a0" + race[1] + (race.length > 2 ? ", " + s.optJSONObject("race").optJSONObject("u").optString("n", "them") + "\u00a0" + race[2] : "") : "");
        p.rows = Left.rows(s);
        return p;
    }

    private static boolean isTask(JSONObject s, String id) {
        JSONArray t = s.optJSONArray("tasks");
        for (int i = 0; t != null && i < t.length(); i++) if (t.optJSONObject(i) != null && id.equals(t.optJSONObject(i).optString("i")) && t.optJSONObject(i).optInt("d") == 0) return true;
        return false;
    }

    static Parts dayParts(Context c, JSONObject s) {
        Parts p = new Parts();
        int streak = s.optInt("streak", 0) + 1; // the snapshot's run goes through yesterday until today is crossed off
        int day = Math.max(1, Today.dayNumber(s)), left = Math.max(0, s.optInt("total", 100) - day), n = Math.max(1, Left.total(s));
        p.title = "Every task is done"; p.small = "Tap to cross it off"; p.says = "Day " + day + ". " + p.title; p.shows = left + " " + n;
        p.big = streak == 1 ? "Your first day crossed off" : "Makes " + streak + " in a row";
        p.pic = () -> Paper.day(c, day);
        p.open = () -> Paper.dayBig(c, day, left, n, p.title);
        return p;
    }

    /** The two layouts, filled in. The opened picture is as wide as the notification, so it's sent small (a photo's kind of
     *  file) and grows to fit; the closed one is sent as it is, because its size on the screen has to be exact. */
    static RemoteViews view(Context c, Parts p, boolean big) {
        RemoteViews v = new RemoteViews(c.getPackageName(), big ? R.layout.note_big : R.layout.note_small);
        boolean drawn = false;
        try {
            if (big) v.setImageViewIcon(R.id.n_pic, opened(c, p)); else v.setImageViewBitmap(R.id.n_pic, p.pic.draw());
            v.setContentDescription(R.id.n_pic, p.says);
            drawn = true;
        } catch (Throwable ignored) { v.setViewVisibility(R.id.n_pic, View.GONE); } // no room to draw it in: the words say it all
        if (big) v.setViewVisibility(R.id.n_title, drawn ? View.GONE : View.VISIBLE);
        v.setTextViewText(R.id.n_title, drawn ? p.title : p.says);
        v.setTextViewText(R.id.n_text, big ? p.big : p.small);
        if (!big && Paper.narrow(c) && c.getResources().getConfiguration().fontScale > 1) { Tick.size(v, R.id.n_title, 14); Tick.size(v, R.id.n_text, 13); } // whole words beat large ones cut off
        if (!big) return v;
        v.setViewVisibility(R.id.n_text, p.big == null ? View.GONE : View.VISIBLE);
        v.setViewVisibility(R.id.rows, p.rows.isEmpty() ? View.GONE : View.VISIBLE);
        Tick.list(c, v, p.rows, p.most, Art.Look.note(), false, p.boxes);
        return v;
    }

    private static volatile Object[] last = {"", null}; // the opened picture made last, and what it shows

    /** Ticking a task under a picture leaves the picture as it was, so it isn't drawn again (packing it takes a tenth of a second). */
    private static Icon opened(Context c, Parts p) {
        Configuration f = c.getResources().getConfiguration();
        String key = p.says + "|" + p.shows + "|" + f.uiMode + "|" + f.fontScale + "|" + f.densityDpi;
        Object[] l = last;
        if (!key.equals(l[0])) last = l = new Object[] {key, Paper.small(p.open.draw())};
        return (Icon) l[1];
    }

    private static void send(Context c, int id, Notification.Builder b, Parts p) {
        b.setSmallIcon(R.drawable.ic_stat).setColor(Art.RED).setStyle(new Notification.DecoratedCustomViewStyle())
                .setCustomContentView(view(c, p, false)).setCustomBigContentView(view(c, p, true));
        c.getSystemService(NotificationManager.class).notify(id, b.build());
    }

    /** The four kinds, as Android lists them. Made when the app opens, so they can be found there before the first one comes. */
    static final String[] KINDS = {"goals", "evening", "cheers", "updates"};
    private static final String[][] SAYS = {{"Goals and your day", "When you reach a goal, reach your calorie range or finish every task while the app is closed"},
            {"Evening reminder", "What's left of your tasks, once in the evening"}, {"Cheers", "When someone you're head to head with cheers"}, {"Updates", "When there's a new version of the app"}};

    static void channels(Context c) { for (String id : KINDS) channel(c, id); }

    private static String channel(Context c, String id) {
        String[] says = SAYS[java.util.Arrays.asList(KINDS).indexOf(id)];
        NotificationChannel ch = new NotificationChannel(id, says[0], NotificationManager.IMPORTANCE_DEFAULT);
        ch.setDescription(says[1]);
        c.getSystemService(NotificationManager.class).createNotificationChannel(ch); // also renames one made by an older version
        return id;
    }

    private static PendingIntent open(Context c, int code, String where) {
        return PendingIntent.getActivity(c, code, new Intent(Intent.ACTION_VIEW, Uri.parse("hundreddayshard://" + where), c, MainActivity.class)
                .setFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
}
