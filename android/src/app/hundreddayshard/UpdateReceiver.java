package app.hundreddayshard;

import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentSender;
import android.content.pm.PackageInstaller;

/** How an install that was started with the app closed went; and, in the new version, that it's in. */
public class UpdateReceiver extends BroadcastReceiver {
    private static final String WENT = "app.hundreddayshard.UPDATE_WENT";

    static IntentSender sender(Context c) {
        return PendingIntent.getBroadcast(c, 12, new Intent(WENT).setClass(c, UpdateReceiver.class), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_MUTABLE).getIntentSender();
    }

    @Override
    public void onReceive(Context c, Intent i) {
        PendingResult later = goAsync(); // the news is read and the notification drawn off the main thread
        new Thread(() -> {
            try {
                if (Intent.ACTION_MY_PACKAGE_REPLACED.equals(i.getAction())) Update.replaced(c);
                else if (WENT.equals(i.getAction())) went(c, i);
            } catch (Throwable ignored) {
            } finally {
                later.finish();
            }
        }, "updated").start();
    }

    private static void went(Context c, Intent i) {
        int status = i.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
        if (status == PackageInstaller.STATUS_SUCCESS) return; // the new version says so itself
        if (status == PackageInstaller.STATUS_PENDING_USER_ACTION) { // Android wants a tap after all, and nobody is here to give it
            try { c.getPackageManager().getPackageInstaller().abandonSession(i.getIntExtra(PackageInstaller.EXTRA_SESSION_ID, 0)); } catch (Exception ignored) { }
            Update.stop(c, "ask", false);
            org.json.JSONObject r = Update.known(c);
            if (r != null && !MainActivity.visible) Note.update(c, r.optString("v"), r.optString("name"), r.optString("about"));
            return;
        }
        if (!Update.prefs(c).getString("stop", "").isEmpty() && Update.stopped(c) != null) return; // said already (a session put aside answers too)
        String who = who(c, i, status);
        if (who.equals("file") && Update.prefs(c).getInt("puts", 0) < Update.PUTS) { // nothing anyone can do about that one: another download, quietly
            java.io.File f = Update.ready(c);
            if (f != null) f.delete();
            Update.next(c);
            return;
        }
        Update.stop(c, who, true);
    }

    static String who(Context c, Intent i, int status) {
        return Stop.who(c, status, i.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE), i.getStringExtra(PackageInstaller.EXTRA_OTHER_PACKAGE_NAME),
                i.hasExtra("android.content.pm.extra.DEVELOPER_VERIFICATION_FAILURE_REASON"));
    }
}
