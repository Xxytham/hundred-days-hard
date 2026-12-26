package app.hundreddayshard;

import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;

import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * About once an hour, reads today's numbers from Samsung Health (Health Connect) while the app is closed, so the
 * widget stays current and goal notifications can go out. It reads only what those use. Needs Health Connect's "background" permission on Android 15+.
 * It also asks the leaderboard for news, and draws the widget once at the end.
 */
public class SyncJob extends JobService {
    private static final int ID = 100;
    private static final ExecutorService IO = Executors.newSingleThreadExecutor();

    /** Is there anything to do while the app is closed? Not without shared health data, the leaderboard or a widget. */
    private static boolean needed(Context c) {
        return HealthReader.inBackground(c) || !Board.read(c).optString("id").isEmpty() || Widget.on(c);
    }

    /** Starts the hourly job, or stops it when there's nothing for it to do. Called whenever that may have changed. */
    static void schedule(Context c) {
        JobScheduler js = c.getSystemService(JobScheduler.class);
        if (js == null) return;
        boolean needed = needed(c);
        if (needed == (js.getPendingJob(ID) != null)) return;
        if (!needed) { js.cancel(ID); return; }
        js.schedule(new JobInfo.Builder(ID, new ComponentName(c, SyncJob.class))
                .setPeriodic(60 * 60 * 1000L, 20 * 60 * 1000L)
                .setPersisted(true)
                .build());
    }

    @Override
    public boolean onStartJob(JobParameters params) {
        if (HealthReader.inBackground(this)) {
            String today = Today.today();
            try {
                HealthReader.read(this, today, today, HealthReader.WIDGET, IO, json -> { // just calories, protein, steps and sleep
                    Today.fromHealth(this, json);
                    finish(params);
                });
                return true;
            } catch (Throwable ignored) { } // Health Connect missing
        }
        IO.execute(() -> finish(params));
        return true;
    }

    private void finish(JobParameters params) {
        try {
            Board.check(this); // the leaderboard's own news; its own short timeouts
            Widget.refresh(this);
        } catch (Throwable ignored) {
        } finally {
            jobFinished(params, false);
        }
    }

    @Override
    public boolean onStopJob(JobParameters params) {
        return true;
    }
}
