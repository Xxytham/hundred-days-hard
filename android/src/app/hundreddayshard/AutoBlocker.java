package app.hundreddayshard;

import android.app.Activity;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.widget.Toast;

import org.json.JSONObject;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Samsung's Auto Blocker stops installs and updates from anywhere but the app stores, this app's own included. No app may
 * switch it off, so this only says whether it's on and opens its screen. Samsung documents neither: the switch is looked
 * for by name among the phone's settings, and the screen among the ones Auto Blocker has. Not found = -1, and Security
 * and privacy opens instead, where Auto Blocker is one of the rows.
 */
final class AutoBlocker {
    private static final String PKG = "com.samsung.android.rampart"; // needs its line under <queries> in the manifest
    private static final String[] ACTIONS = { "com.android.settings.action.IA_SETTINGS", "com.android.settings.action.EXTRA_SETTINGS",
            "com.android.settings.action.SETTINGS", Intent.ACTION_APPLICATION_PREFERENCES, Intent.ACTION_MAIN, Intent.ACTION_VIEW };

    private AutoBlocker() { }

    /** {"here": is it on this phone, "on": 1 on, 0 off, -1 can't tell, "pause": it can be turned off for 30 minutes} */
    static String state(Context c) {
        JSONObject o = new JSONObject();
        try {
            boolean here = here(c);
            o.put("here", here);
            if (here) {
                o.put("on", read(switches(c)));
                o.put("pause", oneUi() >= 170500); // One UI 8.5
            }
        } catch (Exception ignored) { }
        return o.toString();
    }

    private static boolean here(Context c) {
        try {
            return c.getPackageManager().getApplicationInfo(PKG, 0).enabled;
        } catch (Exception e) {
            return false;
        }
    }

    /** One UI's version, 80500 for 8.5 with Samsung's 90000 on top; 0 when there's none. */
    private static int oneUi() {
        try {
            return Build.VERSION.class.getDeclaredField("SEM_PLATFORM_INT").getInt(null);
        } catch (Throwable t) {
            return 0;
        }
    }

    /** Every setting named after Auto Blocker that an app is allowed to read. */
    private static Map<String, String> switches(Context c) {
        Map<String, String> found = new HashMap<>();
        for (Uri u : new Uri[] { Settings.Secure.CONTENT_URI, Settings.Global.CONTENT_URI, Settings.System.CONTENT_URI }) {
            try (Cursor q = c.getContentResolver().query(u, new String[] { "name", "value" }, null, null, null)) {
                while (q != null && q.moveToNext()) {
                    String k = q.getString(0);
                    if (k != null && ours(k)) found.put(k, q.getString(1));
                }
            } catch (Exception ignored) { }
        }
        return found;
    }

    static boolean ours(String key) {
        String k = key.toLowerCase(Locale.ROOT);
        return k.contains("rampart") || k.contains("auto_blocker") || k.contains("autoblocker");
    }

    /** 1 on, 0 off, -1 can't tell. Only the main switch counts: the others stay as they were while it's off. */
    static int read(Map<String, String> found) {
        int plain = -1;
        for (Map.Entry<String, String> e : found.entrySet()) {
            String k = e.getKey().toLowerCase(Locale.ROOT), v = e.getValue();
            if (!"0".equals(v) && !"1".equals(v)) continue;
            if (k.contains("main")) return Integer.parseInt(v);
            if (k.matches("(.*_)?(rampart|auto_?blocker)(_(enabled|switch|on|state|status))?")) plain = Integer.parseInt(v);
        }
        return plain;
    }

    /** Opens Auto Blocker, or Security and privacy when its own screen can't be opened. */
    static void open(Activity a) {
        for (ComponentName n : screens(a)) {
            for (String action : ACTIONS) {
                try {
                    a.startActivity(new Intent(action).setComponent(n));
                    return;
                } catch (SecurityException e) {
                    break; // not for other apps
                } catch (Exception ignored) { } // it doesn't answer to that one: the next
            }
        }
        for (String s : new String[] { Settings.ACTION_SECURITY_SETTINGS, Settings.ACTION_SETTINGS }) {
            try {
                a.startActivity(new Intent(s));
                Toast.makeText(a, s.equals(Settings.ACTION_SETTINGS) ? "Security and privacy, then Auto Blocker" : "Tap Auto Blocker", Toast.LENGTH_LONG).show();
                return;
            } catch (Exception ignored) { }
        }
    }

    /** Auto Blocker's own screens that another app may open, the likeliest first. */
    private static List<ComponentName> screens(Context c) {
        PackageManager pm = c.getPackageManager();
        Map<String, Integer> score = new HashMap<>();
        try {
            ActivityInfo[] all = pm.getPackageInfo(PKG, PackageManager.GET_ACTIVITIES).activities;
            if (all != null) for (ActivityInfo i : all) {
                boolean may = i.exported && (i.permission == null || c.checkSelfPermission(i.permission) == PackageManager.PERMISSION_GRANTED);
                int s = score(i.name);
                if (may && s >= 0) score.put(i.name, s);
            }
            // The ones Settings and the launcher are offered are what a person would open
            for (String action : ACTIONS) for (ResolveInfo r : pm.queryIntentActivities(new Intent(action).setPackage(PKG), 0)) {
                Integer s = score.get(r.activityInfo.name);
                if (s != null) score.put(r.activityInfo.name, s + 3);
            }
        } catch (Exception ignored) { }
        List<String> names = new ArrayList<>();
        for (Map.Entry<String, Integer> e : score.entrySet()) if (e.getValue() > 0) names.add(e.getKey());
        names.sort((x, y) -> score.get(y) - score.get(x) != 0 ? score.get(y) - score.get(x) : x.compareTo(y));
        List<ComponentName> out = new ArrayList<>();
        for (String n : names) out.add(new ComponentName(PKG, n));
        return out;
    }

    /** How much a screen's name sounds like the one with the switch; -1 = surely another one. */
    static int score(String name) {
        String n = name.substring(name.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT);
        if (n.matches(".*(developer|dialog|popup|noti|setup|suw|intro|onboard|guide|help|terms|legal|permission|transparent|trampoline|test|blocked|blockapp|warning|alert|history|detail|about|appinfo|image|usb|message|restrict|maximum|widget|shortcut).*")) return -1;
        return (n.contains("main") ? 4 : 0) + (n.contains("setting") ? 3 : 0) + (n.contains("autoblocker") || n.contains("rampart") ? 2 : 0) + (n.contains("home") || n.contains("dashboard") ? 2 : 0);
    }
}
