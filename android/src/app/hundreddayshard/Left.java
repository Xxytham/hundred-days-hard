package app.hundreddayshard;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;

/**
 * What's left today, for the widget and the notifications: the same list as on Now, from the page's last snapshot
 * (Today) and the numbers Samsung Health added since. And ticks: a task the app can't tick by itself can be ticked from
 * either of them. That tick is kept here ("ticks") until the page opens and takes it into the day's data.
 */
final class Left {
    private Left() { }

    static final class Row {
        String id, name, togo = "", now = "", room = ""; // now: as far as it is, "5,409"; room: the widest that gets in a day, so its place never changes
        float part;               // 0 to 1, how full its box is
        boolean done, food, self, tick; // self: it fills by itself; tick: tapping it ticks it (or takes back a tick made here)
    }

    /** Everything that isn't done, in the order it helps: what you can tick now, then food, then what fills by itself,
     *  and last what was just ticked here, so it can be taken back. */
    static List<Row> rows(JSONObject s) {
        List<Row> can = new ArrayList<>(), food = new ArrayList<>(), self = new ArrayList<>(), ticked = new ArrayList<>();
        for (Row r : all(s)) {
            if (r.done) { if (r.tick) ticked.add(r); } // what the page knows is done isn't left
            else (r.food ? food : r.tick ? can : self).add(r);
        }
        can.addAll(food); can.addAll(self); can.addAll(ticked);
        return can;
    }

    /** The whole day for the widget, done or not, in an order that stays as it is from morning to night: what's ticked by hand as it stands
     *  on Now, then food, then what fills by itself. */
    static List<Row> all(JSONObject s) {
        List<Row> hand = new ArrayList<>(), self = new ArrayList<>();
        boolean today = Today.today().equals(s.optString("date"));
        JSONArray t = s.optJSONArray("tasks");
        for (int i = 0; t != null && i < t.length(); i++) {
            JSONObject o = t.optJSONObject(i);
            if (o == null) continue;
            Row r = new Row();
            r.id = o.optString("i"); r.name = o.optString("n");
            boolean here = today && o.optInt("p") == 1, auto = o.optInt("a") == 1;
            r.done = today && o.optInt("d") == 1 || met(s, r.id);
            r.tick = here || !r.done && !auto;
            if ("steps".equals(r.id) && auto) { meter(r, Today.num(s, "steps"), s.optDouble("stepsTarget", 0), ""); r.room = "00,000"; }
            else if ("protein".equals(r.id) && auto) { meter(r, Today.num(s, "protein"), s.optDouble("proteinGoal", 0), "\u00a0g"); r.room = "000\u00a0g"; }
            else if ("sleep".equals(r.id) && auto) { double m = Today.num(s, "sleepMin"), g = s.optDouble("sleepTarget", 8) * 60; r.part = (float) Math.min(1, m / g); r.togo = r.now = m > 0 ? Today.hm(m) : ""; r.room = "0 h 00 m"; }
            else if (today) { r.togo = r.now = r.room = o.optString("t"); r.part = (float) o.optDouble("f", 0); }
            r.self = auto || "steps".equals(r.id) || "protein".equals(r.id) || "sleep".equals(r.id); // these three can be ticked by hand until the day's first numbers are in
            (r.self ? self : hand).add(r);
        }
        double goal = s.optDouble("calorieGoal", 0), kcal = Today.num(s, "kcal");
        if (s.optBoolean("food", true) && goal > 0) {
            boolean build = "build".equals(s.optString("aim"));
            double low = build ? goal : goal - 100, top = goal + 100;
            Row r = new Row();
            r.id = "kcal"; r.name = "Calories"; r.food = r.self = true; r.room = "0,000";
            r.part = (float) Math.min(1, kcal / Math.max(1, low));
            r.done = kcal >= low && (build || kcal <= top);
            r.togo = kcal < low ? Today.fmt(low - kcal) + " to go" : !build && kcal > top ? Today.fmt(kcal - top) + " over" : "";
            r.now = !build && kcal > top ? r.togo : kcal > 0 ? Today.fmt(kcal) : "";
            hand.add(r);
        }
        hand.addAll(self);
        return hand;
    }

    /** Today's workout, for the widget's key: open = what opens it, now = how far it is. */
    static final class Lift {
        String open, name, now = "";
        boolean done, going;
    }

    /** The one that's going, the one that's done, or the one whose turn it is. null on a rest day, for somebody who doesn't lift, and from
     *  a page before v1.35. On a day the app hasn't been opened yet it's the one the page said comes next ("wn"). */
    static Lift lift(JSONObject s) {
        boolean today = Today.today().equals(s.optString("date"));
        JSONObject o = s.optJSONObject(today ? "wo" : "wn");
        if (o == null || !o.optString("i").matches("[a-z]{2,12}") || o.has("on") && !Today.today().equals(o.optString("on"))) return null;
        Lift l = new Lift();
        l.name = o.optString("n");
        l.done = o.optInt("d") == 1;
        l.going = o.optInt("g") == 1;
        l.open = l.done || l.going ? "workout" : "log/" + o.optString("i"); // its log where it was left, or how it went
        l.now = o.optString("t");
        return l;
    }

    /** Just the tasks still to do, for the evening's reminder. */
    static List<Row> tasks(JSONObject s) {
        List<Row> out = new ArrayList<>();
        for (Row r : rows(s)) if (!r.done && !r.food) out.add(r);
        return out;
    }

    /** The day as one bar for the evening's reminder: how full each task's piece is, 0 to 1, the done ones first, then what has begun. */
    static List<Float> pieces(JSONObject s) {
        List<Float> out = new ArrayList<>();
        for (Row r : all(s)) if (!r.food) out.add(r.done ? 1f : Math.max(0, Math.min(0.96f, r.part))); // one that isn't done never looks done
        out.sort(java.util.Collections.reverseOrder());
        return out;
    }

    /** What goes on each row of the evening's list: short ones two by two, in their order, one that's wider than half has the row to itself. */
    static List<int[]> pairs(List<Float> wide, float half) {
        List<int[]> out = new ArrayList<>();
        int open = -1; // the row with room for one more
        for (int i = 0; i < wide.size(); i++) {
            if (wide.get(i) > half) out.add(new int[] {i});
            else if (open < 0) { open = out.size(); out.add(new int[] {i}); }
            else { out.set(open, new int[] {out.get(open)[0], i}); open = -1; }
        }
        return out;
    }

    private static void meter(Row r, double v, double goal, String unit) {
        if (goal <= 0) return;
        r.part = (float) Math.min(1, v / goal);
        r.togo = Today.fmt(Math.max(0, goal - v)) + unit + " to go";
        r.now = v > 0 ? Today.fmt(v) + unit : "";
    }

    private static boolean met(JSONObject s, String id) {
        return ("steps".equals(id) || "sleep".equals(id) || "protein".equals(id)) && Today.autoMet(s, id) && auto(s, id);
    }

    /** Is this a task the page lets tick itself? */
    private static boolean auto(JSONObject s, String id) {
        JSONObject o = find(s, id);
        return o != null && o.optInt("a") == 1;
    }

    private static JSONObject find(JSONObject s, String id) {
        JSONArray t = s.optJSONArray("tasks");
        for (int i = 0; t != null && i < t.length(); i++) if (t.optJSONObject(i) != null && id.equals(t.optJSONObject(i).optString("i"))) return t.optJSONObject(i);
        return null;
    }

    static int total(JSONObject s) {
        JSONArray t = s.optJSONArray("tasks");
        return t != null ? t.length() : s.optInt("tasksTotal", 0);
    }

    /** Tasks done now: what the page knew, what was ticked here, and what Samsung Health has met since. */
    static int done(JSONObject s) {
        JSONArray t = s.optJSONArray("tasks");
        boolean today = Today.today().equals(s.optString("date"));
        if (t == null) return today ? s.optInt("tasksDone", 0) : 0;
        int n = 0;
        for (int i = 0; i < t.length(); i++) {
            JSONObject o = t.optJSONObject(i);
            if (o != null && (today && o.optInt("d") == 1 || met(s, o.optString("i")))) n++;
        }
        return n;
    }

    /** Every task done, but not crossed off in the app yet. */
    static boolean ready(JSONObject s) {
        int n = total(s);
        return n > 0 && done(s) >= n && s.optInt("tasksDone", 0) < n;
    }

    /** The race, if it's still this week's: {you, them}, or {you, them, the third one}, with today's points counted up to now. */
    static int[] race(JSONObject s) {
        JSONObject r = s.optJSONObject("race");
        if (r == null) return null;
        String monday = java.time.LocalDate.now(java.time.ZoneId.of("America/New_York")).with(java.time.temporal.TemporalAdjusters.previousOrSame(java.time.DayOfWeek.MONDAY)).toString();
        if (!monday.equals(r.optString("w"))) return null;
        int me = r.optInt("m") + points(s, done(s)) - points(s, Today.today().equals(s.optString("date")) ? s.optInt("tasksDone", 0) : 0);
        return r.optJSONObject("u") == null ? new int[] {me, r.optInt("t")} : new int[] {me, r.optInt("t"), r.optJSONObject("u").optInt("t")};
    }

    /** What the day's tasks are worth on the leaderboard with this many done: 10 for all of them. */
    static int points(JSONObject s, int done) {
        int n = total(s);
        return n < 3 ? 0 : 10 * done / n;
    }

    /** Ticks a task, or takes back a tick made here. The page's own ticks are left alone. */
    static synchronized void tap(Context c, String id) {
        try {
            JSONObject s = Today.read(c);
            Today.roll(s);
            JSONObject o = find(s, id);
            if (o == null || o.optInt("a") == 1) return;
            boolean back = o.optInt("p") == 1;
            if (!back && o.optInt("d") == 1) return;
            o.put("d", back ? 0 : 1);
            if (back) o.remove("p"); else o.put("p", 1);
            s.put("otherLeft", Math.max(0, s.optInt("otherLeft", 0) + (back ? 1 : -1)));
            Today.write(c, s);
            SharedPreferences p = c.getSharedPreferences("app", Context.MODE_PRIVATE);
            JSONArray was = new JSONArray(p.getString("ticks", "[]")), now = new JSONArray();
            for (int i = 0; i < was.length(); i++) if (!(id.equals(was.getJSONObject(i).optString("i")) && Today.today().equals(was.getJSONObject(i).optString("d")))) now.put(was.getJSONObject(i));
            if (!back) now.put(new JSONObject().put("d", Today.today()).put("i", id));
            p.edit().putString("ticks", now.toString()).commit();
        } catch (Exception ignored) { }
    }

    static String ticks(Context c) { return c.getSharedPreferences("app", Context.MODE_PRIVATE).getString("ticks", "[]"); }

    /** The page has these now: only what came since stays. */
    static synchronized void taken(Context c, String json) {
        try {
            JSONArray was = new JSONArray(ticks(c)), got = new JSONArray(json), now = new JSONArray();
            String all = got.toString();
            for (int i = 0; i < was.length(); i++) if (!all.contains(was.getJSONObject(i).toString())) now.put(was.getJSONObject(i));
            c.getSharedPreferences("app", Context.MODE_PRIVATE).edit().putString("ticks", now.toString()).commit();
        } catch (Exception ignored) { }
    }
}
