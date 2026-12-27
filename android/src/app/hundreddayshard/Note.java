package app.hundreddayshard;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.service.notification.StatusBarNotification;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;

/**
 * The notifications, laid out by the app (v1.10): the number that matters in Bodoni, what it means beside it, and opened
 * up, a bar against the goal and what's left today. Tasks the app can't tick by itself can be ticked right there. Three
 * kinds: a goal reached (or the calorie range passed), every task done, and an update. One of the first two at a time.
 */
final class Note {
    private Note() { }

    static final int DAY = 7, UPDATE = 8, EVENING = 9;
    private static final String SHOWN = "noteShown";

    static boolean may(Context c) { return c.checkSelfPermission("android.permission.POST_NOTIFICATIONS") == PackageManager.PERMISSION_GRANTED; }

    /** The small one and the opened one, from the same parts. */
    static final class Parts {
        String[] fig;                       // figure runs, or
        String word;                        // a word in Bodoni
        String title, small, big;           // beside it: the unit, and a few words; big = the line under the bar once it's opened
        android.graphics.Bitmap bar, marks; // under it when it's opened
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
        Parts p = eveningParts(s);
        PendingIntent open = open(c, 7, "today");
        Notification.Builder b = new Notification.Builder(c, channel(c, "evening"));
        int n = p.rows.size();
        b.setContentTitle(n + (n == 1 ? " task" : " tasks") + " left today").setContentText(p.small).setContentIntent(open).setAutoCancel(true).setOnlyAlertOnce(quietly);
        java.time.ZonedDateTime now = java.time.ZonedDateTime.now();
        b.setTimeoutAfter(Math.max(60000L, java.time.Duration.between(now, now.toLocalDate().plusDays(1).atStartOfDay(now.getZone())).toMillis()));
        send(c, EVENING, b, p);
    }

    static Parts eveningParts(JSONObject s) {
        Parts p = new Parts();
        p.rows = Left.tasks(s);
        p.boxes = false; p.most = 6;
        p.fig = new String[] {String.valueOf(p.rows.size())};
        p.title = "left today";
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

    static void update(Context c, String version, String name, String about) {
        if (!may(c)) return;
        Parts p = new Parts();
        if (name.isEmpty()) p.fig = new String[] {version}; else p.word = name;
        p.title = "is ready";
        p.small = "Tap to install"; p.big = about.isEmpty() ? "Version " + version : about;
        PendingIntent open = open(c, 4, "update");
        Notification.Builder b = new Notification.Builder(c, channel(c, "updates"));
        b.setContentTitle((name.isEmpty() ? "Version " + version : name) + " is ready").setContentText(about.isEmpty() ? "Tap to install" : about).setContentIntent(open).setAutoCancel(true);
        b.addAction(new Notification.Action.Builder(null, "Install", open).build());
        send(c, UPDATE, b, p);
    }

    static Parts goalParts(Context c, JSONObject s, List<String> goals, boolean over) {
        Parts p = new Parts();
        List<String> order = new ArrayList<>();
        for (String g : new String[] {"steps", "protein", "calories", "sleep"}) if (goals.contains(g)) order.add(g);
        String first = order.isEmpty() ? "calories" : order.get(0);
        boolean build = "build".equals(s.optString("aim"));
        double kcal = Today.num(s, "kcal"), goal = s.optDouble("calorieGoal", 0);
        Art.Look k = Art.Look.note();
        int blueOver = 0xFF8A8A8A;
        switch (first) {
            case "steps": {
                double v = Today.num(s, "steps"), t = s.optDouble("stepsTarget", 1);
                p.fig = new String[] {Today.fmt(v)}; p.title = "steps"; p.small = "Goal reached";
                p.bar = Art.bar(v, t, 0, Math.max(v, t * 1.1), Art.GREEN, k);
                break;
            }
            case "protein": {
                double v = Today.num(s, "protein"), t = s.optDouble("proteinGoal", 1);
                p.fig = new String[] {Today.fmt(v), " g"}; p.title = "of protein"; p.small = "Goal reached";
                p.bar = Art.bar(v, t, 0, Math.max(v, t * 1.1), Art.GREEN, k);
                break;
            }
            case "sleep": {
                double v = Today.num(s, "sleepMin"), t = s.optDouble("sleepTarget", 8) * 60;
                long m = Math.round(v);
                p.fig = new String[] {String.valueOf(m / 60), " h ", String.valueOf(m % 60), " m"}; p.title = "of sleep"; p.small = "Goal reached"; p.big = "Past your " + Today.hours(t / 60) + " h goal";
                p.bar = Art.bar(v, t, 0, Math.max(v, t * 1.1), Art.GREEN, k);
                break;
            }
            default: {
                double lo = goal - 100, hi = goal + 100;
                boolean past = !build && kcal > hi;
                p.fig = new String[] {Today.fmt(kcal)}; p.title = "kcal";
                p.small = build ? "Goal reached" : past ? "Over by " + Today.fmt(kcal - hi) : "In your range";
                if (!build) p.big = past ? "Over your range by " + Today.fmt(kcal - hi) : hi - kcal >= 1 ? "In your range, with room for " + Today.fmt(hi - kcal) + " more" : "At the top of your range";
                p.bar = build ? Art.bar(kcal, goal, 0, Math.max(kcal, goal * 1.1), Art.GREEN, k) : Art.bar(kcal, lo, hi, Math.max(kcal, hi * 1.1), past ? blueOver : Art.GREEN, k);
            }
        }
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
        p.big += (up > 0 ? ". +" + up + ", you\u00a0" + race[0] + ", " + s.optJSONObject("race").optString("n", "them") + "\u00a0" + race[1] : "");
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
        p.fig = new String[] {String.valueOf(Math.max(1, Today.dayNumber(s)))};
        p.title = "Every task is done"; p.small = "Tap to cross it off";
        p.big = streak == 1 ? "Your first day crossed off" : "Makes " + streak + " in a row";
        int n = Math.max(1, Left.total(s));
        p.marks = Art.marks(c, n, n, Art.Look.note(), 20, true);
        return p;
    }

    /** The two layouts, filled in. */
    static RemoteViews view(Context c, Parts p, boolean big) {
        RemoteViews v = new RemoteViews(c.getPackageName(), big ? R.layout.note_big : R.layout.note_small);
        float h = big ? 46 : 27;
        v.setImageViewBitmap(R.id.n_fig, p.word != null ? Art.word(c, p.word, h * 0.92f, Art.WHITE) : Art.figure(c, p.fig, h, Art.WHITE));
        v.setTextViewText(R.id.n_title, p.title);
        // The words stand on the number's line, not on the end of its comma
        if (big) v.setViewPadding(R.id.n_title, 0, 0, 0, Math.round(Art.tail(c, p.fig, h) * c.getResources().getDisplayMetrics().density));
        v.setTextViewText(R.id.n_text, big ? p.big : p.small);
        if (big) v.setViewVisibility(R.id.n_text, p.big == null ? View.GONE : View.VISIBLE);
        if (!big) return v;
        v.setViewVisibility(R.id.n_bar, p.bar != null ? View.VISIBLE : View.GONE);
        if (p.bar != null) v.setImageViewBitmap(R.id.n_bar, p.bar);
        v.setViewVisibility(R.id.n_marks, p.marks != null ? View.VISIBLE : View.GONE);
        if (p.marks != null) v.setImageViewBitmap(R.id.n_marks, p.marks);
        v.setViewVisibility(R.id.rows, p.rows.isEmpty() ? View.GONE : View.VISIBLE);
        Tick.list(c, v, p.rows, p.most, Art.Look.note(), false, p.boxes);
        return v;
    }

    private static void send(Context c, int id, Notification.Builder b, Parts p) {
        b.setSmallIcon(R.drawable.ic_stat).setColor(Art.RED).setStyle(new Notification.DecoratedCustomViewStyle())
                .setCustomContentView(view(c, p, false)).setCustomBigContentView(view(c, p, true));
        c.getSystemService(NotificationManager.class).notify(id, b.build());
    }

    /** The three kinds, as Android lists them. Made when the app opens, so they can be found there before the first one comes. */
    static final String[] KINDS = {"goals", "evening", "updates"};
    private static final String[][] SAYS = {{"Goals and your day", "When you reach a goal, reach your calorie range or finish every task while the app is closed"},
            {"Evening reminder", "What's left of your tasks, once in the evening"}, {"Updates", "When there's a new version of the app"}};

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
