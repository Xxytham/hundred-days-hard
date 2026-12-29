package app.hundreddayshard;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Paint;
import android.graphics.Typeface;
import android.os.Build;
import android.util.SizeF;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONObject;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;

/** Home-screen widget: Now in small. The week's score on the binding, the day number (crossed off once the app has crossed it
 *  off), a square per task, and what's left today; a task the app can't tick by itself is ticked right there (Tick). The
 *  taller it is, the more of the list shows. Its colours are the app's theme (Settings, Appearance). */
public class Widget extends AppWidgetProvider {
    private static final String NEW_DAY = "app.hundreddayshard.NEW_DAY";

    // The system asks for one when a widget is added, after a restart of the phone and after an update of the app
    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        refresh(c, true);
        SyncJob.schedule(c);
    }

    @Override
    public void onReceive(Context c, Intent i) {
        if (NEW_DAY.equals(i.getAction())) refresh(c);
        else super.onReceive(c, i);
    }

    @Override
    public void onEnabled(Context c) {
        SyncJob.schedule(c);
    }

    @Override
    public void onDisabled(Context c) {
        SyncJob.schedule(c);
    }

    private static int[] ids(Context c) {
        int[] ids = AppWidgetManager.getInstance(c).getAppWidgetIds(new ComponentName(c, Widget.class));
        return ids == null ? new int[0] : ids;
    }

    /** Is there one on the home screen? */
    static boolean on(Context c) { return ids(c).length > 0; }

    private static long nextDay = 0;

    /** Draws it again if anything it's drawn from has changed: the page's numbers, the day, the phone's theme. */
    static void refresh(Context c) { refresh(c, false); }

    /** A widget that can't be drawn stays as it was: it must never take the app down with it. */
    private static synchronized void refresh(Context c, boolean always) {
        try { redraw(c, always); } catch (RuntimeException e) { android.util.Log.w("Widget", "not drawn", e); }
    }

    private static void redraw(Context c, boolean always) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        int[] ids = ids(c);
        if (ids.length == 0) return;
        turnAtMidnight(c);
        JSONObject s = Today.read(c);
        android.content.res.Configuration look = c.getResources().getConfiguration();
        String from = Today.today() + java.util.Arrays.toString(ids) + look.uiMode + look.fontScale + look.densityDpi + look.getLocales() + c.getSharedPreferences("app", Context.MODE_PRIVATE).getString("theme", "") + s;
        from = java.util.UUID.nameUUIDFromBytes(from.getBytes()).toString();
        android.content.SharedPreferences prefs = c.getSharedPreferences("app", Context.MODE_PRIVATE);
        if (!always && from.equals(prefs.getString("widgetDrawn", ""))) return;
        RemoteViews v;
        if (Build.VERSION.SDK_INT >= 31) { // one layout per height, so a taller widget shows more of the list; the launcher picks
            java.util.Map<SizeF, RemoteViews> all = new java.util.HashMap<>();
            all.put(new SizeF(110, 80), draw(c, s, 0)); // too narrow for the list: the day, its squares and the score
            all.put(new SizeF(110, 142), draw(c, s, -3));
            for (int n = 2; n <= 7; n++) all.put(new SizeF(240, 46 + 32 * n), draw(c, s, n));
            v = new RemoteViews(all);
        } else {
            int h = m.getAppWidgetOptions(ids[0]).getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 110), w = m.getAppWidgetOptions(ids[0]).getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 250);
            v = draw(c, s, w < 240 ? 0 : Math.max(2, Math.min(7, (h - 46) / 32)));
        }
        m.updateAppWidget(ids, v);
        prefs.edit().putString("widgetDrawn", from).apply();
    }

    /** Text in the widget grows with the phone's, up to 15%: there's no more room in it. */
    static float type(Context c) { return Math.max(0.9f, Math.min(1.15f, c.getResources().getConfiguration().fontScale)); }

    private static final int[][] PLACES = {{R.id.w_p0, R.id.w_n0, R.id.w_s0}, {R.id.w_p1, R.id.w_n1, R.id.w_s1}, {R.id.w_p2, R.id.w_n2, R.id.w_s2}};

    /** The widget with room for this many lines of what's left; 0 or less = narrow, without the list (-3 = as tall as 3 lines). */
    static RemoteViews draw(Context c, JSONObject s, int lines) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget);
        Art.Look k = Art.Look.of(c);
        float ts = type(c);
        boolean list = lines > 0;
        int day = Today.dayNumber(s), total = s.optInt("total", 100), tasks = Left.total(s), done = Left.done(s);
        boolean setUp = s.has("startDate"), isToday = Today.today().equals(s.optString("date"));
        int shown = Math.max(1, Math.min(day, total));
        boolean crossed = setUp && isToday && tasks > 0 && s.optInt("tasksDone", 0) >= tasks, ready = setUp && Left.ready(s);

        v.setInt(R.id.w_root, "setBackgroundColor", k.paper);
        int[] race = Left.race(s);
        v.setViewVisibility(R.id.w_strip, race != null ? View.VISIBLE : View.GONE);
        v.setViewVisibility(R.id.w_bind, race != null ? View.GONE : View.VISIBLE);
        v.setInt(R.id.w_strip, "setBackgroundColor", k.bind);
        v.setInt(R.id.w_bind, "setBackgroundColor", k.bind);
        if (race != null) { // as on Now's binding: whoever leads first, everyone behind fainter
            JSONObject r = s.optJSONObject("race"), third = r.optJSONObject("u");
            String[] who = {"You", r.optString("n", "Them"), third == null ? "" : third.optString("n", "Them")};
            List<Integer> order = new ArrayList<>();
            for (int i = 0; i < race.length; i++) order.add(i);
            order.sort((a, b) -> race[b] - race[a]); // level: you, then in the order they joined
            int count = order.size();
            boolean tight = count > 2 && race[order.get(0)] > 99;
            float dp = c.getResources().getDisplayMetrics().density, room = 208 * dp; // what a widget 240 dp wide has for them
            Bitmap[] figs = new Bitmap[count];
            for (int i = 0; i < count; i++) {
                figs[i] = Art.figure(c, new String[] {String.valueOf(race[order.get(i)])}, tight ? 14 : 19, race[order.get(i)] < race[order.get(0)] ? 0xFF9A9A98 : 0xFFF4F4F2);
                room -= figs[i].getWidth() + 7 * dp + (i > 0 ? 6 * dp : 0);
            }
            // The numbers always fit. The names share what's left, the short ones first; a long one is cut
            Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
            p.setTypeface(Typeface.DEFAULT_BOLD); p.setTextSize((tight ? 12 : 13) * ts * dp);
            List<Integer> small = new ArrayList<>(order);
            small.sort((a, b) -> Float.compare(p.measureText(who[a]), p.measureText(who[b])));
            int[] wide = new int[3];
            for (int i = 0; i < count; i++) { int n = small.get(i); wide[n] = (int) Math.min(Math.ceil(p.measureText(who[n])) + 2 * dp, Math.max(0, room / (count - i))); room -= wide[n]; }
            StringBuilder says = new StringBuilder();
            for (int i = 0; i < 3; i++) {
                boolean on = i < count;
                v.setViewVisibility(PLACES[i][0], on ? View.VISIBLE : View.GONE);
                if (i == 2) v.setViewVisibility(R.id.w_gap, on ? View.VISIBLE : View.GONE);
                if (!on) continue;
                int n = order.get(i);
                v.setImageViewBitmap(PLACES[i][2], figs[i]);
                v.setTextViewText(PLACES[i][1], who[n]);
                v.setTextColor(PLACES[i][1], race[n] < race[order.get(0)] ? 0xFF9A9A98 : 0xFFF4F4F2);
                v.setInt(PLACES[i][1], "setMaxWidth", wide[n]);
                Tick.size(v, PLACES[i][1], (tight ? 12 : 13) * ts);
                v.setViewVisibility(PLACES[i][1], list ? View.VISIBLE : View.GONE);
                says.append(i > 0 ? ", " : "").append(who[n]).append(' ').append(race[n]);
            }
            v.setContentDescription(R.id.w_strip, says);
            v.setOnClickPendingIntent(R.id.w_strip, open(c, 6, "race"));
        }
        boolean low = Math.abs(lines) < 3; // two lines tall: a smaller number, and no squares under it
        v.setImageViewBitmap(R.id.w_num, Art.day(c, setUp ? String.valueOf(shown) : "100", crossed, low ? race != null ? 42 : 52 : shown > 99 && setUp || !setUp ? 48 : 56, k.ink));
        v.setContentDescription(R.id.w_num, setUp ? "Day " + shown + " of " + total + (crossed ? ", crossed off" : "") : "100 Days Hard");
        v.setTextViewText(R.id.w_of, setUp ? "of " + total : "Days Hard");
        v.setTextColor(R.id.w_of, k.dim);
        Tick.size(v, R.id.w_of, 13 * ts);
        v.setViewVisibility(R.id.w_side, list ? View.VISIBLE : View.GONE);
        v.setViewVisibility(R.id.w_tasks, tasks > 0 && !low ? View.VISIBLE : View.GONE);
        if (tasks > 0) {
            v.setImageViewBitmap(R.id.w_tasks, Art.marks(c, done, tasks, k, Math.min(10f, 92f / (Math.min(12, tasks) * 1.28f))));
            v.setContentDescription(R.id.w_tasks, done + " of " + tasks + " tasks done");
        }

        // What's left, or that there's nothing left
        java.util.List<Left.Row> rows = setUp && list && !crossed ? Left.rows(s) : new java.util.ArrayList<>();
        // A countdown from Settings, worked out here so it moves on each day even before the app opens
        long left = -1;
        try { String cd = s.optString("cdDate", ""); if (!cd.isEmpty()) left = ChronoUnit.DAYS.between(LocalDate.now(), LocalDate.parse(cd)); } catch (Exception ignored) { }
        if (left >= 0) {
            Left.Row r = new Left.Row();
            r.id = "countdown"; r.name = s.optString("cdName", "Countdown"); r.togo = left == 0 ? "today" : left + (left == 1 ? " day" : " days");
            if (list) rows.add(Math.min(rows.size(), Math.max(0, lines - (lines >= 3 ? 2 : 1))), r);
        }
        boolean say = !setUp || crossed || ready || rows.isEmpty();
        v.setViewVisibility(R.id.w_done, say ? View.VISIBLE : View.GONE);
        v.setViewVisibility(R.id.w_run, say ? View.VISIBLE : View.GONE);
        if (say) {
            int streak = s.optInt("streak", 0), all = Math.max(streak, s.optInt("crossed", 0));
            v.setTextViewText(R.id.w_done, !setUp ? "Open the app to start" : crossed ? "Crossed off" : ready ? "Every task is done" : "Nothing left today");
            v.setTextViewText(R.id.w_run, !setUp ? "" : ready ? "Tap to cross it off" : all + (all == 1 ? " day" : " days") + (streak > 1 ? ", " + streak + " in a row" : ""));
            Tick.size(v, R.id.w_done, 16 * ts);
            Tick.size(v, R.id.w_run, 14 * ts);
            v.setTextColor(R.id.w_done, k.ink);
            v.setTextColor(R.id.w_run, k.dim);
        }
        v.setViewVisibility(R.id.rows, rows.isEmpty() || ready ? View.GONE : View.VISIBLE);
        // Push-ups, on the last line once it's three tall: opens the counter, no workout needed
        JSONObject pu = s.optJSONObject("pu");
        boolean push = setUp && pu != null && lines >= 3;
        v.setViewVisibility(R.id.w_push, push ? View.VISIBLE : View.GONE);
        if (push) {
            int n = isToday ? pu.optInt("n") : 0, best = pu.optInt("b");
            v.setInt(R.id.w_line, "setBackgroundColor", k.track);
            v.setImageViewBitmap(R.id.w_stack, Art.stack(c, 18));
            v.setTextColor(R.id.w_pname, k.ink);
            v.setTextColor(R.id.w_pbest, k.dim);
            Tick.size(v, R.id.w_pname, 14 * ts);
            Tick.size(v, R.id.w_pbest, 13 * ts);
            v.setViewPadding(R.id.w_push, 0, Math.round((rows.isEmpty() || ready ? 7 : 0) * c.getResources().getDisplayMetrics().density), 0, 0);
            v.setTextViewText(R.id.w_pbest, n > 0 ? n + " today" : best > 0 ? "Best " + best : "");
            v.setOnClickPendingIntent(R.id.w_push, open(c, 8, "log/pushups"));
        }
        Tick.list(c, v, rows, push ? lines - 1 : lines, k, true, true);
        v.setOnClickPendingIntent(R.id.w_root, open(c, 1, "today"));
        return v;
    }

    private static PendingIntent open(Context c, int code, String where) {
        return PendingIntent.getActivity(c, code, new Intent(Intent.ACTION_VIEW, android.net.Uri.parse("hundreddayshard://" + where), c, MainActivity.class)
                .setFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    /** The day number and the countdown turn at midnight. An alarm that waits for the phone to be awake does it, so nothing
     *  has to wake it (the widget used to ask for a redraw every 30 minutes, day and night). Everything else that changes
     *  comes with the page's numbers or the hourly SyncJob. */
    private static void turnAtMidnight(Context c) {
        long at = LocalDate.now().plusDays(1).atStartOfDay(java.time.ZoneId.systemDefault()).toInstant().toEpochMilli() + 1000;
        if (at == nextDay) return;
        android.app.AlarmManager am = c.getSystemService(android.app.AlarmManager.class);
        if (am == null) return;
        am.setWindow(android.app.AlarmManager.RTC, at, 10 * 60 * 1000L, PendingIntent.getBroadcast(c, 2, new Intent(NEW_DAY, null, c, Widget.class),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        nextDay = at;
    }
}
