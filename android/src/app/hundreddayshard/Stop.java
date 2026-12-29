package app.hundreddayshard;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInstaller;
import android.net.Uri;
import android.os.Build;
import android.os.UserManager;
import android.provider.Settings;
import android.widget.Toast;

import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * What can stop an update, how it's put right, and the screen for that (v1.19). The words are here once, for the note on Now,
 * the notification and the line that goes along to the other screen.
 */
final class Stop {
    private Stop() { }

    /**
     * Who it was, as far as the phone tells: "allow" (installing isn't allowed to this app yet), "blocker" (Auto Blocker, and
     * only when Android names it), "maybe" (Auto Blocker, probably: it's here, and it reads as on or can't be read), "advanced"
     * (Android 16's Advanced Protection), "barred" (the phone allows no installs from outside the stores, and doesn't say who
     * wants that: Auto Blocker, a parent, a workplace), "protect" (Play Protect), "developer" (Google's check of who made it),
     * "room", "file" (damaged), "cancelled" (by the person) or "android" (nothing more is known).
     *
     * Someone's phone said Auto Blocker stopped it while it was off (v1.24), and there was no way on. So what the phone says for
     * certain comes first, and a guess is never put as a fact.
     */
    static String who(Context c, int status, String message, String other, boolean developer) {
        boolean advanced = advanced(c), barred = barred(c), can = c.getPackageManager().canRequestPackageInstalls();
        int blocker = blocker(c);
        String m = (message == null ? "" : message).trim(), o = other == null ? "" : other;
        Update.prefs(c).edit().putString("code", status + "-" + (can ? 1 : 0) + (barred ? 1 : 0) + (advanced ? 1 : 0) + (blocker == 1 ? "1" : blocker == 0 ? "0" : blocker == -1 ? "x" : "n")
                + (o.isEmpty() ? "" : " " + o) + (m.isEmpty() ? "" : " " + (m.length() > 70 ? m.substring(0, 70) : m))).apply(); // for Settings: what there was to go by
        return who(status, message, other, developer, blocker, advanced, barred, can);
    }

    /** Does the phone allow no installs from outside the stores at all? */
    private static boolean barred(Context c) {
        UserManager um = c.getSystemService(UserManager.class);
        return um != null && (um.hasUserRestriction(UserManager.DISALLOW_INSTALL_UNKNOWN_SOURCES) || um.hasUserRestriction(UserManager.DISALLOW_INSTALL_UNKNOWN_SOURCES_GLOBALLY)
                || um.hasUserRestriction(UserManager.DISALLOW_INSTALL_APPS));
    }

    /** Auto Blocker: 1 on, 0 off, -1 can't tell, -2 not on this phone. */
    private static int blocker(Context c) {
        try {
            JSONObject b = new JSONObject(AutoBlocker.state(c));
            return b.optBoolean("here") ? b.optInt("on", -1) : -2;
        } catch (Exception e) {
            return -2;
        }
    }

    /** The same from what's known alone. blocker: 1 on, 0 off, -1 can't tell, -2 not on this phone. */
    static String who(int status, String message, String other, boolean developer, int blocker, boolean advanced, boolean barred, boolean can) {
        String m = (message == null ? "" : message).toUpperCase(Locale.ROOT), o = other == null ? "" : other;
        if (developer) return "developer";
        if (status == PackageInstaller.STATUS_FAILURE_STORAGE || m.contains("INSUFFICIENT_STORAGE") || m.contains("ENOSPC") || m.contains("NOT ENOUGH SPACE")) return "room";
        if (o.contains("rampart")) return "blocker";
        if (m.contains("USER REJECTED") || m.contains("SESSION WAS ABANDONED")) return blocker == 1 ? "maybe" : "cancelled";
        if (o.equals("com.android.vending") || o.startsWith("com.google.android.gms") || m.contains("VERIFICATION_")) return "protect";
        if (status == PackageInstaller.STATUS_FAILURE_INVALID || status == PackageInstaller.STATUS_FAILURE_CONFLICT || status == PackageInstaller.STATUS_FAILURE_INCOMPATIBLE) return "file";
        if (advanced) return "advanced";
        if (barred) return "barred";
        if (!can) return "allow";
        return blocker == 1 || blocker == -1 ? "maybe" : "android";
    }

    /** Has it been put right since? Only where the phone can say. */
    static boolean fixed(Context c, String who) {
        if (who.isEmpty()) return true;
        if (who.equals("allow")) return c.getPackageManager().canRequestPackageInstalls();
        if (who.equals("barred")) return !barred(c);
        return (who.equals("blocker") || who.equals("maybe")) && blocker(c) == 0;
    }

    /** Advanced Protection, from Android 16: asked for by name, since this is built for Android 15. */
    private static boolean advanced(Context c) {
        if (Build.VERSION.SDK_INT < 36) return false;
        try {
            Object m = c.getSystemService("advanced_protection");
            return m != null && Boolean.TRUE.equals(m.getClass().getMethod("isAdvancedProtectionEnabled").invoke(m));
        } catch (Throwable t) {
            return false;
        }
    }

    /** {who, n: its name, t: what stopped it, s: what to do about it, b: its button, way: how to get there by hand}. No b = there's
     *  no screen for it. n goes after "stopped by" where there's little room; empty when it isn't a someone. */
    static JSONObject says(Context c, String who) {
        String n = "", t, s = "", b = "", way = "";
        boolean pause = false;
        try { pause = new JSONObject(AutoBlocker.state(c)).optBoolean("pause"); } catch (Exception ignored) { }
        String off = "Turn it off" + (pause ? " for 30 minutes" : "") + ", then come back";
        switch (who) {
            case "blocker": n = "Auto Blocker"; t = "Auto Blocker stopped the update"; s = off; b = "Open Auto Blocker"; way = "Settings, Security and privacy, Auto Blocker"; break;
            case "maybe": n = "Auto Blocker?"; t = "Auto Blocker may have stopped the update"; s = "If it's on, " + Character.toLowerCase(off.charAt(0)) + off.substring(1); b = "Open Auto Blocker"; way = "Settings, Security and privacy, Auto Blocker"; break;
            case "advanced": n = "Advanced Protection"; t = "Advanced Protection stopped the update"; s = "Turn it off, then come back"; b = "Open Advanced Protection"; way = "Settings, Security and privacy, Advanced Protection"; break;
            case "protect": n = "Play Protect"; t = "Play Protect stopped the update"; s = "Turn off scanning there, then come back"; b = "Open Play Protect"; way = "Play Store, your picture, Play Protect"; break;
            case "allow": t = "This app can't install updates yet"; s = "Switch it on, then come back"; b = "Open switch"; way = "Settings, Apps, 100 Days Hard, Install unknown apps"; break;
            case "barred": t = "Your phone blocks this update"; s = "Could be Auto Blocker, Advanced Protection or parental controls"; b = "Open switch"; way = "Settings, Apps, 100 Days Hard, Install unknown apps"; break;
            case "room": t = "No room for the update"; s = "Free up some space, then come back"; b = "Open storage"; way = "Settings, Storage"; break;
            case "developer": n = "Google's check"; t = "Google's developer check stopped the update"; s = "Allow unverified developers there, then come back"; b = "Open Developer options"; way = "Settings, Developer options"; break;
            case "file": t = "The download was damaged"; break;
            case "cancelled": // Auto Blocker can look just like it, on a phone that won't say whether it's on
                t = "Update cancelled";
                if (blocker(c) == -1) { s = "If Auto Blocker stopped it, " + Character.toLowerCase(off.charAt(0)) + off.substring(1); b = "Open Auto Blocker"; way = "Settings, Security and privacy, Auto Blocker"; }
                break;
            default: t = "Android wouldn't install the update";
        }
        try {
            return new JSONObject().put("who", who).put("n", n).put("t", t).put("s", s).put("b", b).put("way", way).put("code", Update.prefs(c).getString("code", ""));
        } catch (Exception e) {
            return new JSONObject();
        }
    }

    /** Opens the screen that puts it right, with what happened and what to do there. wide: the screen itself didn't open, so
     *  the nearest one that every phone has, and the way from there. False if nothing would open. */
    static boolean open(Activity a, String who, boolean wide) {
        JSONObject w = says(a, who);
        String line = w.optString("t") + ". " + w.optString("s");
        if (!wide && (who.equals("blocker") || who.equals("maybe") || who.equals("cancelled")) && AutoBlocker.open(a)) return say(a, line);
        List<Intent> tries = new ArrayList<>();
        if (!wide) switch (who) {
            case "protect": tries.add(new Intent("com.google.android.gms.settings.VERIFY_APPS_SETTINGS")); break;
            case "allow": case "barred": tries.add(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + a.getPackageName()))); break;
            case "advanced": tries.add(new Intent("android.settings.ADVANCED_PROTECTION_SETTINGS")); break;
            case "room": tries.add(new Intent("android.os.storage.action.MANAGE_STORAGE")); tries.add(new Intent(Settings.ACTION_INTERNAL_STORAGE_SETTINGS)); break;
            case "developer": tries.add(new Intent(Settings.ACTION_APPLICATION_DEVELOPMENT_SETTINGS)); break;
            default: break;
        }
        for (Intent i : tries) try { a.startActivity(i); return say(a, line); } catch (Exception ignored) { }
        // Not there on this phone: the nearest one, and the way on from it
        tries.clear();
        if (who.equals("protect")) { Intent i = a.getPackageManager().getLaunchIntentForPackage("com.android.vending"); if (i != null) tries.add(i); }
        if (who.equals("allow") || who.equals("barred")) tries.add(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + a.getPackageName())));
        if (!who.equals("room") && !who.equals("protect") && !who.equals("allow") && !who.equals("barred")) tries.add(new Intent(Settings.ACTION_SECURITY_SETTINGS));
        tries.add(new Intent(Settings.ACTION_SETTINGS));
        for (Intent i : tries) try { a.startActivity(i); return say(a, w.optString("t") + ". Go to " + w.optString("way")); } catch (Exception ignored) { }
        return false;
    }

    private static boolean say(Activity a, String line) {
        Toast.makeText(a.getApplicationContext(), line, Toast.LENGTH_LONG).show();
        return true;
    }
}
