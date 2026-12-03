package app.hundreddayshard;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;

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
    private static final String PREFS = "app", KEY = "today", SENT = "goalsSent", CHANNEL = "goals";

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
                if (nm != null) nm.cancel(NOTE_ID);
            }
            Widget.refresh(c);
        } catch (Exception ignored) { }
    }

    /** From the background sync: merge today's Samsung Health numbers, refresh the widget, say what's new. */
    static void fromHealth(Context c, String json) {
        try {
            JSONObject res = new JSONObject(json);
            if (!res.optBoolean("ok")) return;
            JSONObject d = res.getJSONObject("days").optJSONObject(today());
            if (d == null) return;
            JSONObject s = read(c);
            if (!today().equals(s.optString("date"))) { // first numbers of a new day: what the page said about yesterday's tasks no longer holds
                s.put("date", today());
                for (String k : new String[] {"kcal", "protein", "steps", "sleepMin", "sleepEnd", "tasksDone", "auto", "ticked", "otherLeft"}) s.remove(k);
                s.put("kcalSrc", "");
            }
            if (!"manual".equals(s.optString("kcalSrc"))) {
                if (d.has("kcal")) s.put("kcal", d.getDouble("kcal"));
                if (d.has("protein")) s.put("protein", d.getDouble("protein"));
            }
            if (d.has("steps")) s.put("steps", d.getDouble("steps"));
            if (d.has("sleepMin")) s.put("sleepMin", d.getDouble("sleepMin"));
            if (d.has("sleepEnd")) s.put("sleepEnd", d.getLong("sleepEnd"));
            write(c, s);
            Widget.refresh(c);
            if (!s.optBoolean("notify") || MainActivity.visible) return;
            java.util.List<String> fresh = new java.util.ArrayList<>();
            for (String g : met(s)) if (!wasSent(c, g)) fresh.add(g);
            boolean overNow = over(s) && !wasSent(c, "over"), dayNow = dayDone(s) && !wasSent(c, "day");
            if (fresh.isEmpty() && !overNow && !dayNow) return;
            if (quiet(s)) return; // not before they're up: nothing is marked, so the next check after waking says it
            for (String g : fresh) markSent(c, g);
            if (overNow) markSent(c, "over");
            if (dayNow) markSent(c, "day");
            post(c, s, fresh, overNow, dayNow);
        } catch (Exception ignored) { }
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
        int total = s.optInt("tasksTotal", 0);
        if (total <= 0 || !s.has("auto") || s.optInt("otherLeft", 1) > 0 || s.optInt("tasksDone", 0) >= total) return false;
        org.json.JSONArray auto = s.optJSONArray("auto");
        if (auto == null || auto.length() == 0) return false;
        for (int i = 0; i < auto.length(); i++) if (!autoMet(s, auto.optString(i))) return false;
        return true;
    }

    private static boolean autoMet(JSONObject s, String id) {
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

    private static void markSent(Context c, String goal) {
        SharedPreferences p = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        String sent = p.getString(SENT, "");
        if (!sent.startsWith("|" + today())) sent = ""; // only today's are kept
        if (!sent.contains("|" + today() + ":" + goal + "|")) sent += "|" + today() + ":" + goal + "|";
        p.edit().putString(SENT, sent).apply();
    }

    static final int NOTE_ID = 7; // one at a time: a new one replaces the last

    /** One notification for everything new since the last check: the day done, or the goals reached (with what's still
     *  to go), or the calorie range. Plain words, the goal's own number in the title, a picture of today when opened. */
    private static void post(Context c, JSONObject s, java.util.List<String> goals, boolean over, boolean day) {
        if (c.checkSelfPermission("android.permission.POST_NOTIFICATIONS") != PackageManager.PERMISSION_GRANTED) return;
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        NotificationChannel ch = new NotificationChannel(CHANNEL, "Goals and your day", NotificationManager.IMPORTANCE_DEFAULT);
        ch.setDescription("When you reach a goal, reach your calorie range or finish every task while the app is closed");
        nm.createNotificationChannel(ch); // also renames the channel made by older versions
        String[] words = words(s, goals, over, day);
        android.graphics.Bitmap pic = day ? NotifyArt.daySheet(c, s) : NotifyArt.todayPanel(c, s, goals, over);
        Notification.BigPictureStyle style = new Notification.BigPictureStyle().bigPicture(pic).bigLargeIcon((android.graphics.Bitmap) null);
        if (android.os.Build.VERSION.SDK_INT >= 31) style.setContentDescription(words[2]);
        PendingIntent open = PendingIntent.getActivity(c, 3, new Intent(Intent.ACTION_VIEW, android.net.Uri.parse("hundreddayshard://today"), c, MainActivity.class)
                .setFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification n = new Notification.Builder(c, CHANNEL).setSmallIcon(R.drawable.ic_stat).setColor(0xFFD4202C)
                .setLargeIcon(NotifyArt.sheetIcon(c, s)).setStyle(style)
                .setContentTitle(words[0]).setContentText(words[1]).setContentIntent(open).setAutoCancel(true).build();
        nm.notify(NOTE_ID, n);
    }

    static String fmt(double v) { return String.format(java.util.Locale.US, "%,d", Math.round(v)); }
    static String hm(double min) { long m = Math.round(min); return (m / 60) + " h " + (m % 60) + " m"; }
    static String hours(double h) { return h == Math.floor(h) ? String.valueOf((long) h) : String.valueOf(h); }

    /** Title, text and a description of the picture. Package-private so it can be tested off the phone. */
    static String[] words(JSONObject s, java.util.List<String> goals, boolean over, boolean day) {
        if (day) {
            int n = dayNumber(s);
            return new String[] {"Day " + n + " is done", "Every task is ticked. Tap to check it off.",
                    "Day " + n + " of " + s.optInt("total", 100) + ", every task ticked."};
        }
        double kcal = num(s, "kcal"), goal = s.optDouble("calorieGoal", 0);
        String room = goal + 100 - kcal >= 1 ? "Room for " + fmt(goal + 100 - kcal) + " kcal more before the top." : "You're at the top of it.";
        String overBy = fmt(kcal - goal - 100) + " kcal over the top of your " + fmt(goal - 100) + "\u2013" + fmt(goal + 100) + " range.";
        String left = leftLine(s), title, text;
        java.util.List<String> order = new java.util.ArrayList<>();
        for (String g : new String[] {"sleep", "steps", "protein", "calories"}) if (goals.contains(g)) order.add(g);
        if (order.size() == 1) {
            String g = order.get(0);
            switch (g) {
                case "steps": title = fmt(s.optDouble("stepsTarget")) + " steps"; text = "Step goal reached."; break;
                case "protein": title = fmt(s.optDouble("proteinGoal")) + " g of protein"; text = "Protein goal reached."; break;
                case "calories":
                    if (build(s)) { title = fmt(kcal) + " kcal"; text = "Calorie goal reached."; }
                    else { title = fmt(kcal) + " kcal, in your range"; text = room; }
                    break;
                default: title = hm(num(s, "sleepMin")) + " of sleep"; text = "Past your " + hours(s.optDouble("sleepTarget")) + " h goal."; break;
            }
            if (over) text += " " + overBy;
        } else if (order.isEmpty()) { // only the calorie range: past its top
            title = fmt(kcal) + " kcal, past your range";
            text = overBy.substring(0, 1).toUpperCase() + overBy.substring(1);
        } else {
            java.util.List<String> names = new java.util.ArrayList<>(), facts = new java.util.ArrayList<>();
            for (String g : order) {
                names.add("calories".equals(g) ? "calorie" : "steps".equals(g) ? "step" : g);
                facts.add("steps".equals(g) ? fmt(s.optDouble("stepsTarget")) + " steps" : "protein".equals(g) ? fmt(s.optDouble("proteinGoal")) + " g of protein"
                        : "sleep".equals(g) ? hm(num(s, "sleepMin")) + " of sleep" : build(s) ? fmt(kcal) + " kcal" : fmt(kcal) + " kcal, in your range");
            }
            String t = andJoin(names) + " goals reached";
            title = t.substring(0, 1).toUpperCase() + t.substring(1);
            text = andJoin(facts) + ".";
            if (goals.contains("calories") && !build(s)) text += " " + room;
            if (over) text += " " + overBy;
        }
        if (!left.isEmpty() && !(order.size() == 1 && "sleep".equals(order.get(0)))) text += " " + left; // the morning's sleep: the whole day is still to go
        return new String[] {title, text, title + ". " + text};
    }

    /** "Still to go today: 40 g of protein, 2,100 steps and 2 tasks." The same list as the coach's last sentence:
     *  calories (losing fat: up to the bottom of the range), protein, steps, and the other tasks as a count. */
    static String leftLine(JSONObject s) {
        java.util.List<String> out = new java.util.ArrayList<>();
        org.json.JSONArray ticked = s.optJSONArray("ticked");
        String on = ticked == null ? "" : ticked.toString();
        double goal = s.optDouble("calorieGoal", 0), kcal = num(s, "kcal");
        if (s.optBoolean("food", true)) {
            double kl = build(s) ? goal - kcal : goal - 100 - kcal, pl = s.optDouble("proteinGoal", 0) - num(s, "protein");
            if (goal > 0 && kl >= 1) out.add(fmt(kl) + " kcal");
            if (pl >= 1 && !on.contains("\"protein\"")) out.add(fmt(pl) + " g of protein");
        }
        double sl = s.optDouble("stepsTarget", 0) - num(s, "steps");
        if (s.optDouble("stepsTarget", 0) > 0 && sl >= 1 && !on.contains("\"steps\"")) out.add(fmt(sl) + " steps");
        if (s.has("otherLeft")) {
            int tasks = s.optInt("otherLeft", 0);
            org.json.JSONArray auto = s.optJSONArray("auto");
            if (auto != null) for (int i = 0; i < auto.length(); i++) if ("sleep".equals(auto.optString(i)) && !sleepMet(s)) tasks++;
            if (tasks > 0) out.add(tasks + (tasks == 1 ? " task" : " tasks"));
        }
        return out.isEmpty() ? "" : "Still to go today: " + andJoin(out) + ".";
    }

    static String andJoin(java.util.List<String> l) {
        if (l.size() < 2) return l.isEmpty() ? "" : l.get(0);
        return String.join(", ", l.subList(0, l.size() - 1)) + " and " + l.get(l.size() - 1);
    }
}
