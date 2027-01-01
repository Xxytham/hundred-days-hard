package app.hundreddayshard;

import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.widget.RemoteViews;

/** A task tapped in the widget or in a notification: ticks it (or takes the tick back) and draws both again. */
public class Tick extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent i) {
        String id = i.getStringExtra("id"), day = i.getStringExtra("day");
        if (id == null || id.isEmpty() || id.equals(last) && android.os.SystemClock.elapsedRealtime() - at < 600) return; // tapped twice in one go is once
        if (day == null || day.equals(Today.today())) Left.tap(c, id); // one that's still up after midnight is about the day before: nothing's ticked, and it goes
        Widget.refresh(c);
        Note.again(c);
        last = id;
        at = android.os.SystemClock.elapsedRealtime(); // from when it could be seen: the second of two quick taps waits until this one is through
    }

    private static String last = "";
    private static long at = 0;

    private static PendingIntent tap(Context c, String id) {
        String day = Today.today();
        return PendingIntent.getBroadcast(c, 5, new Intent("tick:" + day + ":" + id, null, c, Tick.class).putExtra("id", id).putExtra("day", day),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    /** A row that ticks its task when it's tapped (R.id.r_root). */
    static void on(Context c, RemoteViews x, Left.Row r) {
        x.setOnClickPendingIntent(R.id.r_root, tap(c, r.id));
        x.setContentDescription(R.id.r_root, r.name + (r.done ? ", ticked. Tap to take it back" : ". Tap to tick"));
    }

    static void size(RemoteViews v, int id, float dp) { v.setTextViewTextSize(id, android.util.TypedValue.COMPLEX_UNIT_DIP, dp); }
}
