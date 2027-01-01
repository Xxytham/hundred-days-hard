package app.hundreddayshard;

import android.app.job.JobInfo;
import android.app.job.JobScheduler;
import android.content.ComponentName;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.IntentSender;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.content.pm.PackageInstaller;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.net.Uri;
import android.os.Build;
import android.os.PersistableBundle;
import android.os.PowerManager;
import android.provider.MediaStore;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Arrays;

/**
 * Updates (v1.19). A new version is found (by the page, or by UpdateJob while the app is closed) and downloaded over Wi-Fi. One that
 * only changes the page is taken in without an install, a minute after the app is left (v1.30, Page). Any other is
 * installed once the phone has been put down, never while something is going (free()). Android 12 and up lets an app update
 * itself without asking; where it still wants a tap, the note on Now and the notification ask for it.
 *
 * Nothing is tried over and over: what stopped a version is written down (stop()), and only a tap, or the thing that stopped
 * it being put right, starts it again. Everything about it is in the preferences "update", for the version in "v".
 */
final class Update {
    static final int CHECK = 101, GET = 102, PUT = 103;
    private static final long HOUR = 60 * 60 * 1000L;
    static final int GETS = 4, PUTS = 2; // tries for one version, all in all, before it's left to a tap
    private static final String BEFORE = "100-days-hard-before-update.json";

    interface Progress { void at(int pct); }

    /** Something other than a bad connection ended it: why (Stop's words for it). */
    static final class Stopped extends Exception {
        final String who;
        Stopped(String who) { super(who); this.who = who; }
    }

    private Update() { }

    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("update", Context.MODE_PRIVATE); }

    static boolean auto(Context c) { return prefs(c).getBoolean("auto", true); }

    /** Can it go in without Android asking? */
    static boolean quiet(Context c) { return Build.VERSION.SDK_INT >= 31 && c.getPackageManager().canRequestPackageInstalls(); }

    /** The version in use: the page's own, when that's newer than the install. */
    static String installed(Context c) { return Page.version(c); }

    /** It's here, and it goes in without an install. */
    static boolean page(Context c) { return Page.fits(c, ready(c)); }

    // ---------- what there is ----------

    /** {v, name, about, url, size, sha} of a release GitHub calls the latest, or null when it isn't newer or has no APK yet. */
    static JSONObject release(JSONObject rel, String installed) {
        String[] w = UpdateJob.words(rel, installed);
        JSONArray files = rel.optJSONArray("assets");
        if (w == null || files == null) return null;
        JSONObject apk = null;
        for (int i = 0; i < files.length(); i++) {
            JSONObject f = files.optJSONObject(i);
            String n = f == null ? "" : f.optString("name");
            if (n.equals("100-days-hard-v" + w[0] + ".apk") || apk == null && n.equals("100-days-hard.apk")) apk = f;
        }
        if (apk == null || !apk.optString("browser_download_url").startsWith("https://")) return null;
        try {
            return new JSONObject().put("v", w[0]).put("name", w[1]).put("about", w[2]).put("url", apk.optString("browser_download_url"))
                    .put("size", apk.optLong("size")).put("sha", apk.optString("digest").replaceFirst("^sha256:", ""));
        } catch (Exception e) {
            return null;
        }
    }

    /** The newer version that's known about, or null. */
    static JSONObject known(Context c) {
        try {
            JSONObject r = new JSONObject(prefs(c).getString("rel", "{}"));
            return UpdateJob.newer(r.optString("v"), installed(c)) ? r : null;
        } catch (Exception e) {
            return null;
        }
    }

    /** A newer version, seen by the page or the job. */
    static synchronized void found(Context c, JSONObject r) {
        String v = r == null ? "" : r.optString("v");
        if (!UpdateJob.newer(v, installed(c))) return;
        SharedPreferences p = prefs(c);
        SharedPreferences.Editor e = p.edit().putString("rel", r.toString());
        if (!v.equals(p.getString("v", ""))) e.putString("v", v).putLong("at", System.currentTimeMillis()).putInt("gets", 0).putInt("puts", 0).remove("stop");
        e.commit();
        next(c);
    }

    // ---------- its turn ----------

    /** Hands the next step to Android, for when it costs the least: the download to Wi-Fi, the install to a phone that's been put down. */
    static void next(Context c) {
        try {
            JobScheduler js = c.getSystemService(JobScheduler.class);
            if (js == null) return;
            JSONObject r = known(c);
            SharedPreferences p = prefs(c);
            if (r == null || !auto(c) || stopped(c) != null || Page.bad(c, r.optString("v"))) { js.cancel(GET); js.cancel(PUT); return; }
            long age = System.currentTimeMillis() - p.getLong("at", 0);
            ComponentName job = new ComponentName(c, UpdateJob.class);
            if (ready(c) == null) {
                js.cancel(PUT);
                if (p.getInt("gets", 0) >= GETS) return;
                int net = age > 48 * HOUR ? JobInfo.NETWORK_TYPE_ANY : JobInfo.NETWORK_TYPE_UNMETERED; // two days without Wi-Fi: 3 MB over anything
                JobInfo was = js.getPendingJob(GET);
                if (was != null && was.getNetworkType() == net) return;
                js.schedule(new JobInfo.Builder(GET, job).setRequiredNetworkType(net).setRequiresBatteryNotLow(true).setPersisted(true)
                        .setEstimatedNetworkBytes(Math.max(1, r.optLong("size")), JobInfo.NETWORK_BYTES_UNKNOWN)
                        .setBackoffCriteria(HOUR / 2, JobInfo.BACKOFF_POLICY_EXPONENTIAL).build());
            } else {
                js.cancel(GET);
                JobInfo was = js.getPendingJob(PUT);
                if (page(c)) { // nothing closes and nobody is asked: a minute after the app is left, whatever the phone is doing
                    if (MainActivity.visible) { js.cancel(PUT); return; } // on the screen it's a tap, or the next time it's left
                    if (was != null && was.getExtras().getInt("page") == 1) return;
                    PersistableBundle alone = new PersistableBundle();
                    alone.putInt("page", 1);
                    js.schedule(new JobInfo.Builder(PUT, job).setPersisted(true).setExtras(alone).setMinimumLatency(MINUTE).setBackoffCriteria(5 * MINUTE, JobInfo.BACKOFF_POLICY_LINEAR).build());
                    return;
                }
                if (!quiet(c)) { js.cancel(PUT); return; }
                if (soon(c)) { // the app has just been left: a minute from now, then again and again until the screen is off
                    if (was != null && was.getMinLatencyMillis() > 0) return;
                    PersistableBundle just = new PersistableBundle();
                    just.putInt("left", 1); // so the job knows when it's time to stop trying and wait for the phone to be put down
                    js.schedule(new JobInfo.Builder(PUT, job).setRequiresBatteryNotLow(true).setPersisted(true).setExtras(just).setMinimumLatency(MINUTE)
                            .setBackoffCriteria(MINUTE, JobInfo.BACKOFF_POLICY_LINEAR).build());
                    return;
                }
                boolean idle = age < 72 * HOUR; // a phone that never counts as put down: from then on, any time its screen is off
                if (was != null && was.isRequireDeviceIdle() == idle && was.getMinLatencyMillis() == 0) return;
                JobInfo.Builder b = new JobInfo.Builder(PUT, job).setRequiresBatteryNotLow(true).setPersisted(true).setRequiresDeviceIdle(idle);
                if (!idle) b.setPeriodic(6 * HOUR);
                js.schedule(b.build());
            }
        } catch (Exception ignored) { }
    }

    private static final long MINUTE = 60000L, SOON = 90 * MINUTE;

    /** The app was left a moment ago, or the download has just come in with it closed (v1.21): the owner locks the phone and wants it
     *  in, not once it has lain still for an hour. */
    static void left(Context c) {
        if (ready(c) == null) return;
        prefs(c).edit().putLong("soon", System.currentTimeMillis() + SOON).commit();
        JobScheduler js = c.getSystemService(JobScheduler.class);
        if (js != null) js.cancel(PUT); // the minute starts now
        next(c);
    }

    /** Still within an hour and a half of that. */
    static boolean soon(Context c) {
        long s = prefs(c).getLong("soon", 0) - System.currentTimeMillis();
        return s > 0 && s <= SOON;
    }

    /** Is nothing going that an update would cut short? The app isn't on the screen, the screen is off, and no workout, count,
     *  party or test is on: the page says so as it leaves (hold()), and Live knows of a workout logged from the lock screen. */
    static boolean free(Context c) {
        long now = System.currentTimeMillis();
        return !MainActivity.visible && !c.getSystemService(PowerManager.class).isInteractive() && now > prefs(c).getLong("hold", 0) && !Live.going(c);
    }

    /** The same for a page alone: nothing closes, so the screen may be on. */
    static boolean still(Context c) { return !MainActivity.visible && System.currentTimeMillis() > prefs(c).getLong("hold", 0) && !Live.going(c); }

    // ---------- downloading ----------

    private static File dir(Context c) { return new File(c.getNoBackupFilesDir(), "update"); }

    private static File file(Context c, String v) { return new File(dir(c), v.replaceAll("[^0-9.]", "") + ".apk"); }

    /** The known version's APK, downloaded and looked over, or null. */
    static File ready(Context c) {
        JSONObject r = known(c);
        File f = r == null ? null : file(c, r.optString("v"));
        return f != null && f.isFile() ? f : null;
    }

    static final Object GETTING = new Object();

    /** Downloads the known version, going on from where an earlier try broke off. Whoever else is at it finishes first. */
    static File get(Context c, Progress p) throws Exception {
        synchronized (GETTING) {
            File have = ready(c);
            if (have != null) return have;
            JSONObject r = known(c);
            if (r == null) throw new Stopped("current");
            File to = file(c, r.optString("v")), part = new File(to.getPath() + ".part");
            dir(c).mkdirs();
            File[] old = dir(c).listFiles();
            for (File f : old == null ? new File[0] : old) if (!f.equals(part)) f.delete(); // another version's
            long size = r.optLong("size"), at = part.length();
            if (size > 0 && at >= size) { part.delete(); at = 0; }
            HttpURLConnection h = (HttpURLConnection) new URL(r.optString("url")).openConnection(); // follows GitHub's redirects
            try {
                h.setConnectTimeout(15000);
                h.setReadTimeout(30000);
                h.setRequestProperty("User-Agent", "100-days-hard");
                h.setRequestProperty("Accept-Encoding", "identity");
                if (at > 0) h.setRequestProperty("Range", "bytes=" + at + "-");
                int code = h.getResponseCode();
                if (code != 200 && code != 206) { if (code == 416) part.delete(); throw new IOException("HTTP " + code); }
                if (code == 200) at = 0; // it doesn't do parts: from the start
                long all = size > 0 ? size : at + h.getContentLengthLong();
                int last = -1;
                try (InputStream in = h.getInputStream(); OutputStream out = new FileOutputStream(part, at > 0)) {
                    byte[] b = new byte[65536];
                    for (int n; (n = in.read(b)) > 0; ) {
                        out.write(b, 0, n);
                        at += n;
                        int pct = all > 0 ? (int) Math.min(100, at * 100 / all) : -1;
                        if (p != null && (pct - last >= 2 || pct == 100 && last < 100)) p.at(last = pct);
                        if (Thread.currentThread().isInterrupted()) throw new IOException("stopped"); // Android took the job back: the rest next time
                    }
                }
                if (size > 0 && at < size) throw new IOException("cut short at " + at); // kept, for the next try to go on from
            } finally {
                h.disconnect();
            }
            try {
                check(c, r, part);
            } catch (Stopped e) {
                part.delete();
                throw e;
            }
            if (!part.renameTo(to)) throw new IOException("rename");
            return to;
        }
    }

    /** The one that's ready, looked over once more just before it goes in: days may have passed. A damaged one is thrown away,
     *  and null. */
    static File sound(Context c) {
        File f = ready(c);
        try {
            if (f != null) check(c, known(c), f);
            return f;
        } catch (Exception e) {
            f.delete();
            return null;
        }
    }

    /** Only a newer version of this same app, whole, and signed with the same key, is ever handed to Android. */
    private static void check(Context c, JSONObject r, File f) throws Exception {
        String sha = r.optString("sha");
        if (r.optLong("size") > 0 && f.length() != r.optLong("size") || sha.length() == 64 && !sha.equalsIgnoreCase(sha256(f))) throw new Stopped("file");
        PackageManager pm = c.getPackageManager();
        PackageInfo next = pm.getPackageArchiveInfo(f.getPath(), PackageManager.GET_SIGNING_CERTIFICATES), now = pm.getPackageInfo(c.getPackageName(), PackageManager.GET_SIGNING_CERTIFICATES);
        if (next == null || !c.getPackageName().equals(next.packageName)) throw new Stopped("file");
        if (next.getLongVersionCode() <= Page.code(c)) throw new Stopped("current");
        if (next.signingInfo != null && now.signingInfo != null) {
            Signature[] a = next.signingInfo.getApkContentsSigners(), b = now.signingInfo.getApkContentsSigners();
            if (a != null && a.length > 0 && !Arrays.equals(a, b)) throw new Stopped("file");
        }
    }

    private static String sha256(File f) throws Exception {
        MessageDigest d = MessageDigest.getInstance("SHA-256");
        try (InputStream in = new FileInputStream(f)) {
            byte[] b = new byte[65536];
            for (int n; (n = in.read(b)) > 0; ) d.update(b, 0, n);
        }
        StringBuilder s = new StringBuilder();
        for (byte x : d.digest()) s.append(String.format("%02x", x));
        return s.toString();
    }

    // ---------- installing ----------

    /** Gives the APK to Android, which says how it went to `then`. Returns the installer's number for it. */
    static int put(Context c, File apk, IntentSender then) throws Exception {
        PackageInstaller pi = c.getPackageManager().getPackageInstaller();
        // One left at Android's prompt, or stopped there without a word, makes way for this one
        for (PackageInstaller.SessionInfo old : pi.getMySessions()) try { pi.abandonSession(old.getSessionId()); } catch (Exception ignored) { }
        PackageInstaller.SessionParams s = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
        s.setAppPackageName(c.getPackageName());
        s.setSize(apk.length());
        if (Build.VERSION.SDK_INT >= 31) s.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED);
        int id = pi.createSession(s);
        try (PackageInstaller.Session session = pi.openSession(id)) {
            try (InputStream in = new FileInputStream(apk); OutputStream out = session.openWrite("base.apk", 0, apk.length())) {
                byte[] b = new byte[65536];
                for (int n; (n = in.read(b)) > 0; ) out.write(b, 0, n);
                session.fsync(out);
            }
            if (then == null) throw new IOException("nobody to tell");
            session.commit(then);
        } catch (Exception e) {
            try { pi.abandonSession(id); } catch (Exception ignored) { }
            throw e;
        }
        return id;
    }

    /** The page alone, with the app closed or behind something else. True once it's the one that opens. */
    private static synchronized boolean turn(Context c, boolean opening) {
        if (!still(c) || !page(c)) return false;
        File apk = sound(c);
        if (apk == null) { next(c); return false; }
        if (!keep(c) || !still(c)) return false;
        String was = installed(c);
        try {
            Page.take(c, apk, String.valueOf(known(c)));
        } catch (Exception e) {
            int n = prefs(c).getInt("puts", 0) + 1;
            prefs(c).edit().putInt("puts", n).commit();
            if (String.valueOf(e.getMessage()).contains("ENOSPC")) stop(c, "room", !opening); // on its way onto the screen: nothing to post over it
            else if (e instanceof Stopped || n >= PUTS) { Page.unfit(c, known(c).optString("v")); prefs(c).edit().putInt("puts", 0).commit(); next(c); } // it's installed instead
            return false;
        }
        prefs(c).edit().putString("from", was).putString("by", "self").commit();
        replaced(c, opening);
        if (!opening) MainActivity.turned();
        return true;
    }

    /** The app opens from nothing with a newer page already here, still waiting for its minute (v1.35): in first, so that's the one that
     *  opens. The same steps and the same way back as with the app closed (turn(), Page.back()). One try for a version: whatever happens
     *  in it, the next start is as it always was, and the job has its turn. */
    static void opening(Context c) {
        try {
            JSONObject r = known(c);
            String v = r == null ? "" : r.optString("v");
            if (v.isEmpty() || v.equals(prefs(c).getString("opening", "")) || !auto(c) || stopped(c) != null || !page(c) || !still(c)) return;
            if (prefs(c).edit().putString("opening", v).commit()) turn(c, true);
        } catch (Throwable ignored) { } // the page that's in use opens
    }

    /** The install, with the app closed. True if it's with Android now. */
    static boolean away(Context c) {
        if (ready(c) == null || !auto(c) || stopped(c) != null || Page.bad(c, known(c).optString("v"))) return false; // one whose page didn't start is left out
        if (page(c)) return turn(c, false);
        if (!quiet(c) || !free(c)) return false;
        File apk = sound(c);
        if (apk == null) { next(c); return false; } // another download, when there's Wi-Fi
        SharedPreferences p = prefs(c);
        int n = p.getInt("puts", 0);
        if (n >= PUTS) { stop(c, Stop.who(c, PackageInstaller.STATUS_FAILURE, "", "", false), true); return false; } // twice without a word from Android
        if (!keep(c)) return false; // no copy of everything, no update: the page makes one the next time it's left
        new File(c.getNoBackupFilesDir(), "before.json").delete(); // an update by tap that came to nothing left it
        if (!free(c)) return false; // copying took a moment
        p.edit().putInt("puts", n + 1).putString("from", installed(c)).putString("by", "self").commit();
        try {
            put(c, apk, UpdateReceiver.sender(c));
            return true;
        } catch (Exception e) {
            stop(c, Stop.who(c, PackageInstaller.STATUS_FAILURE, String.valueOf(e.getMessage()), "", false), true);
            return false;
        }
    }

    // ---------- what stopped it ----------

    /** What stopped the known version ({v, who}), or null. Something that has been put right since doesn't count. */
    static JSONObject stopped(Context c) {
        try {
            JSONObject s = new JSONObject(prefs(c).getString("stop", "{}")), r = known(c);
            if (r == null || !r.optString("v").equals(s.optString("v")) || Stop.fixed(c, s.optString("who"))) return null;
            return s;
        } catch (Exception e) {
            return null;
        }
    }

    /** It ends here for this version until someone has a look. tell: with a notification, when nobody is in the app. */
    static void stop(Context c, String who, boolean tell) {
        try {
            JSONObject r = known(c);
            if (r == null) return;
            if (who.equals("file") && ready(c) != null) ready(c).delete(); // Android couldn't read it: the next try gets another
            prefs(c).edit().remove("from").putString("stop", new JSONObject().put("v", r.optString("v")).put("who", who).toString()).commit();
            next(c);
            if (tell && !MainActivity.visible && Note.wants(c, "updates")) Note.stopped(c, r.optString("v"), r.optString("name"), Stop.says(c, who));
        } catch (Exception ignored) { }
    }

    static void again(Context c) { prefs(c).edit().remove("stop").putInt("gets", 0).putInt("puts", 0).commit(); }

    /** A page that didn't start has made way for the one before, version v: nothing is new after all, and rel is still to come. */
    static void again(Context c, String v, String rel) {
        prefs(c).edit().putString("on", v).putString("fresh", "").remove("from").putString("rel", rel.isEmpty() ? "{}" : rel).putInt("gets", 0).putInt("puts", 0).remove("stop").commit();
        android.app.NotificationManager nm = c.getSystemService(android.app.NotificationManager.class);
        if (nm != null) nm.cancel(Note.UPDATE);
    }

    // ---------- a copy of everything, first ----------

    /** The newest backup, set aside as it was before this update. False when there should be one and there isn't. */
    static boolean keep(Context c) {
        SharedPreferences app = c.getSharedPreferences("app", Context.MODE_PRIVATE);
        String from = app.getString("backupUri", null);
        if (from == null) return !prefs(c).getBoolean("data", false); // nothing logged yet, so nothing to copy
        try (InputStream in = c.getContentResolver().openInputStream(Uri.parse(from))) {
            ByteArrayOutputStream all = new ByteArrayOutputStream();
            byte[] b = new byte[65536];
            for (int n; (n = in.read(b)) > 0; ) all.write(b, 0, n);
            return keep(c, new String(all.toByteArray(), StandardCharsets.UTF_8));
        } catch (Exception e) {
            return false; // deleted, or half of it
        }
    }

    /** Download/100 Days Hard/100-days-hard-before-update.json, one file, the last update's. Only a whole backup is written. */
    static boolean keep(Context c, String json) {
        try {
            if (new JSONObject(json).getJSONObject("days") == null) return false;
            byte[] b = json.getBytes(StandardCharsets.UTF_8);
            ContentResolver cr = c.getContentResolver();
            SharedPreferences p = prefs(c);
            String was = p.getString("beforeUri", null);
            if (was != null) {
                try (OutputStream o = cr.openOutputStream(Uri.parse(was), "wt")) {
                    if (o != null) { o.write(b); return true; }
                } catch (Exception ignored) { } // deleted or moved: a new one
            }
            // The usual name can be taken by a file that's gone but still in the phone's list (seen on the simulator, v1.21). Without a
            // second one, no update would ever go in by itself again.
            for (String name : new String[] {BEFORE, BEFORE.replace(".json", "-" + System.currentTimeMillis() / 1000 + ".json")}) {
                try {
                    ContentValues v = new ContentValues();
                    v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
                    v.put(MediaStore.MediaColumns.MIME_TYPE, "application/json");
                    v.put(MediaStore.MediaColumns.RELATIVE_PATH, MainActivity.BACKUP_DIR);
                    Uri u = cr.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                    if (u == null) continue;
                    try (OutputStream o = cr.openOutputStream(u, "wt")) { o.write(b); }
                    p.edit().putString("beforeUri", u.toString()).commit();
                    return true;
                } catch (Exception ignored) { }
            }
            return false;
        } catch (Exception e) {
            return false;
        }
    }

    /** What the page had a moment before an update it started, for the new version to check itself against once: the browser
     *  part writes what's saved to the disk a few seconds late, and an update doesn't wait for it. */
    static void hand(Context c, String json) throws IOException {
        try (FileOutputStream o = new FileOutputStream(new File(c.getNoBackupFilesDir(), "before.json"))) {
            o.write(json.getBytes(StandardCharsets.UTF_8));
            o.getFD().sync();
        }
    }

    /** That copy, once, in the new version; empty when there's none. */
    static String handed(Context c) {
        File f = new File(c.getNoBackupFilesDir(), "before.json");
        if (!f.isFile()) return "";
        try {
            return !installed(c).equals(prefs(c).getString("fresh", "")) ? "" : new String(java.nio.file.Files.readAllBytes(f.toPath()), StandardCharsets.UTF_8);
        } catch (Exception e) {
            return "";
        } finally {
            f.delete();
        }
    }

    // ---------- the new version's first moments ----------

    /** This version may just have taken the place of an older one: Android says so, and the page asks as it opens, whichever
     *  comes first. */
    static void replaced(Context c) { replaced(c, MainActivity.visible); }

    /** seen: the app is on the screen, or about to be. The note on Now says it there. */
    private static synchronized void replaced(Context c, boolean seen) {
        SharedPreferences p = prefs(c);
        String now = installed(c), from = p.getString("from", "");
        if (now.equals(p.getString("on", ""))) return;
        boolean first = p.getString("on", "").isEmpty(); // a version from before v1.19 didn't write any of this down
        boolean ours = UpdateJob.newer(now, from); // it came from here, not from a file someone opened
        try {
            PackageInfo i = c.getPackageManager().getPackageInfo(c.getPackageName(), 0);
            if (first && i.firstInstallTime < i.lastUpdateTime) { ours = true; p.edit().putString("by", "tap").commit(); }
        } catch (Exception ignored) { }
        p.edit().putString("on", now).remove("from").putString("fresh", ours ? now : "").commit();
        if (known(c) == null) { // what was known about is this version, or older; an even newer one stays as far as it got
            p.edit().remove("rel").remove("v").remove("stop").commit();
            File[] old = dir(c).listFiles();
            for (File f : old == null ? new File[0] : old) f.delete();
        }
        UpdateJob.schedule(c);
        SyncJob.schedule(c);
        if (ours && !seen && Note.wants(c, "updates")) Note.updated(c, now, news(c).optString("name"), !"tap".equals(p.getString("by", "")));
    }

    /** What's new in this version, from CHANGELOG.md (tools/wrap_page.py): {v, name, about, list}. */
    static JSONObject news(Context c) {
        try (InputStream in = Page.file(c, "news.json")) {
            ByteArrayOutputStream all = new ByteArrayOutputStream();
            byte[] b = new byte[8192];
            for (int n; (n = in.read(b)) > 0; ) all.write(b, 0, n);
            return new JSONObject(new String(all.toByteArray(), StandardCharsets.UTF_8));
        } catch (Exception e) {
            return new JSONObject();
        }
    }
}
