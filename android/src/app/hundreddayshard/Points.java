package app.hundreddayshard;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * The Leaderboard's points while the app is closed (v1.32), and what in them is worth a notification: somebody passed you, somebody
 * finished a workout, the week ends tonight. The sums are the page's own (weekBits(), bigBits(), byRules(), bigPts() in app.html):
 * change them there and they change here too. All of it is plain Java, words included: bench/tests/passed.mjs runs it against the
 * page's on made-up weeks.
 */
final class Points {
    private Points() { }

    static final int OLD = 0, FOOD = 1, BIG = 2; // which points a week counts by: the first ones, those of v1.20, those of v1.31

    // ---------- the sums ----------

    private static int num(JSONArray x, int i, int max) {
        double v = x == null ? 0 : x.optDouble(i, 0);
        return Double.isNaN(v) ? 0 : (int) Math.floor(Math.max(0, Math.min(max, v)));
    }

    /** A week from a box, seven days whatever is in it, with nothing over what a day can have (the page's cleanBox()). */
    static int[][] days(JSONArray l) {
        int[][] out = new int[7][];
        int[] most = {40, 40, 1, 9, 5, 2, 15, 15};
        for (int i = 0; i < 7; i++) {
            JSONArray x = l == null ? null : l.optJSONArray(i);
            int n = x == null ? 4 : x.length() > 6 ? 8 : x.length() > 4 ? 6 : 4;
            out[i] = new int[n];
            for (int k = 0; k < n; k++) out[i][k] = num(x, k, most[k]);
            out[i][0] = Math.min(out[i][0], out[i][1]);
        }
        return out;
    }

    /** Which points this week counts by: those of v1.31 only as long as everybody's app knows them. mine = the box this phone sends. */
    static int rule(String week, JSONObject mine, List<JSONObject> them) {
        String big = mine.optString("big"), from = mine.optString("from");
        boolean all = !big.isEmpty() && week.compareTo(big) >= 0;
        for (JSONObject t : them) all &= t.optInt("pt") >= 4;
        return all ? BIG : !from.isEmpty() && week.compareTo(from) >= 0 ? FOOD : OLD;
    }

    private static int rule(String week, List<JSONObject> l) {
        List<JSONObject> them = new ArrayList<>();
        for (JSONObject d : l) them.add(d.optJSONObject("them"));
        return rule(week, l.get(0).optJSONObject("box"), them);
    }

    /** Each day as {tasks, workout, new bests, food}. The caps are used up in order; of the workouts the best four count, so a fifth
     *  brings only what it has more than the weakest of them. */
    static int[][] bits(int[][] days, int rule) {
        int[][] out = new int[7][4];
        boolean big = false;
        for (int[] d : days) big |= rule == BIG && d.length > 6;
        int w = 4, b = big ? 4 : 2, n = 0;
        int[] top = new int[4];
        for (int i = 0; i < 7; i++) {
            int[] d = days[i];
            int best = Math.min(d[3], b), food = rule == OLD || d.length < 5 ? 0 : d[4];
            b -= best;
            out[i][0] = d[1] >= 3 ? 10 * d[0] / d[1] : 0;
            out[i][2] = (big ? 10 : 5) * best;
            out[i][3] = big ? food >= 5 ? 10 : food > 0 ? 4 : 0 : food;
            if (!big) {
                int k = Math.min(d[2], w);
                w -= k;
                out[i][1] = k * (rule == OLD || d.length < 6 ? 5 : 3 + d[5]);
            } else if (d[2] > 0) {
                int v = worth(d), low = 0;
                if (n < 4) { top[n++] = v; out[i][1] = v; continue; }
                for (int j = 1; j < 4; j++) if (top[j] < top[low]) low = j;
                if (v > top[low]) { out[i][1] = v - top[low]; top[low] = v; }
            }
        }
        return out;
    }

    /** Effort and growth. */
    private static int worth(int[] d) { return d.length > 7 ? d[6] + d[7] : 0; }

    static int sum(int[][] bits, int upTo) {
        int n = 0;
        for (int i = 0; i < upTo && i < 7; i++) for (int v : bits[i]) n += v;
        return n;
    }

    // ---------- what's kept of the others ----------

    /** What's needed of a box that has come: {n, at, week, days, pt, wk}. null when it isn't one, or it's this phone's own (s) handed back. */
    static JSONObject them(JSONObject box, int s) {
        try {
            if (box == null || box.optInt("v") != 1 || box.optInt("s", s) != 1 - s || box.optJSONArray("days") == null) return null;
            LocalDate.parse(box.getString("week"));
            JSONObject o = new JSONObject().put("n", box.optLong("n")).put("at", box.optLong("at")).put("week", box.getString("week")).put("days", box.getJSONArray("days")).put("pt", box.optInt("pt"));
            if (box.optJSONArray("wk") != null) o.put("wk", box.getJSONArray("wk"));
            return o;
        } catch (Exception e) {
            return null;
        }
    }

    private static final String[][] CARDIO = {{"walk", "a walk"}, {"hik", "a hike"}, {"run", "a run"}, {"row", "a row"}, {"cycl|bik", "a ride"}, {"swim", "a swim"}};

    /** What they finished that day, in the words after "finished": "Pull day", "a run", "yoga". Theirs, so it's cut to a line. */
    private static String did(JSONObject them, int day) {
        JSONArray l = them.optJSONArray("wk");
        String t = l == null || l.isNull(day) ? "" : l.optString(day).replaceAll("[\\p{Cntrl}\\s]+", " ").trim();
        if (t.isEmpty() || t.matches("(?i)workout( day)?")) return "a workout";
        if (!t.endsWith(" day")) { // not a day of their split: what the watch calls it
            for (String[] x : CARDIO) if (t.matches("(?i)(.*[^a-z])?(" + x[0] + ").*")) return x[1];
            if (t.length() > 1 && Character.isLowerCase(t.charAt(1))) t = t.substring(0, 1).toLowerCase(Locale.US) + t.substring(1); // HIIT stays
        }
        return t.length() > 30 ? t.substring(0, 29).trim() + "\u2026" : t;
    }

    /** One line of the table: whose, how many points, and how they came, day by day. */
    static final class Row {
        String name = "";
        boolean me;
        int now, before; // before = without today's
        int[] days;      // the total at the end of each day so far, as far as is known of them
        int[][] all, bits;
    }

    private static Row row(String name, boolean me, String week, JSONObject box, int rule, int day) {
        Row r = new Row();
        r.name = name; r.me = me;
        r.all = days(week.equals(box.optString("week")) ? box.optJSONArray("days") : null);
        r.bits = bits(r.all, rule);
        r.now = sum(r.bits, 7);
        r.before = sum(r.bits, day);
        int known = me ? day : -1;
        if (!me && week.equals(box.optString("week"))) {
            LocalDate at = Instant.ofEpochMilli(box.optLong("at")).atZone(ZoneId.systemDefault()).toLocalDate();
            known = (int) Math.max(0, Math.min(day, ChronoUnit.DAYS.between(LocalDate.parse(week), at)));
            for (int i = 0; i <= day; i++) if (sum(r.bits, i + 1) > sum(r.bits, i)) known = Math.max(known, i);
        }
        r.days = new int[known + 1];
        for (int i = 0; i <= known; i++) r.days[i] = sum(r.bits, i + 1);
        return r;
    }

    /** Everybody this week: you first, then the others in the page's order. l = what the page left: [{name, box: yours, them}, ...]. */
    static List<Row> table(List<JSONObject> l, String week, int day) {
        int rule = rule(week, l);
        List<Row> out = new ArrayList<>();
        out.add(row("You", true, week, l.get(0).optJSONObject("box"), rule, day));
        for (JSONObject d : l) out.add(row(d.optString("name", "They"), false, week, d.optJSONObject("them"), rule, day));
        return out;
    }

    static List<Row> sorted(List<Row> l) {
        List<Row> out = new ArrayList<>(l);
        out.sort((a, b) -> b.now - a.now); // level: you first
        return out;
    }

    /** "Dad 143, you 136, Alex 92", the most points first. */
    static String score(List<Row> l) {
        StringBuilder b = new StringBuilder();
        for (Row r : sorted(l)) b.append(b.length() == 0 ? "" : ", ").append(r.me && b.length() > 0 ? "you" : r.name).append('\u00a0').append(r.now);
        return b.toString();
    }

    // ---------- what to say ----------

    /** One notification. */
    static final class Say {
        String kind, id;           // passed, workout or last; whose it is
        String title, text, more;  // more: under the title once it's opened
        List<Row> rows;            // the table, the most points first
        int[] workout;             // points, effort, growth
        String cheer;              // what a cheer for it is called in the box, when the page can take one from here
    }

    /** What happened between two looks. was, now: what's kept, as it was and as it is; both have everybody. today: the date here; week: the
     *  one that's running; last: it's its last evening and that hasn't been seen in the app; told: what has been said, and what's added to it.
     *  Passing: they were behind or level and are ahead now, by today's points of theirs, and you have some. A workout: today's. Each
     *  once a day for each person; both at once are one. */
    static List<Say> say(List<JSONObject> was, List<JSONObject> now, String today, String week, boolean last, JSONObject told) throws JSONException {
        List<Say> out = new ArrayList<>();
        int day = (int) ChronoUnit.DAYS.between(LocalDate.parse(week), LocalDate.parse(today));
        if (day < 0 || day > 6) return out; // here it's another week already, or still
        List<Row> old = table(was, week, day), l = table(now, week, day);
        Row me = l.get(0);
        boolean same = rule(week, was) == rule(week, now); // counted another way since: that's nobody passing anybody
        List<Integer> passed = new ArrayList<>(), did = new ArrayList<>();
        for (int i = 1; i < l.size(); i++) {
            Row a = old.get(i), b = l.get(i);
            String id = now.get(i - 1).optString("id");
            if (same && me.now > 0 && a.now <= old.get(0).now && b.now > me.now && b.before <= me.now && !today.equals(told.optString("passed:" + id))) passed.add(i);
            if (b.all[day][2] > 0 && a.all[day][2] == 0 && !today.equals(told.optString("workout:" + id))) did.add(i);
        }
        last &= sorted(l).get(0).now > 0 && week.equals(now.get(0).getJSONObject("box").optString("week")) /* yours aren't known when the app wasn't opened all week */ && !week.equals(told.optString("last"));
        if (!passed.isEmpty()) {
            Say s = new Say();
            List<String> names = new ArrayList<>(), more = new ArrayList<>();
            List<Row> only = new ArrayList<>();
            only.add(me);
            StringBuilder ids = new StringBuilder();
            for (int i : passed) { only.add(l.get(i)); ids.append(now.get(i - 1).optString("id")); told.put("passed:" + now.get(i - 1).optString("id"), today); }
            for (Row r : sorted(only)) if (!r.me) names.add(r.name);
            String after = "";
            for (int i : passed) if (did.remove((Integer) i)) {
                String what = did(now.get(i - 1).optJSONObject("them"), day);
                more.add((passed.size() > 1 ? l.get(i).name + " finished " : "Finished ") + what + points(l.get(i), day, true));
                after = passed.size() > 1 ? "" : " after " + what;
                told.put("workout:" + now.get(i - 1).optString("id"), today);
            }
            if (last) { more.add("Week ends tonight"); told.put("last", week); }
            s.kind = "passed"; s.id = ids.toString();
            s.title = Today.andJoin(names) + " passed you";
            s.text = score(only) + (last ? ". Week ends tonight" : after);
            s.more = String.join(". ", more);
            s.rows = sorted(l);
            out.add(s);
            last = false;
        }
        for (int i : did) {
            Say s = new Say();
            Row r = l.get(i);
            s.kind = "workout"; s.id = now.get(i - 1).optString("id");
            s.title = r.name + " finished " + did(now.get(i - 1).optJSONObject("them"), day);
            s.text = points(r, day, false);
            if (s.text.isEmpty()) { List<Row> two = new ArrayList<>(); two.add(me); two.add(r); s.text = score(two); }
            s.more = "";
            int[] d = r.all[day];
            if (d.length > 7 && r.bits[day][1] > 0 && r.bits[day][1] == d[6] + d[7]) s.workout = new int[] {r.bits[day][1], d[6], d[7]};
            if (now.get(i - 1).optInt("cheer") == 1) s.cheer = week + "|work|" + today;
            told.put("workout:" + s.id, today);
            out.add(s);
        }
        if (last) {
            Say s = new Say();
            s.kind = "last"; s.id = "";
            s.title = "Week ends tonight"; s.text = score(l); s.more = "";
            s.rows = sorted(l);
            told.put("last", week);
            out.add(s);
        }
        return out;
    }

    /** One to look at: somebody passing you. l = everybody (table()), or null when nothing's known of them. */
    static Say look(List<Row> l, String name, int day) {
        if (l == null) {
            l = new ArrayList<>();
            for (int k = 0; k < 2; k++) { Row r = new Row(); r.me = k == 0; r.name = r.me ? "You" : name; r.days = new int[day + 1]; for (int i = 0; i <= day; i++) r.days[i] = r.me ? 27 * (i + 1) : 25 * (i + 1); l.add(r); }
            for (Row r : l) r.now = r.days[day];
        }
        Row me = l.get(0), top = l.get(1);
        for (Row r : l) if (!r.me && r.now > top.now) top = r;
        if (top.now <= me.now) {
            int up = me.now + 7 - top.now;
            top.now += up;
            if (top.days.length <= day) { int[] d = new int[day + 1]; for (int i = 0; i <= day; i++) d[i] = i < top.days.length ? top.days[i] : top.now - up; top.days = d; }
            top.days[day] = top.now;
        }
        Say s = new Say();
        List<Row> two = new ArrayList<>();
        two.add(me); two.add(top);
        s.kind = "passed"; s.title = top.name + " passed you"; s.text = score(two); s.more = ""; s.rows = sorted(l);
        return s;
    }

    /** What a workout brought: "24 points". One that isn't among the best four brings less than it's worth, or nothing. */
    private static String points(Row r, int day, boolean also) {
        int n = r.bits[day][1], nth = 0;
        for (int i = 0; i <= day; i++) nth += r.all[i][2];
        String t = n == 0 ? "" : n + (n == 1 ? "\u00a0point" : "\u00a0points");
        if (nth > 4 && r.all[day].length > 6 && n < worth(r.all[day])) t += (t.isEmpty() ? "" : ", ") + nth + "th workout this week";
        return t.isEmpty() ? "" : (also ? ", " : "") + t.substring(0, 1).toUpperCase(Locale.US) + t.substring(1);
    }

    /** Only what still counts: today's, and this week's. */
    static JSONObject tidy(JSONObject told, String today, String week) throws JSONException {
        JSONObject out = new JSONObject();
        for (java.util.Iterator<String> i = told.keys(); i.hasNext(); ) {
            String k = i.next(), v = told.optString(k);
            if (v.equals(k.equals("last") ? week : today)) out.put(k, v);
        }
        return out;
    }
}
