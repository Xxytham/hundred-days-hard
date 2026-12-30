package app.hundreddayshard;

import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.net.Uri;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.Enumeration;
import java.util.zip.ZipEntry;
import java.util.zip.ZipFile;

/**
 * A new version without an install (v1.30). Most versions change only the page: app.html, its script and its fonts, which is
 * everything in the APK's assets/. So once that version's APK is here and looked over (Update.check(): GitHub's sha256, this
 * package, this signing key), those files are taken out of it into a folder of the app's own and opened from there. Nothing goes
 * through Android's installer, so nothing is asked, scanned or stopped, and the app doesn't close.
 *
 * Only when this phone has the Android side the page was made for: assets/page.json says which version last changed it (native,
 * tools/native.py). Otherwise the version is installed, as before.
 *
 * What's logged stays where it is: Android's browser part keeps one storage for every page that comes from the phone itself.
 *
 * A page that doesn't start takes nobody down. It has to say that it's up (up()). When it hasn't twice in a row, or MainActivity has
 * waited long enough, the one before it opens again (back()).
 *
 * One version that doesn't start is left out, and the next one tried. When that doesn't start either, pages don't work here, and everything
 * is installed again as before (never). One that can't be taken out of its file (unfit) is installed too.
 *
 * In the preferences "page": on = the code of the page in use (0: the one the app was installed with), v = its version, up = it has
 * said it's up, tries = opened since without saying so, was and wasV = the one before, bad = the version that didn't start.
 */
final class Page {
    private static final String BUILT_IN = "file:///android_asset/index.html";
    private static final int NEW_TRIES = 2, OLD_TRIES = 4; // how often a page may be opened without a word from it

    private Page() { }

    private static SharedPreferences prefs(Context c) { return c.getSharedPreferences("page", Context.MODE_PRIVATE); }

    private static File root(Context c) { return new File(c.getNoBackupFilesDir(), "page"); }

    private static File dir(Context c, long code) { return new File(root(c), String.valueOf(code)); }

    /** The version that was installed, by Android. */
    private static PackageInfo built(Context c) {
        try {
            return c.getPackageManager().getPackageInfo(c.getPackageName(), 0);
        } catch (Exception e) {
            return new PackageInfo();
        }
    }

    private static boolean whole(Context c, long code) { return new File(dir(c, code), "whole").isFile() && new File(dir(c, code), "index.html").length() > 0; }

    /** The page in use, by its code; 0 is the one that came with the install, which wins as soon as it's the newer one. */
    static long on(Context c) {
        long on = prefs(c).getLong("on", 0);
        return on > built(c).getLongVersionCode() && whole(c, on) ? on : 0;
    }

    static long code(Context c) { return Math.max(on(c), built(c).getLongVersionCode()); }

    static String version(Context c) {
        String v = on(c) == 0 ? built(c).versionName : prefs(c).getString("v", "");
        return v == null ? "" : v;
    }

    /** One of the page's own files, from wherever the page is. */
    static InputStream file(Context c, String name) throws IOException {
        long on = on(c);
        return on == 0 ? c.getAssets().open(name) : new FileInputStream(new File(dir(c, on), name));
    }

    private static String url(Context c, long on) { return on == 0 ? BUILT_IN : Uri.fromFile(new File(dir(c, on), "index.html")).toString(); }

    // ---------- opening ----------

    /** What to open now. One that never said it's up isn't tried for ever. */
    static synchronized String open(Context c) {
        SharedPreferences p = prefs(c);
        long on = on(c);
        if (on != 0 && p.getInt("tries", 0) >= (p.getBoolean("up", false) ? OLD_TRIES : NEW_TRIES)) on = back(c);
        if (on != 0) p.edit().putInt("tries", p.getInt("tries", 0) + 1).commit();
        else if (p.getLong("on", 0) != 0) { p.edit().remove("on").remove("v").remove("was").remove("wasV").remove("up").remove("tries").commit(); clean(c); } // an install has taken its place
        return url(c, on);
    }

    /** The page is there and running. */
    static synchronized void up(Context c, long code) {
        SharedPreferences p = prefs(c);
        if (code != 0 && code == on(c) && (!p.getBoolean("up", false) || p.getInt("tries", 0) > 0)) p.edit().putBoolean("up", true).putInt("tries", 0).remove("bads").commit();
    }

    static boolean isUp(Context c) { return on(c) == 0 || prefs(c).getBoolean("up", false) && prefs(c).getInt("tries", 0) == 0; }

    static boolean wasUp(Context c) { return prefs(c).getBoolean("up", false); }

    /** Left before it could say anything: that isn't its fault. */
    static synchronized void early(Context c) {
        SharedPreferences p = prefs(c);
        int n = p.getInt("tries", 0);
        if (n > 0) p.edit().putInt("tries", n - 1).commit();
    }

    /** It does count after all. */
    static synchronized void late(Context c) { prefs(c).edit().putInt("tries", prefs(c).getInt("tries", 0) + 1).commit(); }

    /** The one before it again, for good. That version is known about once more, but left out. */
    static synchronized long back(Context c) {
        SharedPreferences p = prefs(c);
        String v = p.getString("v", "");
        long was = p.getLong("was", 0);
        if (was != 0 && (was <= built(c).getLongVersionCode() || !whole(c, was))) was = 0;
        p.edit().putLong("on", was).putString("v", was == 0 ? "" : p.getString("wasV", "")).putBoolean("up", true).putInt("tries", 0).putString("bad", v).putInt("bads", p.getInt("bads", 0) + 1).remove("was").remove("wasV").commit();
        Update.again(c, version(c), p.getString("rel", ""));
        clean(c);
        return was;
    }

    /** Didn't start here, so it isn't offered. Unless pages never work here: then it's the install that may. */
    static boolean bad(Context c, String v) { return !v.isEmpty() && v.equals(prefs(c).getString("bad", "")) && !never(c); }

    private static boolean never(Context c) { return prefs(c).getInt("bads", 0) > 1; }

    /** This version can't be taken in as a page here: it's to be installed. */
    static void unfit(Context c, String v) { prefs(c).edit().putString("unfit", v).commit(); }

    /** Who signed it. Android 11 only says so when it's asked the old way. */
    private static Signature[] signers(PackageInfo i) { return i == null ? null : i.signingInfo != null ? i.signingInfo.getApkContentsSigners() : i.signatures; }

    // ---------- taking one in ----------

    /** Can this APK go in as a page alone? */
    static boolean fits(Context c, File apk) {
        if (apk == null) return false;
        try (ZipFile z = new ZipFile(apk)) {
            JSONObject o = about(z);
            return o != null && o.optLong("code") > code(c) && o.optLong("native", Long.MAX_VALUE) <= built(c).getLongVersionCode() && !never(c) && !bad(c, o.optString("v")) && !o.optString("v").equals(prefs(c).getString("unfit", ""));
        } catch (Exception e) {
            return false;
        }
    }

    private static JSONObject about(ZipFile z) throws Exception {
        ZipEntry e = z.getEntry("assets/page.json");
        if (e == null || e.getSize() > 4096) return null; // from before v1.30
        try (InputStream in = z.getInputStream(e)) {
            ByteArrayOutputStream all = new ByteArrayOutputStream();
            byte[] b = new byte[4096];
            for (int n; (n = in.read(b)) > 0; ) all.write(b, 0, n);
            return new JSONObject(new String(all.toByteArray(), StandardCharsets.UTF_8));
        }
    }

    /** Takes the page out of a looked-over APK and makes it the one that opens from now on. Whole, or not at all. */
    static synchronized void take(Context c, File apk, String rel) throws Exception {
        if (!fits(c, apk)) throw new IOException("not a page for this phone");
        // Android checks an APK's signature as it installs it. Here nobody does it after us, so it has to be there and be ours
        PackageManager pm = c.getPackageManager();
        int ask = PackageManager.GET_SIGNING_CERTIFICATES | PackageManager.GET_SIGNATURES;
        PackageInfo next = pm.getPackageArchiveInfo(apk.getPath(), ask), now = pm.getPackageInfo(c.getPackageName(), ask);
        Signature[] a = signers(next), b = signers(now);
        if (a == null || b == null || a.length == 0 || !Arrays.equals(a, b) || !c.getPackageName().equals(next.packageName)) throw new Update.Stopped("file");
        JSONObject o;
        long code;
        File to, tmp;
        try (ZipFile z = new ZipFile(apk)) {
            o = about(z);
            code = o.optLong("code");
            if (code != next.getLongVersionCode()) throw new Update.Stopped("file");
            to = dir(c, code);
            tmp = new File(root(c), code + ".new");
            wipe(tmp);
            for (Enumeration<? extends ZipEntry> l = z.entries(); l.hasMoreElements(); ) {
                ZipEntry e = l.nextElement();
                if (e.isDirectory() || !e.getName().startsWith("assets/")) continue;
                File f = new File(tmp, e.getName().substring(7));
                if (!f.getCanonicalPath().startsWith(tmp.getCanonicalPath() + File.separator)) throw new Update.Stopped("file");
                f.getParentFile().mkdirs();
                try (InputStream in = z.getInputStream(e); FileOutputStream out = new FileOutputStream(f)) {
                    byte[] x = new byte[65536];
                    for (int n; (n = in.read(x)) > 0; ) out.write(x, 0, n);
                    out.getFD().sync(); // it opens from here from now on, even if the phone goes out the next moment
                }
            }
        }
        if (new File(tmp, "index.html").length() == 0 || new File(tmp, "app.js").length() == 0) throw new Update.Stopped("file");
        try (FileOutputStream out = new FileOutputStream(new File(tmp, "whole"))) { out.write('1'); out.getFD().sync(); }
        wipe(to);
        if (!tmp.renameTo(to)) throw new IOException("rename");
        SharedPreferences p = prefs(c);
        long was = on(c);
        if (!p.edit().putLong("was", was).putString("wasV", was == 0 ? "" : p.getString("v", "")).putLong("on", code).putString("v", o.optString("v")).putString("rel", rel).putBoolean("up", false).putInt("tries", 0).commit()) throw new IOException("ENOSPC");
        clean(c);
    }

    /** Everything but the page in use and the one before it. */
    private static void clean(Context c) {
        SharedPreferences p = prefs(c);
        File[] l = root(c).listFiles();
        for (File f : l == null ? new File[0] : l) if (!f.getName().equals(String.valueOf(p.getLong("on", 0))) && !f.getName().equals(String.valueOf(p.getLong("was", 0)))) wipe(f);
    }

    private static void wipe(File f) {
        File[] l = f.listFiles();
        for (File x : l == null ? new File[0] : l) wipe(x);
        f.delete();
    }
}
