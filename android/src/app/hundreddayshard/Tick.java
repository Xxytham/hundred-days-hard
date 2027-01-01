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
        String id = i.getStringExtra("id");
        if (id == null || id.isEmpty()) return;
        Left.tap(c, id);
        Widget.refresh(c);
        Note.again(c);
    }

    private static PendingIntent tap(Context c, String id) {
        return PendingIntent.getBroadcast(c, 5, new Intent("tick:" + id, null, c, Tick.class).putExtra("id", id),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    /** A row that ticks its task when it's tapped (R.id.r_root). */
    static void on(Context c, RemoteViews x, Left.Row r) {
        x.setOnClickPendingIntent(R.id.r_root, tap(c, r.id));
        x.setContentDescription(R.id.r_root, r.name + (r.done ? ", ticked. Tap to take it back" : ". Tap to tick"));
    }

    static void size(RemoteViews v, int id, float dp) { v.setTextViewTextSize(id, android.util.TypedValue.COMPLEX_UNIT_DIP, dp); }
}
