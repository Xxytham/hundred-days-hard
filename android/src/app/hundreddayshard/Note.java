package app.hundreddayshard;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.drawable.Icon;
import android.net.Uri;
import android.os.Build;
import android.service.notification.StatusBarNotification;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;

/**
 * The notifications (v1.32, the owner: no pictures, nothing cartoonish): what happened in bold, one line under it. Closed they're
 * Android's own layout, and opened too wherever it does the job. Three have a layout of their own, straight on the
 * notification's background: the goals' one, whose tasks can be ticked right there, the Leaderboard's, with everybody's score, and the
 * evening's, the day as one bar and what's left, which can be ticked too.
 */
final class Note {
    private Note() { }

    static final int DAY = 7, UPDATE = 8, EVENING = 9, CHEER = 12, BOARD = 13; // 10 and 11 are Live's
    private static final String SHOWN = "noteShown";

    static boolean may(Context c) { return c.checkSelfPermission("android.permission.POST_NOTIFICATIONS") == PackageManager.PERMISSION_GRANTED; }

    /** May this kind be posted? Not when Android doesn't allow any, nor with its switch off in the app (Settings, Notifications: "mute" in the page's snapshot). */
    static boolean wants(Context c, String kind) { return may(c) && !String.valueOf(Today.read(c).optJSONArray("mute")).contains("\"" + kind + "\""); }

    /** One of them, plain. more: the whole of it once it's opened, when that's more than the line. */
    private static Notification.Builder plain(Context c, String kind, String title, String text, String more, PendingIntent open) {
        Notification.Builder b = new Notification.Builder(c, channel(c, kind)).setSmallIcon(R.drawable.ic_stat).setColor(Art.RED).setContentTitle(title).setContentText(text).setContentIntent(open).setAutoCancel(true).setShowWhen(true);
        if (more != null && !more.isEmpty()) b.setStyle(new Notification.BigTextStyle().bigText(more));
        return b;
    }

    private static void send(Context c, String tag, int id, Notification.Builder b) { c.getSystemService(NotificationManager.class).notify(tag, id, b.build()); }

    /** When the one that's up came: one that's only brought up to date keeps its time. */
    private static long when(Context c, int id) {
        try {
            for (StatusBarNotification n : c.getSystemService(NotificationManager.class).getActiveNotifications()) if (n.getId() == id) return n.getNotification().when;
        } catch (Exception ignored) { }
        return System.currentTimeMillis();
    }

    private static long untilMidnight() {
        java.time.ZonedDateTime now = java.time.ZonedDateTime.now();
        return Math.max(60000L, java.time.Duration.between(now, now.toLocalDate().plusDays(1).atStartOfDay(now.getZone())).toMillis());
    }

    /** Goals reached since the last check, or the range passed, or the whole day done. */
    static void day(Context c, JSONObject s, List<String> goals, boolean over, boolean day, boolean quietly) { day(c, s, goals, over, day, quietly, false); }

    /** look: one to look at (Alerts.show()), so it isn't kept up to date afterwards. */
    static void day(Context c, JSONObject s, List<String> goals, boolean over, boolean day, boolean quietly, boolean look) {
        if (!may(c)) return;
        String[] w = Today.words(s, goals, over, day);
        PendingIntent open = open(c, 3, "today");
        int streak = s.optInt("streak", 0) + 1; // the snapshot's run goes through yesterday until today is crossed off
        String race = day ? "" : race(s, goals), all = w[1] + (race.isEmpty() ? "" : "\n" + race);
        Notification.Builder b = plain(c, "goals", w[0], w[1], day ? "Day " + Math.max(1, Today.dayNumber(s)) + ". " + (streak == 1 ? "Your first day crossed off" : "Makes " + streak + " in a row") : all, open).setOnlyAlertOnce(quietly);
        List<Left.Row> rows = day ? new ArrayList<>() : Left.rows(s);
        if (day) b.addAction(new Notification.Action.Builder(null, "Cross it off", open).build());
        else if (!rows.isEmpty()) b.setStyle(new Notification.DecoratedCustomViewStyle()).setCustomBigContentView(goals(c, w[0], all, rows));
        if (quietly) b.setWhen(when(c, DAY));
        send(c, null, DAY, b);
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

    private static final String LISTED = "eveningListed";

    /** The evening's reminder: how many tasks are left and which, gone at midnight. Closed it's the number and the day as one bar; opened, what's
     *  left is under it. Nothing to tick in it (the owner's choice), unless the page says so ("nt", off): then what the app can't tick by itself is
     *  ticked right there, the way it is in the widget (Tick), what's ticked stays where it is, so it can be taken back, and the last one takes the
     *  reminder with it. A tap opens Now. */
    static void evening(Context c, JSONObject s, boolean quietly) {
        if (!may(c)) return;
        SharedPreferences p = c.getSharedPreferences("app", Context.MODE_PRIVATE);
        StringBuilder names = new StringBuilder(), ids = new StringBuilder(Today.today()).append('|');
        List<Left.Row> left = Left.tasks(s);
        for (Left.Row r : left) {
            names.append(names.length() > 0 ? ", " : "").append(r.name).append(r.togo.isEmpty() ? "" : " " + r.togo);
            ids.append(r.id).append('|');
        }
        if (!quietly) p.edit().putString(LISTED, ids.toString()).apply();
        String was = quietly ? p.getString(LISTED, "") : "", title = left.size() + (left.size() == 1 ? " task left" : " tasks left");
        boolean ticks = s.optBoolean("nt");
        List<Left.Row> rows = Left.evening(s, ticks && was.startsWith(Today.today()) ? was : "");
        if (!ticks) for (Left.Row r : rows) r.tick = false; // a plain square, without the rim that says it can be pressed
        send(c, null, EVENING, plain(c, "evening", title, names.toString(), null, open(c, 7, "today")).setStyle(new Notification.DecoratedCustomViewStyle())
                .setCustomContentView(evening(c, s, title, null)).setCustomBigContentView(evening(c, s, title, rows))
                .setOnlyAlertOnce(quietly).setTimeoutAfter(untilMidnight()).setWhen(quietly ? when(c, EVENING) : System.currentTimeMillis()));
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

    /** Someone cheered, and what for. where: what a tap opens. */
    static void cheer(Context c, String who, String what, String where) {
        if (may(c)) send(c, who, CHEER, plain(c, "cheers", who + " cheered you", what, null, open(c, 15, where))); // one for each person, so theirs don't push each other out
    }

    /** On the Leaderboard: somebody passed you, finished a workout, or the week ends tonight (Points.say()). Gone at midnight, and
     *  once the app has it on the screen (boardGone()). */
    static void board(Context c, Points.Say x) {
        if (!may(c)) return;
        Notification.Builder b = plain(c, "board", x.title, x.text, null, open(c, 16, "race")).setTimeoutAfter(untilMidnight());
        if (x.rows != null || x.workout != null) b.setStyle(new Notification.DecoratedCustomViewStyle()).setCustomBigContentView(board(c, x, x.rows != null ? "" : x.text));
        if (x.cheer != null) b.addAction(new Notification.Action.Builder(null, "Cheer", PendingIntent.getBroadcast(c, 17, new Intent("cheer:" + x.id + x.cheer, null, c, Cheer.class)
                .putExtra("id", x.id).putExtra("key", x.cheer).putExtra("tag", x.kind + x.id), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE)).build());
        send(c, x.kind + x.id, BOARD, b);
    }

    /** Cheered from it: it stays as it was, says so beside the app's name, and has no button any more. */
    static void cheered(Context c, String tag) {
        try {
            NotificationManager nm = c.getSystemService(NotificationManager.class);
            for (StatusBarNotification n : nm.getActiveNotifications()) if (n.getId() == BOARD && tag.equals(n.getTag())) {
                Notification x = Notification.Builder.recoverBuilder(c, n.getNotification()).setSubText("Cheered").setOnlyAlertOnce(true).setTimeoutAfter(untilMidnight()).build();
                x.actions = null; // a builder made from one that's up can't take its buttons off
                nm.notify(tag, BOARD, x);
            }
        } catch (Exception ignored) { }
    }

    static void boardGone(Context c) {
        try {
            NotificationManager nm = c.getSystemService(NotificationManager.class);
            for (StatusBarNotification n : nm.getActiveNotifications()) if (n.getId() == BOARD) nm.cancel(n.getTag(), BOARD);
        } catch (Exception ignored) { }
    }

    static void update(Context c, String version, String name, String about) {
        if (!may(c)) return;
        PendingIntent open = open(c, 4, "update");
        about = about.isEmpty() ? about : about.substring(0, 1).toUpperCase(java.util.Locale.US) + about.substring(1); // in the changelog it goes on after a colon
        send(c, null, UPDATE, plain(c, "updates", what(version, name) + " is ready", about.isEmpty() ? "Tap to install" : about, about, open).addAction(new Notification.Action.Builder(null, "Install", open).build()));
    }

    private static String what(String version, String name) { return name.isEmpty() ? "Version " + version : name; }

    /** The new version is in. Without a sound when it went in by itself: the phone had been put down, often for the night. */
    static void updated(Context c, String version, String name, boolean quietly) {
        if (!may(c)) return;
        Notification.Builder b = plain(c, "updates", what(version, name) + " is in", "Tap for what's new", null, open(c, 13, "new"));
        send(c, null, UPDATE, quietly ? hush(b) : b);
    }

    /** Something stopped it, and what (Stop.says()). Tapping it goes there, by way of the app. */
    static void stopped(Context c, String version, String name, JSONObject says) {
        if (!may(c)) return;
        PendingIntent open = open(c, 14, "fix");
        Notification.Builder b = plain(c, "updates", says.optString("t"), says.optString("s"), says.optString("s"), open);
        if (!says.optString("b").isEmpty()) b.addAction(new Notification.Action.Builder(null, says.optString("b"), open).build());
        send(c, null, UPDATE, hush(b));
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

    /** On the leaderboard: what the goals reached just now are worth. "+2 points. You 48, Alex 12" */
    private static String race(JSONObject s, List<String> goals) {
        int[] race = Left.race(s);
        int now = Left.done(s), fresh = 0;
        for (String g : goals) fresh += isTask(s, g) ? 1 : 0;
        int up = race == null ? 0 : Left.points(s, now) - Left.points(s, Math.max(0, now - fresh));
        if (up <= 0) return "";
        JSONObject r = s.optJSONObject("race");
        List<Points.Row> l = new ArrayList<>();
        for (int i = 0; i < race.length; i++) { Points.Row x = new Points.Row(); x.me = i == 0; x.now = race[i]; x.name = i == 0 ? "You" : (i == 1 ? r : r.optJSONObject("u")).optString("n", "Them"); l.add(x); }
        return "+" + up + (up == 1 ? "\u00a0point. " : "\u00a0points. ") + Points.score(l);
    }

    private static boolean isTask(JSONObject s, String id) {
        JSONArray t = s.optJSONArray("tasks");
        for (int i = 0; t != null && i < t.length(); i++) if (t.optJSONObject(i) != null && id.equals(t.optJSONObject(i).optString("i")) && t.optJSONObject(i).optInt("d") == 0) return true;
        return false;
    }

    // ---------- those with a layout of their own ----------

    private static RemoteViews layout(Context c, int id, String title, String text) {
        RemoteViews v = new RemoteViews(c.getPackageName(), id);
        v.setTextViewText(R.id.n_title, title);
        v.setTextViewText(R.id.n_text, text);
        v.setViewVisibility(R.id.n_text, text.isEmpty() ? View.GONE : View.VISIBLE);
        return v;
    }

    /** A goal, and under it what's left today: what can be ticked has a box to tap. */
    private static RemoteViews goals(Context c, String title, String text, List<Left.Row> rows) {
        RemoteViews v = layout(c, R.layout.note_goals, title, text);
        int show = rows.size() > 3 ? 2 : rows.size();
        v.removeAllViews(R.id.rows);
        for (int i = 0; i < show; i++) {
            Left.Row r = rows.get(i);
            RemoteViews x = new RemoteViews(c.getPackageName(), r.done ? R.layout.note_done : R.layout.note_row);
            x.setTextViewText(R.id.r_name, r.name);
            x.setTextViewText(R.id.r_togo, r.done ? "" : r.togo);
            if (r.tick) Tick.on(c, x, r); else x.setViewVisibility(R.id.r_box, View.GONE);
            if (r.tick) x.setImageViewBitmap(R.id.r_box, Art.tick(c, r.done, 22));
            v.addView(R.id.rows, x);
        }
        if (show < rows.size()) {
            RemoteViews x = new RemoteViews(c.getPackageName(), R.layout.note_done);
            x.setTextViewText(R.id.r_name, rows.size() - show + " more");
            x.setViewVisibility(R.id.r_box, View.GONE);
            v.addView(R.id.rows, x);
        }
        return v;
    }

    /** The evening's: the bar, a piece for each task, and opened (rows) what's left, two on a row where they fit whole (Fit.two()). */
    private static RemoteViews evening(Context c, JSONObject s, String title, List<Left.Row> rows) {
        RemoteViews v = new RemoteViews(c.getPackageName(), rows == null ? R.layout.note_evening_low : R.layout.note_evening);
        v.setTextViewText(R.id.n_title, title);
        List<Float> parts = Left.pieces(s);
        v.setImageViewIcon(R.id.n_track, Art.pieces(parts, false, rows == null ? 6 : 8));
        v.setImageViewIcon(R.id.n_full, Art.pieces(parts, true, rows == null ? 6 : 8));
        v.setContentDescription(R.id.n_bar, Left.done(s) + " of " + Left.total(s) + " tasks done");
        if (rows == null) return v;
        v.removeAllViews(R.id.rows);
        android.util.DisplayMetrics m = c.getResources().getDisplayMetrics();
        float size = android.util.TypedValue.applyDimension(android.util.TypedValue.COMPLEX_UNIT_SP, 14, m) / m.density; // a notification's text; Android doesn't enlarge every size alike
        android.graphics.Paint p = new android.graphics.Paint();
        p.setTextSize(size);
        p.setLetterSpacing(0.03f); // a notification's letters stand a little apart
        float[] need = new float[rows.size()];
        for (int i = 0; i < need.length; i++) { Left.Row r = rows.get(i); need[i] = Fit.BOX + p.measureText(r.name) * 1.05f + 2 + (r.done || r.togo.isEmpty() ? 0 : 5 + p.measureText(r.togo) * 1.05f); } // the phone's own font may be a little wider
        Fit.Two two = Fit.two(need, Math.min(420, c.getResources().getConfiguration().screenWidthDp) - 112, Build.VERSION.SDK_INT < 31); // what Android leaves it on a phone
        int most = Math.max(3, Math.min(8, (int) (190 / (Math.max(16, size * Fit.LINE) + 6)))), more = 0;
        boolean all = two.rows.size() <= most;
        for (int y = 0; y < two.rows.size(); y++) {
            int[] l = two.rows.get(y);
            if (!all && y >= most - 1) { for (int i : l) if (!rows.get(i).done) more++; continue; }
            RemoteViews row = row(c);
            for (int i : l) row.addView(R.id.r_row, one(c, rows.get(i), l.length > 1 && i == l[0], two.left));
            v.addView(R.id.rows, row);
        }
        if (!all) {
            RemoteViews row = row(c), x = new RemoteViews(c.getPackageName(), R.layout.note_cell);
            x.setViewVisibility(R.id.r_box, View.INVISIBLE);
            x.setTextViewText(R.id.r_name, more > 0 ? more + " more" : "");
            x.setViewVisibility(R.id.r_togo, View.GONE);
            row.addView(R.id.r_row, x);
            v.addView(R.id.rows, row);
        }
        return v;
    }

    private static RemoteViews row(Context c) {
        RemoteViews row = new RemoteViews(c.getPackageName(), R.layout.note_pair);
        row.removeAllViews(R.id.r_row);
        return row;
    }

    /** One of them with the widget's square in front: empty with a rim when it can be ticked, as full as it is when it fills by itself, red with a check. */
    private static RemoteViews one(Context c, Left.Row r, boolean first, float wide) {
        boolean fixed = first && Build.VERSION.SDK_INT >= 31;
        RemoteViews x = new RemoteViews(c.getPackageName(), fixed ? R.layout.note_cell_first : R.layout.note_cell);
        if (fixed) x.setViewLayoutWidth(R.id.r_root, wide + Fit.GAP, android.util.TypedValue.COMPLEX_UNIT_DIP);
        x.setViewVisibility(R.id.r_rim, !r.done && r.tick ? View.VISIBLE : View.GONE);
        x.setViewVisibility(R.id.r_track, !r.done && !r.tick ? View.VISIBLE : View.GONE);
        x.setViewVisibility(R.id.r_full, !r.done && r.part > 0 ? View.VISIBLE : View.GONE);
        if (!r.done && r.part > 0) x.setImageViewBitmap(R.id.r_full, Art.part(c, r.part, 16));
        x.setViewVisibility(R.id.r_done, r.done ? View.VISIBLE : View.GONE);
        x.setTextViewText(R.id.r_name, r.name);
        if (r.done) color(c, x, R.id.r_name, R.color.note_dim);
        String togo = r.done ? "" : r.togo;
        x.setTextViewText(R.id.r_togo, togo);
        x.setViewVisibility(R.id.r_togo, togo.isEmpty() ? View.GONE : View.VISIBLE);
        if (r.tick) Tick.on(c, x, r);
        return x;
    }

    private static final int[][] FIGURES = {{R.id.n_c0, R.id.n_v0, R.id.n_n0}, {R.id.n_c1, R.id.n_v1, R.id.n_n1}, {R.id.n_c2, R.id.n_v2, R.id.n_n2}};

    /** Everybody's score, the most points first, and how the week got there; or what a workout is worth. */
    private static RemoteViews board(Context c, Points.Say x, String text) {
        RemoteViews v = layout(c, R.layout.note_board, x.title, x.rows == null ? "" : x.more);
        int n = x.rows == null ? 3 : Math.min(3, x.rows.size());
        String[] of = {"points", "effort", "growth"};
        for (int i = 0; i < 3; i++) {
            v.setViewVisibility(FIGURES[i][0], i < n ? View.VISIBLE : View.GONE);
            if (i >= n) continue;
            Points.Row r = x.rows == null ? null : x.rows.get(i);
            String name = r == null ? of[i] : r.name, num = String.valueOf(r == null ? x.workout[i] : r.now);
            v.setImageViewBitmap(FIGURES[i][1], Art.figure(c, new String[] {num}, 23 * Math.min(1.35f, Math.max(1, c.getResources().getConfiguration().fontScale)), Art.WHITE)); // the layout gives it its colour, so it's right in light and dark
            v.setContentDescription(FIGURES[i][1], num);
            v.setTextViewText(FIGURES[i][2], name);
            if (r != null && r.me) color(c, v, FIGURES[i][2], R.color.note_red); // your line's colour
        }
        boolean lines = false;
        if (x.rows != null) for (Points.Row r : x.rows) lines |= r.days.length > 1;
        v.setViewVisibility(R.id.n_lines, lines ? View.VISIBLE : View.GONE);
        if (!lines) return v;
        int other = 0;
        int[] of3 = {R.id.n_l1, R.id.n_l2};
        v.setViewVisibility(R.id.n_l2, n > 2 ? View.VISIBLE : View.GONE);
        for (Points.Row r : x.rows) if (r.me || other < 2) v.setImageViewIcon(r.me ? R.id.n_l0 : of3[other++], Art.line(c, r, x.rows));
        return v;
    }

    private static void color(Context c, RemoteViews v, int id, int color) {
        if (Build.VERSION.SDK_INT >= 31) v.setColor(id, "setTextColor", color); else v.setTextColor(id, c.getColor(color));
    }

    /** The kinds, as Android lists them. Made when the app opens, so they can be found there before the first one comes. */
    static final String[] KINDS = {"goals", "evening", "board", "cheers", "updates"};
    private static final String[][] SAYS = {{"Goals and your day", "When you reach a goal, reach your calorie range or finish every task while the app is closed"},
            {"Evening reminder", "What's left of your tasks, once in the evening"}, {"Leaderboard", "When someone passes you or finishes a workout, and the last evening of the week"}, {"Cheers", "When someone you're head to head with cheers"}, {"Updates", "When there's a new version of the app"}};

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
