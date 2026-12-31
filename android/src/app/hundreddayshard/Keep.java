package app.hundreddayshard;

import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.content.pm.ProviderInfo;
import android.net.Uri;
import android.provider.MediaStore;

import org.json.JSONObject;

import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/**
 * Copies of the backup kept besides the usual one (v1.32): everything from right before a restore, in the same folder; and one
 * wherever the owner picked in Android's own window (Drive, usually), written again while the app is used, every few hours at most.
 */
class Keep {
    private static final String BEFORE = "100-days-hard-before-restore.json", NAME = "100-days-hard-backup.json";
    private static final long EVERY = 6 * 3600000L;

    private static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences("app", Context.MODE_PRIVATE);
    }

    /** Everything the page has, right before a restore, beside the usual backup. */
    static boolean before(Context c, String json) {
        byte[] b = json.getBytes(StandardCharsets.UTF_8);
        SharedPreferences p = prefs(c);
        String was = p.getString("beforeRestoreUri", null);
        if (was != null && write(c, Uri.parse(was), b)) return true;
        for (String name : new String[] {BEFORE, BEFORE.replace(".json", "-" + System.currentTimeMillis() / 1000 + ".json")}) { // the usual name can be taken by one that's gone (see Update)
            try {
                ContentValues v = new ContentValues();
                v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
                v.put(MediaStore.MediaColumns.MIME_TYPE, "application/json");
                v.put(MediaStore.MediaColumns.RELATIVE_PATH, MainActivity.BACKUP_DIR);
                Uri u = c.getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                if (u == null || !write(c, u, b)) continue;
                p.edit().putString("beforeRestoreUri", u.toString()).apply();
                return true;
            } catch (Exception ignored) { }
        }
        return false;
    }

    /** Written whole, and as long as it should be when read again. */
    private static boolean write(Context c, Uri u, byte[] b) {
        ContentResolver cr = c.getContentResolver();
        for (String mode : new String[] {"wt", "rwt"}) { // not every place knows both
            try (OutputStream o = cr.openOutputStream(u, mode)) {
                if (o == null) continue;
                o.write(b);
            } catch (Exception e) {
                continue;
            }
            try (InputStream in = cr.openInputStream(u)) {
                if (in == null) return true;
                long n = 0;
                byte[] buf = new byte[16384];
                for (int k; (k = in.read(buf)) > 0; ) n += k;
                return n == b.length;
            } catch (Exception e) {
                return true; // written, and only reading it needs a connection
            }
        }
        return false;
    }

    // ---------- where the owner picked ----------

    /** Android's own window for where a file goes: Drive is in its list. */
    static Intent pick() {
        return new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/json").putExtra(Intent.EXTRA_TITLE, NAME);
    }

    static boolean picked(Context c, Intent data) {
        try {
            Uri u = data.getData();
            c.getContentResolver().takePersistableUriPermission(u, Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
            off(c);
            prefs(c).edit().putString("keepUri", u.toString()).remove("keepAt").remove("keepErr").apply();
            return true;
        } catch (Exception e) { // a place that only lets a file be written once is no use
            return false;
        }
    }

    static void off(Context c) {
        String was = prefs(c).getString("keepUri", null);
        prefs(c).edit().remove("keepUri").remove("keepAt").remove("keepErr").apply();
        try {
            if (was != null) c.getContentResolver().releasePersistableUriPermission(Uri.parse(was), Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
        } catch (Exception ignored) { }
    }

    /** The newest backup, there too, if the last one is a few hours old. True when it tried. */
    static synchronized boolean again(Context c, String json) {
        SharedPreferences p = prefs(c);
        String to = p.getString("keepUri", null);
        long at = p.getLong("keepAt", 0), now = System.currentTimeMillis();
        if (to == null || (now - at < EVERY && now >= at)) return false;
        boolean ok = write(c, Uri.parse(to), json.getBytes(StandardCharsets.UTF_8));
        if (!to.equals(p.getString("keepUri", null))) return false; // switched off meanwhile
        if (ok) p.edit().putLong("keepAt", now).remove("keepErr").apply();
        else if (p.getLong("keepErr", 0) == 0) p.edit().putLong("keepErr", now).apply();
        return true;
    }

    /** { on, at: when it was last written there, err: since when it hasn't worked, where: what it's called, far: not on this phone } */
    static JSONObject info(Context c) {
        JSONObject o = new JSONObject();
        try {
            SharedPreferences p = prefs(c);
            String to = p.getString("keepUri", null);
            o.put("on", to != null);
            if (to == null) return o;
            o.put("at", p.getLong("keepAt", 0)).put("err", p.getLong("keepErr", 0));
            String who = Uri.parse(to).getAuthority();
            boolean here = who == null || who.startsWith("com.android.") || who.startsWith("media") || who.startsWith("com.google.android.documentsui");
            o.put("far", !here);
            if (!here) {
                PackageManager pm = c.getPackageManager();
                ProviderInfo i = pm.resolveContentProvider(who, 0);
                o.put("where", who.startsWith("com.google.android.apps.docs") ? "Drive" : i == null ? "" : String.valueOf(i.applicationInfo.loadLabel(pm)));
            }
        } catch (Exception ignored) { }
        return o;
    }
}
