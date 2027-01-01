package app.hundreddayshard;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.math.BigInteger;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Base64;
import java.util.Iterator;
import java.util.List;

/**
 * The head to head while the app is closed (v1.20): a cheer from the other one becomes a notification, looked for about once an
 * hour (SyncJob), and so does being passed, a workout of theirs and the last evening of the week (v1.32, board(), Points). With a
 * workout on the lock screen (Live) every set logged there goes across at once, as if the app were open, and brings back how far
 * they are. The same hour takes this phone's own points across (v1.30, news()): the page leaves the box it last sent, and today's
 * part of it is brought up to date with what Samsung Health says since. Without it a line on the Leaderboard ended on the day
 * someone last opened the app.
 *
 * The page hands over what this needs as it's left (from()): which pair, and the key that locks what they share; two of them when
 * there are three people (v1.22), each asked and answered on its own. It's kept where
 * Android's own backups don't look, never leaves the phone, and it's gone once the two part. The lock is the page's own (TweetNaCl's secretbox: XSalsa20 and
 * Poly1305), so either side opens what the other has locked. Everything from "the lock" down is plain Java and runs on a
 * computer too: bench/tests/lock.mjs checks it against the page's.
 */
final class Duo {
    private Duo() { }

    private static final String TOLD = "cheerTold", TOLD_LIVE = "cheerToldLive", SENT = "boxSent", SENT_AT = "boxSentAt", BOARD = "boardTold", GIVEN = "cheersGiven";

    private static SharedPreferences prefs(Context c) { return c.getSharedPreferences("app", Context.MODE_PRIVATE); }

    private static File file(Context c) { return new File(c.getNoBackupFilesDir(), "duo.json"); }

    /** From the page: [{url, id, key, s, lock, name, seen: the last cheer it has shown, box: what it last sent, skew: how far off this
     *  phone's clock is, them: what it has of theirs, {n, at, week, days, pt, wk}}, ...], or "" when there's nobody (any more). Without
     *  "them" in every one of them (a page before v1.32) nothing is said about the points. cheer: 1 = it takes cheers given here (given()). */
    static synchronized void from(Context c, String json) {
        if (json == null || json.isEmpty()) {
            file(c).delete();
            SharedPreferences.Editor e = prefs(c).edit();
            for (String k : prefs(c).getAll().keySet()) if (k.startsWith(TOLD) || k.startsWith(SENT) || k.equals(BOARD) || k.equals(GIVEN)) e.remove(k); // TOLD_LIVE and SENT_AT begin the same
            e.apply();
            Note.boardGone(c);
        } else {
            boolean seen = caughtUp(c, json);
            if (!write(c, json)) return;
            if (seen) Note.boardGone(c);
            try { // the page has just sent these itself
                SharedPreferences.Editor e = prefs(c).edit();
                for (JSONObject d : each(json)) if (d.optJSONObject("box") != null) e.putString(SENT + ":" + d.optString("id"), Today.today() + d.getJSONObject("box").optJSONArray("days")).putLong(SENT_AT + ":" + d.optString("id"), System.currentTimeMillis());
                e.apply();
            } catch (Exception ignored) { }
        }
        SyncJob.schedule(c);
    }

    /** Has the page everything the notifications went by? Then they've done their job. */
    private static boolean caughtUp(Context c, String json) {
        try {
            List<JSONObject> was = kept(c);
            for (JSONObject d : each(json)) for (JSONObject x : was) if (x.optString("id").equals(d.optString("id")) && x.optJSONObject("them") != null
                    && (d.optJSONObject("them") == null || d.getJSONObject("them").optLong("n") < x.getJSONObject("them").optLong("n"))) return false;
            return true;
        } catch (Exception e) {
            return true;
        }
    }

    static boolean on(Context c) { return file(c).exists(); }

    /** Everyone it's with, in the page's order. What v1.21 left is one on its own. */
    private static synchronized List<JSONObject> kept(Context c) throws Exception { return each(new String(Files.readAllBytes(file(c).toPath()), StandardCharsets.UTF_8)); }

    static List<JSONObject> each(String json) throws Exception {
        List<JSONObject> l = new ArrayList<>();
        if (!json.trim().startsWith("[")) l.add(new JSONObject(json));
        else { JSONArray a = new JSONArray(json); for (int i = 0; i < a.length(); i++) l.add(a.getJSONObject(i)); }
        return l;
    }

    /** What this phone last said about that one's cheers. Before v1.22 there was one number for the one other person. */
    private static long told(Context c, String key, JSONObject d) { return prefs(c).getLong(key + ":" + d.optString("id"), prefs(c).getLong(key, 0)); }

    // ---------- about once an hour: this phone's points go across, and did they cheer? ----------

    static void check(Context c) {
        try {
            if (MainActivity.visible || !on(c)) return;
            boolean say = Note.may(c) && java.time.LocalTime.now().getHour() < 22 && !Today.quiet(Today.read(c)); // no cheer at night: the next one in the morning says it
            List<JSONObject> was = kept(c);
            JSONObject boxes = new JSONObject();
            for (JSONObject d : was) if (!MainActivity.visible) { // the page is up again: it sends its own
                JSONObject t = Points.them(check(c, d, say), d.optInt("s"));
                if (t != null) boxes.put(d.optString("id"), t);
            }
            if (say) board(c, was, boxes);
        } catch (Exception ignored) { }
    }

    /** Everybody's points after that: what's worth a notification is said (Points.say()), and what they were is kept for the next time.
     *  Only when the page has left how it stood when it was last open, for everybody, and hasn't been back meanwhile. */
    private static synchronized void board(Context c, List<JSONObject> was, JSONObject boxes) {
        try {
            List<JSONObject> now = kept(c); // with today's part brought up to date (keep())
            if (MainActivity.visible || now.isEmpty() || now.size() != was.size()) return;
            for (int i = 0; i < now.size(); i++) {
                JSONObject a = was.get(i), b = now.get(i), them = b.optJSONObject("them"), t = boxes.optJSONObject(b.optString("id"));
                if (them == null || b.optJSONObject("box") == null || !a.optString("id").equals(b.optString("id")) || a.optJSONObject("them") == null || a.getJSONObject("them").optLong("n") != them.optLong("n")) return;
                if (t != null && t.optLong("n") >= them.optLong("n")) b.put("them", t); // an older one handed over again is ignored
            }
            java.time.ZonedDateTime ny = java.time.Instant.ofEpochMilli(System.currentTimeMillis() + now.get(0).optLong("skew")).atZone(java.time.ZoneId.of("America/New_York"));
            String week = ny.toLocalDate().minusDays(ny.getDayOfWeek().getValue() - 1).toString();
            boolean last = boxes.length() == now.size() && ny.getDayOfWeek() == java.time.DayOfWeek.SUNDAY && ny.getHour() >= 18 // with everybody's points of just now
                    && Today.read(c).optLong("seen") < ny.toLocalDate().atTime(18, 0).atZone(ny.getZone()).toInstant().toEpochMilli(); // Now has the score and the clock, so opening the app this evening was enough
            JSONObject told = Points.tidy(new JSONObject(prefs(c).getString(BOARD, "{}")), Today.today(), week);
            List<Points.Say> say = Points.say(was, now, Today.today(), week, last, told);
            if (!write(c, new JSONArray(now).toString()) || !prefs(c).edit().putString(BOARD, told.toString()).commit()) return; // not written down: it would be said again
            if (Note.wants(c, "board")) for (Points.Say x : say) Note.board(c, x);
            Today.race(c, week, Points.table(now, week, Math.max(0, Math.min(6, ny.getDayOfWeek().getValue() - 1))));
        } catch (Exception ignored) { }
    }

    /** One to look at (Alerts.show()): somebody passes you, with everybody's points as they are, and theirs just over yours if they're behind. */
    static void show(Context c, String name) throws Exception {
        String week = java.time.LocalDate.now(java.time.ZoneId.of("America/New_York")).with(java.time.temporal.TemporalAdjusters.previousOrSame(java.time.DayOfWeek.MONDAY)).toString();
        int day = (int) Math.max(1, Math.min(6, java.time.temporal.ChronoUnit.DAYS.between(java.time.LocalDate.parse(week), java.time.LocalDate.now())));
        List<JSONObject> l = on(c) ? kept(c) : new ArrayList<>();
        boolean known = !l.isEmpty();
        for (JSONObject d : l) known &= d.optJSONObject("box") != null && d.optJSONObject("them") != null;
        Points.Say x = Points.look(known ? Points.table(l, week, day) : null, name.isEmpty() ? "Them" : name, day);
        x.id = "look";
        Note.board(c, x);
    }

    private static final long AGAIN = 3 * 3600000L; // with nothing new it's sent this often, so the others see it's up to date

    /** What to send one of them now: the box the page left, with today as it is by now. null when that's what they have, or when a
     *  new week has begun since: closing a week is the page's. */
    static JSONObject news(Context c, JSONObject d, long now) {
        try {
            JSONObject o = d.optJSONObject("box");
            if (o == null) return null; // from a page before v1.30
            o = new JSONObject(o.toString());
            long at = now + d.optLong("skew");
            java.time.ZonedDateTime ny = java.time.Instant.ofEpochMilli(at).atZone(java.time.ZoneId.of("America/New_York"));
            java.time.LocalDate week = java.time.LocalDate.parse(o.getString("week"));
            long i = java.time.temporal.ChronoUnit.DAYS.between(week, java.time.LocalDate.parse(Today.today())), nyDay = java.time.temporal.ChronoUnit.DAYS.between(week, ny.toLocalDate());
            if (i < 0 || i > 6 || nyDay > 6) return null;
            JSONArray days = o.getJSONArray("days"), e = days.getJSONArray((int) i);
            JSONObject s = Today.read(c);
            Today.roll(s);
            JSONArray tasks = s.optJSONArray("tasks");
            int all = tasks == null ? 0 : tasks.length(), done = Left.done(s), of = e.optInt(1), first = 0;
            for (int k = 0; k < i && first == 0; k++) first = days.getJSONArray(k).optInt(1); // never out of fewer tasks than the week began with, as in the page
            if (of == 0 && all >= 3) of = Math.max(all, first);
            String had = d.getJSONObject("box").getJSONArray("days").toString();
            if (of > 0) e.put(0, Math.max(e.optInt(0), Math.min(of, done))).put(1, of);
            if (s.optBoolean("food", true) && Today.num(s, "kcal") > 0) e.put(4, Today.met(s).contains("calories") ? 5 : 2);
            String sig = Today.today() + days, id = d.optString("id");
            if (!days.toString().equals(had)) keep(c, id, had, days); // tomorrow starts from here, or today would be gone from it
            if (sig.equals(prefs(c).getString(SENT + ":" + id, "")) && now - prefs(c).getLong(SENT_AT + ":" + id, 0) < AGAIN) return null;
            return o.put("n", Math.max(o.optLong("n") + 1, at / 1000)).put("at", at);
        } catch (Exception e) {
            return null;
        }
    }

    /** Today's part, written down in the box the page left. Not if the page has left another one meanwhile. */
    private static synchronized void keep(Context c, String id, String had, JSONArray days) throws Exception {
        List<JSONObject> l = kept(c);
        for (JSONObject x : l) {
            JSONObject b = x.optJSONObject("box");
            if (!x.optString("id").equals(id) || b == null || !b.getJSONArray("days").toString().equals(had)) continue;
            b.put("days", days);
            write(c, new JSONArray(l).toString());
            return;
        }
    }

    /** Whole or not at all. */
    private static boolean write(Context c, String json) {
        File t = new File(c.getNoBackupFilesDir(), "duo.json.new");
        try (FileOutputStream o = new FileOutputStream(t)) { o.write(json.getBytes(StandardCharsets.UTF_8)); } catch (Exception e) { return false; }
        return t.renameTo(file(c));
    }

    /** One of them: this phone's points go there, a cheer from them is said. What's in their box now, if it was asked for. */
    private static JSONObject check(Context c, JSONObject d, boolean say) {
        JSONObject box = null;
        try {
            long now = System.currentTimeMillis();
            JSONObject o = news(c, d, now);
            if (o == null && !say || MainActivity.visible) return null;
            JSONObject r = ask(d, "/two", o == null ? null : seal(d.optString("lock"), o, 2048));
            if (o != null && r != null && r.optBoolean("ok")) prefs(c).edit().putString(SENT + ":" + d.optString("id"), Today.today() + o.getJSONArray("days")).putLong(SENT_AT + ":" + d.optString("id"), now).apply();
            if (!say) return null;
            box = r == null ? null : open(d.optString("lock"), r.optString("box"));
            JSONObject l = box == null || box.optInt("s") == d.optInt("s") ? null : box.optJSONObject("cheers");
            if (l == null) return box;
            long told = Math.max(Math.max(told(c, TOLD, d), d.optLong("seen")), System.currentTimeMillis() - 3 * 86400000L), last = told; // from last week isn't news
            String what = "";
            int n = 0;
            for (Iterator<String> i = l.keys(); i.hasNext(); ) {
                String k = i.next();
                long at = l.optLong(k);
                if (at <= told) continue;
                n++;
                if (at > last) { last = at; what = what(k, d.optJSONObject("box")); }
            }
            if (n == 0) return box;
            prefs(c).edit().putLong(TOLD + ":" + d.optString("id"), last).apply();
            if (Note.wants(c, "cheers")) Note.cheer(c, d.optString("name", "They"), n == 1 ? what : n + " times", "race"); // else it counts as said: switched on again, only new ones come
        } catch (Exception ignored) { } // no connection: the next hour
        return box;
    }

    // ---------- a cheer, given from a notification ----------

    /** Into what that one gets, and kept until the page has it. Not twice. */
    static synchronized boolean cheer(Context c, String id, String key) {
        try {
            JSONArray l = new JSONArray(given(c));
            for (int i = 0; i < l.length(); i++) if (id.equals(l.getJSONObject(i).optString("id")) && key.equals(l.getJSONObject(i).optString("k"))) return false;
            List<JSONObject> all = kept(c);
            for (JSONObject d : all) {
                JSONObject o = d.optJSONObject("box");
                if (!id.equals(d.optString("id")) || o == null) continue;
                long at = System.currentTimeMillis() + d.optLong("skew");
                if (o.optJSONObject("cheers") == null) o.put("cheers", new JSONObject());
                if (o.getJSONObject("cheers").has(key)) return false;
                o.getJSONObject("cheers").put(key, at);
                l.put(new JSONObject().put("id", id).put("k", key).put("at", at));
                return prefs(c).edit().putString(GIVEN, l.toString()).remove(SENT + ":" + id).commit() && write(c, new JSONArray(all).toString()); // what was sent last isn't all there is any more
            }
        } catch (Exception ignored) { }
        return false;
    }

    /** What that one should have by now, sent. Not on the main thread. */
    static void send(Context c, String id) {
        try {
            for (JSONObject d : kept(c)) if (id.equals(d.optString("id")) && !MainActivity.visible) check(c, d, false);
        } catch (Exception ignored) { }
    }

    /** Cheers given here that the page doesn't have yet: [{id: whose, k: what for, at}]. */
    static String given(Context c) { return prefs(c).getString(GIVEN, "[]"); }

    /** The page has these now: only what came since stays. */
    static synchronized void givenTaken(Context c, String json) {
        try {
            JSONArray was = new JSONArray(given(c)), now = new JSONArray();
            for (int i = 0; i < was.length(); i++) if (!json.contains(was.getJSONObject(i).toString())) now.put(was.getJSONObject(i));
            prefs(c).edit().putString(GIVEN, now.toString()).commit();
        } catch (Exception ignored) { }
    }

    /** What a cheer was for, from its id: week|kind|which. */
    static String what(String id) {
        String[] p = id.split("\\|", 3);
        String k = p.length > 1 ? p[1] : "", n = p.length > 2 ? p[2] : "";
        return "best".equals(k) && !n.isEmpty() ? n : "row".equals(k) ? n + " m" : "week".equals(k) ? "Your week" : "weight".equals(k) ? "Your weight" : "run".equals(k) ? "Your days in a row" : "goal".equals(k) ? "Your goal" : "work".equals(k) ? "Your workout" : "";
    }

    /** With its number, when it's one of this week's in the box: "Bench press, 145 lb \u00d7 8". */
    static String what(String id, JSONObject box) {
        String[] p = id.split("\\|", 3);
        String t = what(id);
        JSONArray l = box == null || p.length < 2 || !p[0].equals(box.optString("week")) ? null : box.optJSONArray("wins");
        for (int i = 0; l != null && i < l.length(); i++) {
            JSONObject w = l.optJSONObject(i);
            if (w == null || !p[1].equals(w.optString("k")) || !(p.length < 3 ? "" : p[2]).equals(w.optString("n"))) continue;
            double v = w.optDouble("v", 0);
            String u = w.optString("u"), n = v == Math.rint(v) ? String.valueOf((long) v) : String.valueOf(v), time = (long) v / 60 + (v % 60 < 10 ? ":0" : ":") + (long) (v % 60);
            if (v <= 0) return t;
            if ("run".equals(p[1])) return n + " days in a row";
            if ("row".equals(p[1])) return t + " in " + time;
            if (!"best".equals(p[1])) return t;
            return t + ", " + (u.equals("reps") ? n + " reps" : u.equals("s") ? v < 60 ? n + " s" : time : u.startsWith("assist ") ? n + " " + u.substring(7) + " assist \u00d7 " + w.optInt("r") : n + " " + u + " \u00d7 " + w.optInt("r"));
        }
        return t;
    }

    // ---------- a workout on the lock screen ----------

    /** A set was logged there: into what the others get. s = Live's own state; its "duo" is {mine, to: {id: {s, seen, ch}}} from the page. */
    static void set(JSONObject s, JSONObject x, long now) {
        try {
            JSONObject d = s.optJSONObject("duo"), m = d == null ? null : d.optJSONObject("mine");
            if (m == null) return;
            m.put("lt", now).put("nx", JSONObject.NULL);
            JSONArray sets = s.optJSONArray("sets"), l = m.optJSONArray("x");
            JSONObject nx = sets == null ? null : sets.optJSONObject(s.optInt("i"));
            if (nx != null && nx.optString("e").equals(x.optString("e"))) m.put("nx", new JSONArray().put(nx.optString("n")).put(nx.optDouble("w", 0)).put(nx.optInt("r")).put(nx.optString("u")));
            if ("warm".equals(x.optString("kind"))) return;
            if (l == null) m.put("x", l = new JSONArray());
            JSONArray e = null;
            for (int i = 0; i < l.length(); i++) if (l.getJSONArray(i).optString(0).equals(x.optString("n"))) e = l.getJSONArray(i);
            if (e == null) l.put(e = new JSONArray().put(x.optString("n")).put(x.optString("u")).put(new JSONArray()));
            e.getJSONArray(2).put(new JSONArray().put(x.optDouble("w", 0)).put(x.optInt("r")).put(0));
            if (m.isNull("b")) m.put("b", new JSONArray().put(l.length() - 1).put(0));
        } catch (Exception ignored) { }
    }

    /** Sends it to each of the others, all at once because there are only seconds, and says what came back: "Dad, 7 sets" for beside
     *  the workout, "Dad 7 sets, Kim done" with two of them, or null. A cheer in it is a notification of its own. */
    static String live(Context c, JSONObject s, boolean send) {
        try {
            JSONObject mate = s.optJSONObject("duo"), m = mate == null ? null : mate.optJSONObject("mine");
            if (m == null || !on(c)) return null;
            List<JSONObject> l = kept(c);
            String[] said = new String[l.size()];
            List<Thread> t = new ArrayList<>();
            for (int i = 0; i < l.size(); i++) {
                JSONObject d = l.get(i), o = mine(mate, d.optString("id"));
                int at = i;
                if (o == null) continue; // this one has no part in it: an older app
                Thread x = new Thread(() -> said[at] = live(c, d, o, mate, send, l.size() > 1));
                x.start(); t.add(x);
            }
            long till = System.currentTimeMillis() + 9000;
            for (Thread x : t) x.join(Math.max(1, till - System.currentTimeMillis()));
            StringBuilder b = new StringBuilder();
            for (String x : said) if (x != null) b.append(b.length() > 0 ? ", " : "").append(x);
            return b.length() == 0 ? null : b.toString();
        } catch (Exception e) {
            return null;
        }
    }

    /** What one of them gets: the workout, with this phone's side in that pair and the cheers for that one. From a page before v1.22 it's all in one. */
    static JSONObject mine(JSONObject mate, String id) throws Exception {
        JSONObject o = new JSONObject(mate.getJSONObject("mine").toString()), all = mate.optJSONObject("to"), x = all == null ? null : all.optJSONObject(id);
        if (all == null) return o;
        if (x == null) return null;
        o.put("s", x.optInt("s"));
        if (x.has("ch")) o.put("ch", x.get("ch"));
        return o;
    }

    private static String live(Context c, JSONObject d, JSONObject m, JSONObject mate, boolean send, boolean many) {
        try {
            JSONObject r = ask(d, "/live", send ? seal(d.optString("lock"), new JSONObject(m.toString()).put("c", System.currentTimeMillis()), 1024) : null), l = r == null ? null : r.optJSONObject("live");
            JSONObject t = l == null ? null : open(d.optString("lock"), l.optString("box"));
            if (t == null || t.optInt("s") == d.optInt("s")) return null;
            JSONObject ch = t.optJSONObject("ch");
            JSONArray at = ch != null && ch.optLong("to") == m.optLong("id") ? ch.optJSONArray("at") : null;
            JSONObject to = mate.optJSONObject("to") == null ? mate : mate.optJSONObject("to").optJSONObject(d.optString("id"));
            long last = 0, told = Math.max(told(c, TOLD_LIVE, d), to == null ? 0 : to.optLong("seen"));
            for (int i = 0; at != null && i < at.length(); i++) last = Math.max(last, at.optLong(i));
            if (last > told) {
                prefs(c).edit().putLong(TOLD_LIVE + ":" + d.optString("id"), last).apply();
                if (!MainActivity.visible && Note.wants(c, "cheers")) Note.cheer(c, d.optString("name", "They"), "Your workout", "workout");
            }
            JSONArray x = t.optJSONArray("x");
            int n = 0;
            for (int i = 0; x != null && i < x.length(); i++) n += x.optJSONArray(i) == null || x.optJSONArray(i).optJSONArray(2) == null ? 0 : x.optJSONArray(i).optJSONArray(2).length();
            boolean now = t.optLong("id") > 0 && l.optLong("at") > r.optLong("now") - 20 * 60000L;
            String who = d.optString("name", "They"), sets = n + (n == 1 ? " set" : " sets");
            return !now || n == 0 ? null : many ? who + " " + (t.optLong("end") > 0 ? "done" : sets) : who + (t.optLong("end") > 0 ? " is done, " : ", ") + sets;
        } catch (Exception e) {
            return null;
        }
    }

    // ---------- the server ----------

    private static JSONObject ask(JSONObject d, String path, String box) throws Exception {
        JSONObject q = new JSONObject().put("id", d.optString("id")).put("key", d.optString("key")).put("s", d.optInt("s"));
        if (box != null) q.put("box", box);
        String url = d.optString("url");
        if (!url.startsWith("https://")) return null;
        HttpURLConnection h = (HttpURLConnection) new URL(url + path).openConnection();
        try {
            h.setConnectTimeout(5000);
            h.setReadTimeout(5000); // a tap on the lock screen has about ten seconds for everything
            h.setRequestMethod("POST");
            h.setRequestProperty("content-type", "text/plain");
            h.setDoOutput(true);
            try (OutputStream o = h.getOutputStream()) { o.write(q.toString().getBytes(StandardCharsets.UTF_8)); }
            if (h.getResponseCode() != 200) return null;
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] b = new byte[8192];
            try (InputStream in = h.getInputStream()) { for (int n; (n = in.read(b)) > 0 && out.size() < 1 << 18; ) out.write(b, 0, n); }
            return new JSONObject(new String(out.toByteArray(), StandardCharsets.UTF_8));
        } finally {
            h.disconnect();
        }
    }

    /** What was locked, or null when it wasn't with this key, or was changed on the way. */
    static JSONObject open(String lock, String box) {
        try {
            byte[] t = unlock(hex(lock), Base64.getDecoder().decode(box));
            return t == null ? null : new JSONObject(new String(t, StandardCharsets.UTF_8));
        } catch (Exception e) {
            return null;
        }
    }

    /** Filled up with spaces to a round size first, as the page does. */
    static String seal(String lock, JSONObject o, int size) {
        byte[] t = o.toString().getBytes(StandardCharsets.UTF_8), all = Arrays.copyOf(t, t.length + (size - t.length % size) % size), nonce = new byte[24];
        Arrays.fill(all, t.length, all.length, (byte) ' ');
        new SecureRandom().nextBytes(nonce);
        return Base64.getEncoder().encodeToString(lock(hex(lock), nonce, all));
    }

    // ---------- the lock ----------

    static byte[] hex(String s) {
        byte[] b = new byte[s.length() / 2];
        for (int i = 0; i < b.length; i++) b[i] = (byte) Integer.parseInt(s.substring(2 * i, 2 * i + 2), 16);
        return b;
    }

    /** nonce (24), tag (16), then the text. */
    static byte[] lock(byte[] key, byte[] nonce, byte[] text) {
        byte[] m = new byte[32 + text.length];
        System.arraycopy(text, 0, m, 32, text.length);
        byte[] s = stream(key, nonce, m), body = Arrays.copyOfRange(s, 32, s.length), tag = tag(Arrays.copyOf(s, 32), body), out = new byte[40 + text.length];
        System.arraycopy(nonce, 0, out, 0, 24);
        System.arraycopy(tag, 0, out, 24, 16);
        System.arraycopy(body, 0, out, 40, body.length);
        return out;
    }

    static byte[] unlock(byte[] key, byte[] box) {
        if (key.length != 32 || box.length < 40) return null;
        byte[] nonce = Arrays.copyOf(box, 24), body = Arrays.copyOfRange(box, 40, box.length), first = stream(key, nonce, new byte[32]);
        if (!java.security.MessageDigest.isEqual(tag(first, body), Arrays.copyOfRange(box, 24, 40))) return null;
        byte[] m = new byte[32 + body.length];
        System.arraycopy(body, 0, m, 32, body.length);
        return Arrays.copyOfRange(stream(key, nonce, m), 32, m.length);
    }

    private static int le(byte[] b, int i) { return b[i] & 255 | (b[i + 1] & 255) << 8 | (b[i + 2] & 255) << 16 | (b[i + 3] & 255) << 24; }

    private static void le(byte[] b, int i, int v) { for (int k = 0; k < 4; k++) b[i + k] = (byte) (v >>> 8 * k); }

    private static final int[] SIGMA = {0x61707865, 0x3320646e, 0x79622d32, 0x6b206574};

    /** Salsa20's twenty rounds over a key and sixteen bytes. */
    private static int[] rounds(int[] in) {
        int[] x = in.clone();
        int[][] q = {{0, 4, 8, 12}, {5, 9, 13, 1}, {10, 14, 2, 6}, {15, 3, 7, 11}, {0, 1, 2, 3}, {5, 6, 7, 4}, {10, 11, 8, 9}, {15, 12, 13, 14}};
        for (int r = 0; r < 10; r++) for (int[] p : q) {
            x[p[1]] ^= Integer.rotateLeft(x[p[0]] + x[p[3]], 7);
            x[p[2]] ^= Integer.rotateLeft(x[p[1]] + x[p[0]], 9);
            x[p[3]] ^= Integer.rotateLeft(x[p[2]] + x[p[1]], 13);
            x[p[0]] ^= Integer.rotateLeft(x[p[3]] + x[p[2]], 18);
        }
        return x;
    }

    private static int[] state(byte[] key, int[] four) {
        int[] s = new int[16];
        for (int i = 0; i < 4; i++) { s[5 * i] = SIGMA[i]; s[1 + i] = le(key, 4 * i); s[11 + i] = le(key, 16 + 4 * i); s[6 + i] = four[i]; }
        return s;
    }

    /** XSalsa20 over the text. */
    private static byte[] stream(byte[] key, byte[] nonce, byte[] text) {
        int[] h = rounds(state(key, new int[] {le(nonce, 0), le(nonce, 4), le(nonce, 8), le(nonce, 12)}));
        byte[] sub = new byte[32], out = new byte[text.length];
        int[] at = {0, 5, 10, 15, 6, 7, 8, 9};
        for (int i = 0; i < 8; i++) le(sub, 4 * i, h[at[i]]);
        for (int n = 0; n * 64 < text.length; n++) {
            int[] s = state(sub, new int[] {le(nonce, 16), le(nonce, 20), n, 0}), x = rounds(s);
            byte[] b = new byte[64];
            for (int i = 0; i < 16; i++) le(b, 4 * i, x[i] + s[i]);
            for (int i = 0; i < 64 && n * 64 + i < text.length; i++) out[n * 64 + i] = (byte) (text[n * 64 + i] ^ b[i]);
        }
        return out;
    }

    /** Poly1305. */
    private static byte[] tag(byte[] key, byte[] text) {
        BigInteger p = BigInteger.ONE.shiftLeft(130).subtract(BigInteger.valueOf(5)), h = BigInteger.ZERO, r = num(key, 0, 16, false).and(new BigInteger("0ffffffc0ffffffc0ffffffc0fffffff", 16));
        for (int i = 0; i < text.length; i += 16) h = h.add(num(text, i, Math.min(16, text.length - i), true)).multiply(r).mod(p);
        byte[] v = h.add(num(key, 16, 16, false)).toByteArray(), out = new byte[16];
        for (int i = 0; i < 16 && i < v.length; i++) out[i] = v[v.length - 1 - i];
        return out;
    }

    private static BigInteger num(byte[] b, int at, int n, boolean one) {
        byte[] v = new byte[n + 2];
        for (int i = 0; i < n; i++) v[n + 1 - i] = b[at + i];
        if (one) v[1] = 1;
        return new BigInteger(1, v);
    }
}
