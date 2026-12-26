package app.hundreddayshard;

import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.widget.RemoteViews;

import java.util.List;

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

    static void size(RemoteViews v, int id, float dp) { v.setTextViewTextSize(id, android.util.TypedValue.COMPLEX_UNIT_DIP, dp); }

    /** The list of what's left, into a layout's R.id.rows: up to max lines; when there are more, the last one says how many. */
    static void list(Context c, RemoteViews v, List<Left.Row> rows, int max, Art.Look k, boolean widget, boolean boxes) {
        float dp = widget ? Widget.type(c) : 0; // a widget can't grow with very large text, so its own grows a little and stops
        v.removeAllViews(R.id.rows);
        if (rows.isEmpty() || max < 1) return;
        int show = rows.size() <= max ? rows.size() : Math.max(1, max - 1);
        for (int i = 0; i < show; i++) {
            Left.Row r = rows.get(i);
            RemoteViews x = new RemoteViews(c.getPackageName(), R.layout.row);
            if (boxes) x.setImageViewBitmap(R.id.r_box, Art.box(c, r, k, 20));
            else x.setViewVisibility(R.id.r_box, android.view.View.GONE);
            x.setTextViewText(R.id.r_name, r.name);
            x.setTextViewText(R.id.r_togo, r.done ? "" : r.togo);
            if (widget) { x.setTextColor(R.id.r_name, r.done ? k.dim : k.ink); x.setTextColor(R.id.r_togo, k.ink); size(x, R.id.r_name, 14 * dp); size(x, R.id.r_togo, 13 * dp); }
            if (r.tick && boxes) {
                x.setOnClickPendingIntent(R.id.r_root, tap(c, r.id));
                x.setContentDescription(R.id.r_root, r.name + (r.done ? ", ticked. Tap to take it back" : ". Tap to tick"));
            }
            v.addView(R.id.rows, x);
        }
        if (show < rows.size()) {
            RemoteViews x = new RemoteViews(c.getPackageName(), R.layout.row);
            x.setTextViewText(R.id.r_name, rows.size() - show + " more");
            if (!boxes) x.setViewVisibility(R.id.r_box, android.view.View.GONE);
            x.setTextColor(R.id.r_name, k.dim);
            if (widget) size(x, R.id.r_name, 14 * dp);
            v.addView(R.id.rows, x);
        }
    }
}
