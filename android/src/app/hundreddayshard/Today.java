package app.hundreddayshard;

import android.app.NotificationManager;
import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONObject;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;

/**
 * Today's numbers for the widget and goal notifications, kept outside the page so they work while the app is closed.
 * The page writes a snapshot whenever it changes (day, targets, food, streak, next goal step); the hourly background
 * sync (SyncJob) adds Samsung Health's latest food, steps and sleep, then says so (one notification at a time) when one
 * of them reaches its goal, when food reaches or passes the top of the calorie range, or when that finishes the day.
 */
final class Today {
    private static final String PREFS = "app", KEY = "today", SENT = "goalsSent";

    private Today() { }

    static JSONObject read(Context c) {
        try {
            return new JSONObject(c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY, "{}"));
        } catch (Exception e) {
            return new JSONObject();
        }
    }

    static void write(Context c, JSONObject snap) {
        c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(KEY, snap.toString()).apply();
    }

    static String today() { return LocalDate.now().toString(); }

    /** Challenge day for today, counted from the snapshot's start date. */
    static int dayNumber(JSONObject s) {
        try {
            return (int) ChronoUnit.DAYS.between(LocalDate.parse(s.getString("startDate")), LocalDate.now()) + 1;
        } catch (Exception e) {
            return 0;
        }
    }

    /** The snapshot's food and activity numbers only count on the day they were written. */
    static double num(JSONObject s, String key) {
        return today().equals(s.optString("date")) ? s.optDouble(key, 0) : 0;
    }

    /** From the page: save it, refresh the widget, and treat goals already met as told (the user saw them in the app). */
    static void fromPage(Context c, String json) {
        try {
            JSONObject s = new JSONObject(json);
            write(c, s);
            for (String g : met(s)) markSent(c, g);
            if (over(s)) markSent(c, "over");
            if (s.optInt("tasksTotal", 0) > 0 && s.optInt("tasksDone", 0) >= s.optInt("tasksTotal", 0)) { // crossed off in the app
                markSent(c, "day");
                NotificationManager nm = c.getSystemService(NotificationManager.class);
                if (nm != null) nm.cancel(Note.DAY);
            }
            Note.eveningAgain(c, true); // the app is open: what's left is on screen
            if (s.optInt("eve", 0) > 0) SyncJob.schedule(c); // the hourly check that posts it
            Widget.refresh(c);
        } catch (Exception ignored) { }
    }

    /** The first numbers of a new day: what the page said about yesterday's tasks no longer holds. */
    static void roll(JSONObject s) throws org.json.JSONException {
        if (today().equals(s.optString("date"))) return;
        s.put("date", today());
        for (String k : new String[] {"kcal", "protein", "steps", "sleepMin", "sleepEnd", "tasksDone", "auto", "ticked", "otherLeft"}) s.remove(k);
        s.put("kcalSrc", "");
        if (s.optJSONObject("pu") != null) s.getJSONObject("pu").put("n", 0);
        JSONObject next = s.optJSONObject("wn"); // the workout the page said comes after yesterday's
        if (next != null && (!next.has("on") || today().equals(next.optString("on")))) s.put("wo", next); else s.remove("wo");
        org.json.JSONArray t = s.optJSONArray("tasks");
        for (int i = 0; t != null && i < t.length(); i++) if (t.optJSONObject(i) != null) { t.getJSONObject(i).put("d", 0); for (String k : new String[] {"p", "t", "f"}) t.getJSONObject(i).remove(k); }
    }

    /** From the background sync, which redraws the widget after: merge today's Samsung Health numbers, say what's new. */
    static void fromHealth(Context c, String json) {
        try {
            JSONObject res = new JSONObject(json);
            if (!res.optBoolean("ok")) return;
            JSONObject d = res.getJSONObject("days").optJSONObject(today());
            if (d == null) return;
            JSONObject s = read(c);
            roll(s);
            if (!"manual".equals(s.optString("kcalSrc"))) {
                if (d.has("kcal")) s.put("kcal", d.getDouble("kcal"));
                if (d.has("protein")) s.put("protein", d.getDouble("protein"));
            }
            if (d.has("steps")) s.put("steps", d.getDouble("steps"));
            if (d.has("sleepMin")) s.put("sleepMin", d.getDouble("sleepMin"));
            if (d.has("sleepEnd")) s.put("sleepEnd", d.getLong("sleepEnd"));
            write(c, s);
            if (!s.optBoolean("notify") || MainActivity.visible || !Note.may(c)) return; // not allowed: nothing is marked as said either
            java.util.List<String> fresh = new java.util.ArrayList<>();
            for (String g : met(s)) if (!wasSent(c, g)) fresh.add(g);
            boolean overNow = over(s) && !wasSent(c, "over"), dayNow = dayDone(s) && !wasSent(c, "day");
            if (fresh.isEmpty() && !overNow && !dayNow) return;
            if (quiet(s)) return; // not before they're up: nothing is marked, so the next check after waking says it
            for (String g : fresh) markSent(c, g);
            if (overNow) markSent(c, "over");
            if (dayNow) markSent(c, "day");
            Note.day(c, s, fresh, overNow, dayNow, false);
            posted = System.currentTimeMillis();
        } catch (Exception ignored) { }
    }

    private static long posted = 0; // when this process last said something: the evening's reminder waits for the next check

    /** Once in the evening, 3 hours before the usual bedtime (the page works out when: "eve"): the tasks still to do. Not
     *  with the app on screen, not when nothing's left, and not to someone who hasn't opened the app for three days. */
    static void evening(Context c) {
        try {
            JSONObject s = read(c);
            if (MainActivity.visible || !Note.may(c) || wasSent(c, "evening") || !eveningNow(s, java.time.LocalTime.now().toSecondOfDay() / 60, System.currentTimeMillis())) return;
            if (System.currentTimeMillis() - posted < 10 * 60000L) return;
            roll(s);
            if (Left.tasks(s).isEmpty()) return;
            markSent(c, "evening");
            write(c, s);
            Note.evening(c, s, false);
        } catch (Exception ignored) { }
    }

    /** Is it time for it, going by the snapshot? For two and a half hours from then; after that the day is let go. */
    static boolean eveningNow(JSONObject s, int minute, long now) {
        int at = s.optInt("eve", 0), day = dayNumber(s);
        return at > 0 && minute >= at && minute < at + 150 && day >= 1 && day <= s.optInt("total", 100) && now - s.optLong("seen", 0) < 3 * 86400000L;
    }

    /** Which of today's goals are met: protein, calories (in the range, or the goal reached when building), steps, sleep. */
    static java.util.List<String> met(JSONObject s) {
        java.util.List<String> out = new java.util.ArrayList<>();
        double kcal = num(s, "kcal"), goal = s.optDouble("calorieGoal", 0);
        boolean food = s.optBoolean("food", true); // food tracking switched off in the app: no protein or calorie alerts
        if (food && num(s, "protein") > 0 && num(s, "protein") >= s.optDouble("proteinGoal", Double.MAX_VALUE)) out.add("protein");
        if (food && kcal > 0 && goal > 0 && (build(s) ? kcal >= goal : kcal >= goal - 100 && kcal <= goal + 100)) out.add("calories");
        if (num(s, "steps") > 0 && num(s, "steps") >= s.optDouble("stepsTarget", Double.MAX_VALUE)) out.add("steps");
        if (sleepMet(s)) out.add("sleep");
        return out;
    }

    private static boolean build(JSONObject s) { return "build".equals(s.optString("aim")); }
    private static boolean sleepMet(JSONObject s) { return num(s, "sleepMin") > 0 && num(s, "sleepMin") >= s.optDouble("sleepTarget", 99) * 60; }

    /** Losing fat and past the top of the calorie range. */
    static boolean over(JSONObject s) {
        double goal = s.optDouble("calorieGoal", 0);
        return s.optBoolean("food", true) && !build(s) && goal > 0 && num(s, "kcal") > goal + 100;
    }

    /** Every task done now: the page said which of the ones left can tick themselves (steps, sleep, protein) and how
     *  many others are left; when none of the others are and Samsung Health now meets the rest, the day is done. */
    static boolean dayDone(JSONObject s) {
        if (s.has("tasks")) return Left.ready(s);
        int total = s.optInt("tasksTotal", 0);
        if (total <= 0 || !s.has("auto") || s.optInt("otherLeft", 1) > 0 || s.optInt("tasksDone", 0) >= total) return false;
        org.json.JSONArray auto = s.optJSONArray("auto");
        if (auto == null || auto.length() == 0) return false;
        for (int i = 0; i < auto.length(); i++) if (!autoMet(s, auto.optString(i))) return false;
        return true;
    }

    static boolean autoMet(JSONObject s, String id) {
        switch (id) {
            case "steps": return num(s, "steps") > 0 && num(s, "steps") >= s.optDouble("stepsTarget", Double.MAX_VALUE);
            case "sleep": return sleepMet(s);
            case "protein": return s.optBoolean("food", true) && num(s, "protein") > 0 && num(s, "protein") >= s.optDouble("proteinGoal", Double.MAX_VALUE);
            default: return false;
        }
    }

    /** Before they're up: before 4 am always, and before their usual wake-up (7 am if the app doesn't know it yet)
     *  unless Samsung Health says they woke up today. */
    static boolean quiet(JSONObject s) {
        int now = java.time.LocalTime.now().toSecondOfDay() / 60;
        if (now < 240) return true;
        long end = s.optLong("sleepEnd", 0);
        if (end > 0 && end <= System.currentTimeMillis()) {
            java.time.LocalDateTime woke = java.time.LocalDateTime.ofInstant(java.time.Instant.ofEpochMilli(end), java.time.ZoneId.systemDefault());
            if (woke.toLocalDate().equals(LocalDate.now()) && woke.getHour() >= 4) return false;
        }
        return now < s.optInt("wake", 420);
    }

    /** Today's goals already announced, for the page (so it doesn't congratulate twice). */
    static String sentToday(Context c) {
        String sent = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(SENT, ""), out = "";
        for (String g : new String[] {"protein", "calories", "steps", "sleep"}) if (sent.contains("|" + today() + ":" + g + "|")) out += (out.isEmpty() ? "" : ",") + g;
        return out;
    }

    private static boolean wasSent(Context c, String goal) {
        return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(SENT, "").contains("|" + today() + ":" + goal + "|");
    }

    static void markSent(Context c, String goal) {
        SharedPreferences p = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        String sent = p.getString(SENT, "");
        if (!sent.startsWith("|" + today())) sent = ""; // only today's are kept
        if (!sent.contains("|" + today() + ":" + goal + "|")) sent += "|" + today() + ":" + goal + "|";
        p.edit().putString(SENT, sent).apply();
    }

    static String fmt(double v) { return String.format(java.util.Locale.US, "%,d", Math.round(v)); }
    static String hm(double min) { long m = Math.round(min); return (m / 60) + " h " + (m % 60) + " m"; }
    static String hours(double h) { return h == Math.floor(h) ? String.valueOf((long) h) : String.valueOf(h); }

    /** What a goal, the range or the finished day is in words: what happened, and one line under it. Plain, so it can be tested off the phone. */
    static String[] words(JSONObject s, java.util.List<String> goals, boolean over, boolean day) {
        if (day) return new String[] {"Every task done", "Day " + dayNumber(s) + ". Tap to cross it off"};
        double kcal = num(s, "kcal"), goal = s.optDouble("calorieGoal", 0), top = goal + 100;
        java.util.List<String> order = new java.util.ArrayList<>(), names = new java.util.ArrayList<>(), facts = new java.util.ArrayList<>();
        for (String g : new String[] {"steps", "protein", "calories", "sleep"}) if (goals.contains(g)) order.add(g);
        String past = fmt(kcal - top) + " kcal over your range", title, text;
        if (order.isEmpty()) return new String[] {"Over your calorie range", fmt(kcal) + " kcal, " + fmt(kcal - top) + " over"};
        if (order.size() == 1) switch (order.get(0)) {
            case "steps": title = fmt(s.optDouble("stepsTarget")) + " steps reached"; text = fmt(num(s, "steps")) + " so far"; break;
            case "protein": title = fmt(s.optDouble("proteinGoal")) + " g of protein reached"; text = fmt(num(s, "protein")) + " g so far"; break;
            case "sleep": title = hours(s.optDouble("sleepTarget")) + " h of sleep reached"; text = hm(num(s, "sleepMin")) + " last night"; break;
            default:
                title = build(s) ? fmt(goal) + " kcal reached" : "Calories in range";
                text = build(s) ? fmt(kcal) + " so far" : fmt(kcal) + " kcal, " + (top - kcal >= 1 ? "room for\u00a0" + fmt(top - kcal) + "\u00a0more" : "the most in your range");
        } else {
            for (String g : order) {
                names.add(g);
                facts.add("steps".equals(g) ? fmt(num(s, g)) + "\u00a0steps" : "protein".equals(g) ? fmt(num(s, g)) + "\u00a0g of protein" : "sleep".equals(g) ? hm(num(s, "sleepMin")) + " of sleep" : fmt(kcal) + "\u00a0kcal"); // a number and what it is stay on one line
            }
            title = andJoin(names) + (order.contains("calories") && !build(s) ? " on target" : " reached");
            title = title.substring(0, 1).toUpperCase(java.util.Locale.US) + title.substring(1);
            text = String.join(", ", facts);
        }
        return new String[] {title, over ? text + ". " + past : text};
    }

    /** The others' points as the hourly check has just heard them, for the widget and the goals' notification. l: you first, then
     *  the others in the page's order, as in the snapshot's "race". */
    static void race(Context c, String week, java.util.List<Points.Row> l) {
        try {
            JSONObject s = read(c), r = s.optJSONObject("race");
            if (r == null || MainActivity.visible || !week.equals(r.optString("w"))) return;
            String was = r.toString();
            r.put("t", l.get(1).now);
            if (l.size() > 2 && r.optJSONObject("u") != null) r.getJSONObject("u").put("t", l.get(2).now);
            r.put("m", l.get(0).now - Left.points(s, Left.done(s)) + Left.points(s, today().equals(s.optString("date")) ? s.optInt("tasksDone", 0) : 0)); // Left.race() adds what's been done since the page's last look
            if (r.toString().equals(was)) return;
            write(c, s);
            Widget.refresh(c);
        } catch (Exception ignored) { }
    }

    static String andJoin(java.util.List<String> l) {
        if (l.size() < 2) return l.isEmpty() ? "" : l.get(0);
        return String.join(", ", l.subList(0, l.size() - 1)) + " and " + l.get(l.size() - 1);
    }
}
