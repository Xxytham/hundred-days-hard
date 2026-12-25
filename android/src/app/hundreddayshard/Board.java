package app.hundreddayshard;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Typeface;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.TimeZone;

/**
 * The weekly leaderboard while the app is closed. The page hands over the entry's id and key and the three rows around
 * you (boardFacts() in app.html); the hourly SyncJob asks the server whether there's something to say (server/board.js
 * decides: one a day at most, none at night, measured from when the app was last opened) and posts it on a channel of
 * its own, with the bars of the people around you. The same rows, and an unopened week, show on the widget.
 */
final class Board {
    private static final String SERVER = "https://board.hundred-days-hard.workers.dev", KEY = "board", CHANNEL = "board";
    static final int NOTE_ID = 8;

    private Board() { }

    static JSONObject read(Context c) {
        try {
            return new JSONObject(c.getSharedPreferences("app", Context.MODE_PRIVATE).getString(KEY, "{}"));
        } catch (Exception e) {
            return new JSONObject();
        }
    }

    private static void write(Context c, JSONObject b) {
        c.getSharedPreferences("app", Context.MODE_PRIVATE).edit().putString(KEY, b.toString()).apply();
    }

    /** From the page: the board was just looked at, so its notification goes and the widget follows. Empty = not on the board. */
    static void fromPage(Context c, String json) {
        try {
            write(c, new JSONObject(json));
            NotificationManager nm = c.getSystemService(NotificationManager.class);
            if (nm != null) nm.cancel(NOTE_ID);
            Widget.refresh(c);
        } catch (Exception ignored) { }
    }

    /** From the hourly job: ask, post, refresh the widget. Quiet without a connection; the next hour asks again. */
    static void check(Context c) {
        JSONObject b = read(c);
        if (b.optString("id").isEmpty() || MainActivity.visible || Today.quiet(Today.read(c))) return;
        boolean may = b.optBoolean("on", true) && c.checkSelfPermission("android.permission.POST_NOTIFICATIONS") == PackageManager.PERMISSION_GRANTED;
        if (!may) return; // asking marks it as told
        try {
            JSONObject ask = new JSONObject().put("id", b.getString("id")).put("key", b.getString("key"))
                    .put("off", TimeZone.getDefault().getOffset(System.currentTimeMillis()) / 60000);
            JSONObject res = post("/w/news", ask);
            if (!res.optBoolean("ok")) return;
            if (res.has("rows")) b.put("rows", res.getJSONArray("rows"));
            if (res.has("ends")) b.put("ends", res.getLong("ends"));
            JSONObject note = res.optJSONObject("note");
            if (note != null && "week".equals(note.optString("kind"))) b.put("news", note.optString("title"));
            write(c, b);
            Widget.refresh(c);
            if (note != null && !MainActivity.visible) show(c, note);
        } catch (Exception ignored) { }
    }

    private static JSONObject post(String path, JSONObject body) throws Exception {
        HttpURLConnection h = (HttpURLConnection) new URL(SERVER + path).openConnection();
        try {
            h.setConnectTimeout(10000);
            h.setReadTimeout(10000);
            h.setRequestMethod("POST");
            h.setRequestProperty("content-type", "application/json");
            h.setDoOutput(true);
            h.getOutputStream().write(body.toString().getBytes(StandardCharsets.UTF_8));
            if (h.getResponseCode() != 200) return new JSONObject();
            try (InputStream in = h.getInputStream()) {
                ByteArrayOutputStream out = new ByteArrayOutputStream();
                byte[] buf = new byte[8192];
                for (int n; (n = in.read(buf)) > 0; ) out.write(buf, 0, n);
                return new JSONObject(out.toString("UTF-8"));
            }
        } finally {
            h.disconnect();
        }
    }

    private static void show(Context c, JSONObject note) {
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        NotificationChannel ch = new NotificationChannel(CHANNEL, "Leaderboard", NotificationManager.IMPORTANCE_DEFAULT);
        ch.setDescription("Monday's results, the last hours on Sunday, someone passing you, and cheers. One a day at most.");
        nm.createNotificationChannel(ch);
        PendingIntent open = PendingIntent.getActivity(c, 4, new Intent(Intent.ACTION_VIEW, android.net.Uri.parse("hundreddayshard://board"), c, MainActivity.class)
                .setFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder n = new Notification.Builder(c, CHANNEL).setSmallIcon(R.drawable.ic_stat).setColor(0xFFD4202C)
                .setLargeIcon(NotifyArt.sheetIcon(c, Today.read(c)))
                .setContentTitle(note.optString("title")).setContentText(note.optString("text")).setContentIntent(open).setAutoCancel(true);
        JSONArray rows = note.optJSONArray("rows");
        if (rows != null && rows.length() > 0) {
            Notification.BigPictureStyle style = new Notification.BigPictureStyle().bigPicture(bars(c, rows, 1200, 170f)).bigLargeIcon((Bitmap) null);
            if (android.os.Build.VERSION.SDK_INT >= 31) style.setContentDescription(note.optString("text"));
            n.setStyle(style);
        }
        nm.notify(NOTE_ID, n.build());
    }

    /** One line a person: the name, their bar out of 100 (red days, faded when part done, workouts in ink, new bests in
     *  yellow), the score. The same bar as in the app. Yours in bold. */
    static Bitmap bars(Context c, JSONArray rows, int w, float rowH) {
        int n = rows.length(), text = c.getColor(R.color.w_text), track = c.getColor(R.color.w_track);
        float pad = w >= 1000 ? 64 : 0, u = rowH / 100f, nameW = (w - 2 * pad) * 0.27f, scoreW = (w - 2 * pad) * 0.11f;
        int h = Math.round(rowH * n + (pad > 0 ? 90 : 0));
        Bitmap bm = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
        Canvas cv = new Canvas(bm);
        if (pad > 0) cv.drawColor(c.getColor(R.color.w_bg));
        Paint name = new Paint(Paint.ANTI_ALIAS_FLAG), fill = new Paint();
        name.setColor(text);
        float top = pad > 0 ? 45 : 0;
        for (int i = 0; i < n; i++) {
            JSONObject r = rows.optJSONObject(i);
            if (r == null) continue;
            boolean you = r.optBoolean("you");
            name.setTextSize((pad > 0 ? 30 : 74) * u * (pad > 0 ? 1f : 0.9f));
            name.setTypeface(Typeface.create(Typeface.DEFAULT, you ? Typeface.BOLD : Typeface.NORMAL));
            float mid = top + rowH * i + rowH / 2, base = mid - (name.ascent() + name.descent()) / 2;
            String who = you ? "You" : r.optString("name");
            if (name.measureText(who) > nameW - 10) { // a long nickname ends in …, a whole letter at a time
                int end = who.length();
                while (end > 1 && name.measureText(who.substring(0, end) + "\u2026") > nameW - 10) end = who.offsetByCodePoints(end, -1);
                who = who.substring(0, end) + "\u2026";
            }
            cv.drawText(who, pad, base, name);
            String s = String.valueOf(r.optInt("s"));
            name.setTypeface(Typeface.create(Typeface.DEFAULT, Typeface.BOLD));
            cv.drawText(s, w - pad - name.measureText(s), base, name);
            float x0 = pad + nameW, bw = w - 2 * pad - nameW - scoreW, bh = (pad > 0 ? 22 : 42) * u, gap = Math.max(1f, bw / 300f), x = x0;
            fill.setColor(track);
            cv.drawRect(x0, mid - bh / 2, x0 + bw, mid + bh / 2, fill);
            JSONArray d = r.optJSONArray("d");
            int work = 0, best = 0;
            for (int k = 0; d != null && k < d.length(); k++) {
                JSONArray q = d.optJSONArray(k);
                if (q == null) continue;
                int p = points(q);
                work += q.optInt(2); best += q.optInt(3);
                if (p > 0) { fill.setColor(p == 10 ? 0xFFD4202C : 0xFFE39A9F); cv.drawRect(x, mid - bh / 2, x + bw * p / 100f - gap, mid + bh / 2, fill); x += bw * p / 100f; }
            }
            for (int k = 0; k < Math.min(4, work) + Math.min(2, best); k++) {
                fill.setColor(k < Math.min(4, work) ? text : 0xFFF5C518);
                cv.drawRect(x, mid - bh / 2, x + bw * 0.05f - gap, mid + bh / 2, fill);
                x += bw * 0.05f;
            }
        }
        return bm;
    }

    /** A day's points: 10 by the share of its tasks done, none with fewer than 3 tasks. */
    static int points(JSONArray q) { return q.optInt(1) >= 3 ? 10 * q.optInt(0) / q.optInt(1) : 0; }
}
