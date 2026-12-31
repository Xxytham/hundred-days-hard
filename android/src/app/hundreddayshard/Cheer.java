package app.hundreddayshard;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Cheer, tapped under "Alex finished Pull day": written down first, on its way at once, and in the page's own cheers once it opens. */
public class Cheer extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent i) {
        String id = i.getStringExtra("id"), key = i.getStringExtra("key"), tag = i.getStringExtra("tag");
        if (id == null || key == null || !Duo.cheer(c, id, key)) return;
        Live.buzz(c, new long[] {0, 45}, new int[] {0, 255});
        Note.cheered(c, tag);
        PendingResult done = goAsync();
        new Thread(() -> { try { Duo.send(c, id); } finally { done.finish(); } }).start(); // no connection: with the next hourly check
    }
}
