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
import android.os.Bundle;
import android.util.SizeF;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONObject;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;

/** Home-screen widget: Now in small, on one calm surface. The day number (crossed off once the app has crossed it off), the week's score,
 *  the whole day's list, and Push-ups and today's workout one tap away. A task the app can't tick by itself is ticked right there (Tick).
 *  It's drawn for the size it really has on the home screen (Fit). Its colours are the app's theme (Settings, Appearance). */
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

    // Made larger or smaller, or the phone was turned
    @Override
    public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle o) { refresh(c); }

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
        StringBuilder all = new StringBuilder();
        for (int id : ids) all.append(id).append(sizes(m, id));
        String from = Today.today() + all + look.uiMode + look.fontScale + look.densityDpi + look.getLocales() + c.getSharedPreferences("app", Context.MODE_PRIVATE).getString("theme", "") + s;
        from = java.util.UUID.nameUUIDFromBytes(from.getBytes()).toString();
        android.content.SharedPreferences prefs = c.getSharedPreferences("app", Context.MODE_PRIVATE);
        if (!always && from.equals(prefs.getString("widgetDrawn", ""))) return;
        for (int id : ids) m.updateAppWidget(id, views(c, s, sizes(m, id)));
        prefs.edit().putString("widgetDrawn", from).apply();
    }

    /** The sizes it has on the home screen, in dp: upright and, where that turns too, on its side. Empty when the launcher doesn't say. */
    private static List<SizeF> sizes(AppWidgetManager m, int id) {
        List<SizeF> out = new ArrayList<>();
        Bundle o = m.getAppWidgetOptions(id);
        List<SizeF> l = Build.VERSION.SDK_INT >= 31 ? o.getParcelableArrayList(AppWidgetManager.OPTION_APPWIDGET_SIZES) : null;
        if (l == null || l.isEmpty()) {
            l = new ArrayList<>();
            l.add(new SizeF(o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH), o.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT)));
            l.add(new SizeF(o.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH), o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT)));
        }
        for (SizeF x : l) if (x.getWidth() >= 80 && x.getHeight() >= 60 && x.getWidth() < 1500 && x.getHeight() < 1500 && !out.contains(x) && out.size() < 4) out.add(x);
        return out;
    }

    // For a launcher that doesn't say how large it is; and a few of them for the moment after it has been made larger. The launcher takes the nearest that fits
    private static final int[][] STEPS = {{110, 80}, {110, 190}, {225, 110}, {300, 80}, {300, 160}, {300, 260}, {110, 150}, {110, 260}, {225, 160}, {225, 260}, {300, 120}, {300, 200}, {300, 360}};

    /** The widget at the sizes it has, and a few more. Before Android 12 there's only one. */
    static RemoteViews views(Context c, JSONObject s, List<SizeF> sizes) {
        Draw d = new Draw(c, s);
        if (Build.VERSION.SDK_INT < 31) return sizes.isEmpty() ? d.at(250, 110) : d.at(sizes.get(0).getWidth(), sizes.get(0).getHeight());
        java.util.Map<SizeF, RemoteViews> all = new java.util.HashMap<>(); // 16 at most
        for (int i = 0; i < (sizes.isEmpty() ? STEPS.length : 6); i++) all.put(new SizeF(STEPS[i][0], STEPS[i][1]), d.at(STEPS[i][0], STEPS[i][1]));
        for (SizeF x : sizes) all.put(x, d.at(x.getWidth(), x.getHeight()));
        return new RemoteViews(all);
    }

    /** Text in the widget grows with the phone's, up to 15%: there's no more room in it. */
    static float type(Context c) { return Math.max(0.95f, Math.min(1.15f, c.getResources().getConfiguration().fontScale)); }

    /** One day's widget, at any size. */
    static final class Draw {
        private static final float PAD = 16, LINE = Fit.LINE; // the app's own margin
        private final Context c;
        private final Art.Look k;
        private final float ts, dp;
        private final Paint plain = face("sans-serif"), firm = face("sans-serif-medium");
        private final java.util.Map<String, Bitmap> pics = new java.util.HashMap<>(); // the same picture once, however many sizes there are

        private final boolean setUp, crossed, ready;
        private final int day, total, tasks, done, streak;
        private final List<Left.Row> list = new ArrayList<>();
        private final Left.Lift lift;
        private Left.Row workout; // the same as one of the list, for where there's no room for the keys
        private final String pushes; // null: no Push-ups (the app isn't set up)
        private final List<String> names = new ArrayList<>(); // whoever leads first
        private final List<Integer> points = new ArrayList<>();
        private final String more; // after the day is crossed off

        Draw(Context c, JSONObject s) {
            this.c = c;
            k = Art.Look.of(c);
            ts = type(c);
            dp = c.getResources().getDisplayMetrics().density;
            boolean today = Today.today().equals(s.optString("date"));
            setUp = s.has("startDate");
            total = s.optInt("total", 100);
            day = Math.max(1, Math.min(Today.dayNumber(s), total));
            tasks = Left.total(s);
            done = Left.done(s);
            crossed = setUp && today && tasks > 0 && s.optInt("tasksDone", 0) >= tasks;
            ready = setUp && Left.ready(s);
            streak = s.optInt("streak", 0);
            lift = setUp ? Left.lift(s) : null;
            int all = Math.max(streak, s.optInt("crossed", 0));
            more = all + (all == 1 ? " day" : " days") + (streak > 1 ? ", " + streak + " in a row" : "");
            JSONObject pu = s.optJSONObject("pu");
            int n = pu == null || !today ? 0 : pu.optInt("n");
            pushes = !setUp || pu == null ? null : n > 0 ? Today.fmt(n) : pu.optInt("b") > 0 ? "Best " + pu.optInt("b") : "";
            if (setUp) for (Left.Row r : Left.all(s)) if (lift == null || !"workout".equals(r.id)) list.add(r); else { // the workout has its own key, and that's done when the task is
                if (r.done && !lift.done) lift.name = "Workout"; // by a walk or some cardio
                if (!lift.going) lift.now = r.now;
                lift.done = r.done;
                r.name = lift.name;
                workout = r;
            }
            countdown(s);
            int[] race = Left.race(s);
            if (race == null) return;
            JSONObject r = s.optJSONObject("race"), third = r.optJSONObject("u");
            String[] who = {"You", r.optString("n", "Them"), third == null ? "" : third.optString("n", "Them")};
            List<Integer> order = new ArrayList<>();
            for (int i = 0; i < race.length; i++) order.add(i);
            order.sort((a, b) -> race[b] - race[a]); // level: you, then in the order they joined
            for (int i : order) { names.add(who[i]); points.add(race[i]); }
        }

        /** A countdown from Settings, worked out here so it moves on each day even before the app opens. */
        private void countdown(JSONObject s) {
            long left = -1;
            try { String cd = s.optString("cdDate", ""); if (!cd.isEmpty()) left = ChronoUnit.DAYS.between(LocalDate.now(), LocalDate.parse(cd)); } catch (Exception ignored) { }
            if (left < 0 || !setUp) return;
            Left.Row r = new Left.Row();
            r.id = ""; r.name = s.optString("cdName", "Countdown"); r.now = r.room = left == 0 ? "today" : left + (left == 1 ? " day" : " days");
            list.add(r);
        }

        private static Paint face(String name) {
            Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
            p.setTypeface(Typeface.create(name, Typeface.NORMAL)); // the one its layouts name, so it's as wide on the home screen as it was measured here, whatever font the phone uses itself
            p.setTextSize(100);
            return p;
        }

        private float wide(Paint p, String text, float size) { return p.measureText(text) / 100 * size + 0.5f; }
        private int px(float v) { return Math.round(v * dp); }
        private RemoteViews view(int layout) { return new RemoteViews(c.getPackageName(), layout); }
        private interface Make { Bitmap it(); }
        private Bitmap pic(String key, Make m) { return pics.computeIfAbsent(key, x -> m.it()); }

        private Bitmap number(float high) { return pic("day" + high, () -> Art.day(c, setUp ? String.valueOf(day) : "100", crossed, high, k)); }
        private Bitmap figure(int n, float high, boolean strong) { return pic("n" + n + high + strong, () -> Art.figure(c, new String[] {String.valueOf(n)}, high, strong ? k.ink : k.dim)); }

        RemoteViews at(float w, float h) {
            float in = w - 2 * PAD, down = h - 2 * PAD;
            if (in < 190) return narrow(in, down);
            // The day on top of the list, or beside it, as large as it likes or closer together: whichever leaves the list more room. It's the same
            // one all day long, since it only goes by the names
            Plan best = null;
            Head head = null;
            boolean side = false;
            float wide = 0;
            boolean low = down < 130 && !names.isEmpty(); // low: three things on top of each other don't go in, so what it's out of stands beside it
            for (int close = 0; close < 2; close++) {
                Head a = head(in, true, close == 1);
                Plan top = plan(in, down - Math.max(tall(a.num), a.race ? score(a) : 0) - RULE);
                top.worth += close * 3;
                if (best == null || top.worth < best.worth) { best = top; head = a; side = false; }
                if (w < 280) continue;
                Head b = new Head();
                b.beside = b.two = low;
                b.num = low ? names.size() > 2 ? 30 : NUM : down < 130 ? 40 : 42;
                b.text = low || close == 1 ? 13 : 13 * ts;
                b.fig = low ? 11 : close == 1 ? 13 : 15;
                b.race = !names.isEmpty();
                float left = low ? day(b) : Math.max(number(b.num).getWidth() / dp, Math.max(wide(plain, says(0), b.text), wide(plain, says(1), b.text)));
                for (int i = 0; i < names.size(); i++) left = Math.max(left, wide(plain, names.get(i), b.text) + 7 + figure(points.get(i), b.fig, i == 0).getWidth() / dp);
                left = Math.min(left, w * (low ? 0.27f : 0.33f));
                Plan next = plan(in - left - (low ? 10 : 18), down);
                next.worth += close * 3 + 4;
                if (next.worth < best.worth) { best = next; head = b; side = true; wide = left; }
            }
            RemoteViews v = view(!side ? R.layout.widget : low ? R.layout.widget_low : R.layout.widget_side);
            day(v, head, best.keys);
            if (side) {
                v.setImageViewBitmap(R.id.w_gauge, Art.blank(c, Math.max(1, px(wide)), 1)); // nothing to see: it holds the column open, on every Android there is
                v.setViewPadding(R.id.w_wide, 0, 0, 0, px(best.keys ? 6 : 0)); // level with what's beside it
                race(v, head, LINES, wide);
            } else {
                race(v, head, BESIDE, in - day(head));
                v.setInt(R.id.w_rule, "setBackgroundColor", k.track);
            }
            list(v, best);
            return v;
        }

        /** Two squares of a home screen wide: the day, then the score, and under them the list. Where that's too little, a square per task. */
        private RemoteViews narrow(float in, float down) {
            Head head = head(in, false, false);
            if (down < 110) head.num = 30;
            while (day(head) > in && head.num > 24) head.num -= 2;
            float top = tall(head.num), points = head.race ? score(head) + 7 : 0;
            if (down < 110) {
                RemoteViews v = view(R.layout.widget_small);
                head.race &= top + 10 + points <= down; // and 9 for the squares
                day(v, head, false);
                race(v, head, UNDER, in);
                v.setViewVisibility(R.id.w_tasks, tasks > 0 ? View.VISIBLE : View.GONE);
                if (tasks == 0) return v;
                v.setImageViewBitmap(R.id.w_tasks, Art.marks(c, done, tasks, k, Math.min(9f, in / (Math.min(12, tasks) * 1.28f))));
                v.setContentDescription(R.id.w_tasks, done + " of " + tasks + " tasks done");
                return v;
            }
            Plan p = plan(in, down - top - points - RULE);
            if (head.race) { // a task left out is worse than no score
                Plan q = plan(in, down - top - RULE);
                if (q.worth + 45 < p.worth) { p = q; head.race = false; }
            }
            RemoteViews v = view(R.layout.widget_tall);
            day(v, head, p.keys);
            race(v, head, UNDER, in);
            v.setInt(R.id.w_rule, "setBackgroundColor", k.track);
            list(v, p);
            return v;
        }

        private static final String PUSH = "Push-ups";

        private int keys() { return (pushes == null ? 0 : 1) + (lift == null ? 0 : 1); }

        // ---------- the list ----------

        private static final float KEY = 26, EACH = 36, NUM = 34, RULE = 12; // how tall a key is (it goes on into the margin), the most a row gets, the day number, the line over the list with its room

        private static final class Plan { Fit f; List<Left.Row> l; boolean keys, two, bare; float w, h; double worth; String rest; } // h: the list's own, without the keys; bare: only names, the boxes still fill

        /** What goes into this much room: the list, with the keys under it unless that leaves a task out. */
        private Plan plan(float w, float h) {
            boolean two = keys() > 1 && Fit.BOX * 2 + Fit.GAP + wide(firm, PUSH, Fit.SMALL) + wide(firm, lift.name, Fit.SMALL) > w; // too narrow for both: one under the other
            float high = two ? 2 * KEY : keys() > 0 ? KEY : 0;
            Plan a = fill(list, w, h - high);
            a.keys = keys() > 0;
            a.two = two;
            if (!a.keys) return a;
            List<Left.Row> all = new ArrayList<>(list);
            if (workout != null) all.add(workout);
            Plan b = fill(all, w, h);
            b.worth += 30;
            return b.worth < a.worth ? b : a;
        }

        /** With the numbers, unless a name would be cut for them. */
        private Plan fill(List<Left.Row> list, float w, float h) {
            Plan a = fill(list, w, h, false), b = a.f == null ? a : fill(list, w, h, true);
            if (b.worth + 10 >= a.worth) return a; // smaller letters before no numbers
            b.worth += 10;
            return b;
        }

        private Plan fill(List<Left.Row> list, float w, float h, boolean bare) {
            Plan p = new Plan();
            p.bare = bare;
            p.w = w;
            p.h = h;
            p.l = list;
            if (list.isEmpty() || say() != null) { p.worth = h < 40 ? 50 : 0; return p; }
            p.f = fit(p.l, null, w, h, bare);
            p.worth = p.f.worth;
            if (p.f.show == list.size()) return p;
            // More than fits: what the app has seen done makes room first, and the last place says how many more there are
            int room = p.f.show - 1, left = 0, out = 0;
            List<Left.Row> open = new ArrayList<>();
            for (Left.Row r : list) if (!r.done || r.tick) open.add(r);
            for (int i = room; i < open.size(); i++) if (!open.get(i).done) left++;
            out = list.size() - Math.min(room, open.size());
            p.l = new ArrayList<>(open.subList(0, Math.min(room, open.size())));
            p.rest = left > 0 ? left + " more" : out + " done";
            double worth = p.worth;
            p.f = fit(p.l, p.rest, w, h, bare);
            p.worth = worth;
            return p;
        }

        private Fit fit(List<Left.Row> l, String rest, float w, float h, boolean bare) {
            float[] out = new float[l.size() + (rest == null ? 0 : 1)];
            boolean[] whole = new boolean[out.length];
            int first = 0; // what's ticked by hand; then what fills by itself
            for (int i = 0; i < l.size(); i++) {
                Left.Row r = l.get(i);
                whole[i] = !r.room.isEmpty();
                if (!r.self && first == i) first++;
                out[i] = wide(plain, r.name, 1) + (bare || r.room.isEmpty() ? 0 : 0.37f + Math.max(wide(plain, r.room, 1), wide(plain, r.now, 1))) - 0.5f;
            }
            if (rest != null) out[l.size()] = wide(plain, rest, 1);
            return Fit.best(out, whole, rest == null ? first : 0, w, h, 14 * ts, EACH);
        }

        private void list(RemoteViews v, Plan p) {
            v.removeAllViews(R.id.rows);
            String[] say = say();
            boolean rows = say == null && p.f != null;
            v.setViewVisibility(R.id.rows, rows ? View.VISIBLE : View.GONE);
            v.setViewVisibility(R.id.w_say, rows ? View.GONE : View.VISIBLE);
            if (!rows) {
                if (say == null) say = new String[] {"", ""};
                text(v, R.id.w_done, say[0], 16 * ts, k.ink);
                text(v, R.id.w_run, say[1], 14 * ts, k.dim);
            } else {
                int high = p.f.rows, of = Math.max(high, (int) Math.floor(p.h / EACH)); // room that's left over stays at the bottom
                for (int y = 0; y < of; y++) {
                    RemoteViews row = view(R.layout.row);
                    row.removeAllViews(R.id.r_row);
                    for (int x = 0; x < p.f.cols && y < high; x++) {
                        int i = p.f.at(x, y);
                        row.addView(R.id.r_row, cell(i >= 0 && i < p.l.size() ? p.l.get(i) : null, i == p.l.size() ? p.rest : null, p.f, x, p.bare));
                    }
                    v.addView(R.id.rows, row);
                }
            }
            keys(v, p);
        }

        private RemoteViews cell(Left.Row r, String rest, Fit f, int col, boolean bare) {
            RemoteViews x = view(R.layout.cell);
            x.setViewPadding(R.id.r_root, 0, 0, col < f.cols - 1 ? px(Fit.GAP) : 0, 0);
            if (Build.VERSION.SDK_INT >= 31) x.setViewLayoutWidth(R.id.r_root, f.wide[col] + (col < f.cols - 1 ? Fit.GAP : 0), android.util.TypedValue.COMPLEX_UNIT_DIP);
            if (r == null) {
                x.setViewVisibility(R.id.r_box, View.INVISIBLE);
                text(x, R.id.r_name, rest == null ? "" : rest, f.text, k.dim);
                x.setViewVisibility(R.id.r_now, View.GONE);
                return x;
            }
            float box = f.high < 20 ? 14 : 16;
            if (r.id.isEmpty()) x.setViewVisibility(R.id.r_box, View.GONE);
            else x.setImageViewBitmap(R.id.r_box, pic("box" + box + r.done + r.food + r.tick + Math.round(r.part * 20), () -> Art.box(c, r, k, box)));
            text(x, R.id.r_name, r.name, f.text, r.done ? k.dim : k.ink);
            if (f.lines > 1) x.setInt(R.id.r_name, "setMaxLines", f.lines);
            x.setViewVisibility(R.id.r_now, bare || r.now.isEmpty() ? View.GONE : View.VISIBLE);
            text(x, R.id.r_now, r.now, f.text, k.dim);
            if (r == workout) x.setOnClickPendingIntent(R.id.r_root, open(c, 18, lift.open));
            if (r.tick) Tick.on(c, x, r);
            else x.setContentDescription(R.id.r_root, r.name + (r.now.isEmpty() ? "" : " " + r.now) + (r.done ? ", done" : ""));
            return x;
        }

        /** What's there instead of the list, in two lines, or null. */
        private String[] say() {
            return !setUp ? new String[] {"Open the app to start", ""} : crossed ? new String[] {"Crossed off", more} : list.isEmpty() ? new String[] {"Nothing left today", more.startsWith("0 ") ? "" : more} : null;
        }

        // ---------- the two keys ----------

        private void keys(RemoteViews v, Plan p) {
            v.setViewVisibility(R.id.w_keys, p.keys ? View.VISIBLE : View.GONE);
            v.removeAllViews(R.id.w_two);
            if (!p.keys) return;
            v.setInt(R.id.w_line, "setBackgroundColor", k.track);
            float t = p.f == null ? 14 * ts : p.f.text, w = p.w, half = p.f != null && p.f.cols > 1 ? p.f.wide[0] : (w - Fit.GAP) / 2; // each under its column
            String name = lift == null ? "" : lift.name, now = pushes;
            boolean beside = keys() > 1 && !p.two;
            if (beside) { // both whole: a little smaller, then without how many it was at best, then "Push" for "Push day"
                for (; t > Fit.SMALL && need(PUSH, now, t) + need(name, lift.now, t) + Fit.GAP > w; ) t -= 0.5f;
                if (need(PUSH, now, t) + need(name, lift.now, t) + Fit.GAP > w && now.startsWith("Best")) now = "";
                if (need(PUSH, now, t) + need(name, lift.now, t) + Fit.GAP > w && name.endsWith(" day")) name = name.substring(0, name.length() - 4);
                half = Math.max(need(PUSH, now, t), Math.min(half, w - Fit.GAP - need(name, lift.now, t)));
            }
            RemoteViews row = view(R.layout.keys);
            row.removeAllViews(R.id.r_row);
            if (pushes != null) row.addView(R.id.r_row, key("log/pushups", PUSH, now, false, false, t, beside ? half : w, beside));
            if (p.two) {
                v.addView(R.id.w_two, row);
                row = view(R.layout.keys);
                row.removeAllViews(R.id.r_row);
            }
            if (lift != null) row.addView(R.id.r_row, key(lift.open, name, lift.now, lift.done, lift.going, t, beside ? w - Fit.GAP - half : w, false));
            v.addView(R.id.w_two, row);
        }

        private float need(String name, String now, float t) { return Fit.BOX + wide(firm, name, t) + (now.isEmpty() ? 0 : 5 + wide(plain, now, t)); }

        private RemoteViews key(String where, String name, String now, boolean done, boolean going, float t, float w, boolean first) {
            RemoteViews x = view(R.layout.key);
            boolean push = name.equals(PUSH);
            int up = Math.max(0, px((KEY + 5 - t * LINE) / 2));
            x.setViewPadding(R.id.r_root, 0, up, first ? px(Fit.GAP) : 0, up);
            if (Build.VERSION.SDK_INT >= 31) x.setViewLayoutWidth(R.id.r_root, w + (first ? Fit.GAP : 0), android.util.TypedValue.COMPLEX_UNIT_DIP);
            x.setImageViewBitmap(R.id.r_box, pic(push ? "stack" : "bar" + done + going, () -> push ? Art.stack(c, 16) : done ? Art.done(c, k, 16) : Art.bar(c, going ? k.red : k.ink, 16)));
            text(x, R.id.r_name, name, t, done ? k.dim : k.ink);
            x.setViewVisibility(R.id.r_now, now.isEmpty() ? View.GONE : View.VISIBLE);
            text(x, R.id.r_now, now, t, k.dim);
            x.setContentDescription(R.id.r_root, name + (now.isEmpty() ? "" : " " + now) + (done ? ", done" : ""));
            x.setOnClickPendingIntent(R.id.r_root, open(c, push ? 8 : 18, where));
            return x;
        }

        // ---------- the day and the score ----------

        private static void text(RemoteViews v, int id, String t, float size, int color) {
            v.setTextViewText(id, t);
            v.setTextColor(id, color);
            Tick.size(v, id, size);
        }

        private static final int BESIDE = 0, UNDER = 1, LINES = 2;

        /** How large the day number and the score are, and what's beside the number. two: only what it's out of, on two lines. */
        private static final class Head { float num = NUM, fig = 17, text, gap = 18; boolean two, race, beside = true; }

        private static float tall(float num) { return num * 1.04f + 2; }
        private static float score(Head h) { return tall(h.fig) + 2 + h.text * LINE; }

        /** The day number with the two lines beside it. */
        private float day(Head h) { return number(h.num).getWidth() / dp + (h.two ? 5 + Math.max(wide(plain, "of", h.text), wide(plain, "" + total, h.text)) : 9 + Math.max(wide(plain, says(0), h.text), wide(plain, says(1), h.text))); }

        /** The day, with the score beside it (or under it): smaller bit by bit until every name is whole. */
        private Head head(float in, boolean beside, boolean close) {
            Head h = new Head();
            h.race = !names.isEmpty() || streak > 1;
            for (int i = close ? 1 : 0; i < 5; i++) {
                h.text = i == 0 ? 13 * ts : 13;
                h.gap = i == 0 ? 18 : i == 1 ? 15 : i < 4 ? 12 : beside ? 10 : 8;
                h.num = beside && i > 2 ? i > 3 ? 28 : 31 : close ? 31 : NUM;
                h.two = false;
                h.two = beside ? i > 1 : day(h) > in;
                h.fig = beside ? i > 3 ? 13 : i > 2 ? 14 : close ? 15 : 17 : i > 2 ? 12 : 14;
                float need = beside ? day(h) : -h.gap;
                for (int k = 0; k < names.size(); k++) need += h.gap + Math.max(wide(plain, names.get(k), h.text), figure(points.get(k), h.fig, k == 0).getWidth() / dp);
                if (need <= in) break;
            }
            return h;
        }

        /** The two lines beside the day number. */
        private String says(int line) {
            if (!setUp) return line == 0 ? "Days Hard" : "";
            if (ready) return line == 0 ? "All done" : "Cross it off";
            if (line == 0) return "of " + total;
            return tasks == 0 || crossed ? "" : tasks - done + " left";
        }

        private void day(RemoteViews v, Head h, boolean keys) { // and what every one of them has: its surface, its margins, a tap
            v.setInt(R.id.w_root, "setBackgroundColor", k.paper);
            v.setViewPadding(R.id.w_root, px(PAD), px(PAD), px(PAD), px(keys ? PAD - 6 : PAD)); // the keys bring 6 of their own, so a finger has more to hit
            v.setOnClickPendingIntent(R.id.w_root, open(c, 1, "today"));
            v.setImageViewBitmap(R.id.w_num, number(h.num));
            v.setContentDescription(R.id.w_num, setUp ? "Day " + day + " of " + total + (crossed ? ", crossed off" : "") : "100 Days Hard");
            text(v, R.id.w_of, h.two && setUp ? ready ? "All\ndone" : "of\n" + total : says(0), h.text, ready ? k.ink : k.dim);
            text(v, R.id.w_left, says(1), h.text, ready ? k.ink : k.dim);
            if (h.beside) v.setViewPadding(R.id.w_by, px(h.two ? 5 : 9), 0, 0, 0);
            v.setViewVisibility(R.id.w_left, h.two || says(1).isEmpty() ? View.GONE : View.VISIBLE);
        }

        /** Everybody's points, whoever leads first and the rest fainter: next to the day, under it, or each on a line. Nobody to race: the days in a row. */
        private void race(RemoteViews v, Head h, int how, float room) {
            v.removeAllViews(R.id.w_race);
            v.setViewVisibility(R.id.w_race, h.race ? View.VISIBLE : View.GONE);
            if (!h.race) return;
            int n = names.size();
            if (n == 0) { v.addView(R.id.w_race, one("in a row", streak, true, h, false, 99, how == BESIDE ? h.gap : 0)); return; }
            float[] need = new float[n];
            for (int i = 0; i < n; i++) need[i] = Math.max(wide(plain, names.get(i), h.text), figure(points.get(i), h.fig, i == 0).getWidth() / dp);
            float[] has = Fit.share(need, room - h.gap * (how == UNDER ? n - 1 : n));
            StringBuilder says = new StringBuilder();
            for (int i = 0; i < n; i++) {
                float fig = figure(points.get(i), h.fig, i == 0).getWidth() / dp;
                v.addView(R.id.w_race, one(names.get(i), points.get(i), points.get(i) >= points.get(0), h, how == LINES, how == LINES ? room - 6 - fig : Math.max(has[i], fig), i == 0 && how != BESIDE ? 0 : how == LINES ? 1.5f : h.gap));
                says.append(i > 0 ? ", " : "").append(names.get(i)).append(' ').append(points.get(i));
            }
            v.setContentDescription(R.id.w_race, says);
            v.setOnClickPendingIntent(R.id.w_race, open(c, 6, "race"));
        }

        private RemoteViews one(String name, int n, boolean strong, Head h, boolean line, float wide, float gap) {
            RemoteViews x = view(line ? R.layout.score_line : R.layout.score);
            x.setImageViewBitmap(R.id.s_num, figure(n, h.fig, strong));
            text(x, R.id.s_name, name, h.text, strong ? k.ink : k.dim);
            x.setInt(R.id.s_name, "setMaxWidth", px(wide) + 1);
            x.setViewPadding(R.id.s_root, line ? 0 : px(gap), line ? px(gap) : 0, 0, 0);
            return x;
        }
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
