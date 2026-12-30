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
 * It draws the widget once at the end.
 */
public class SyncJob extends JobService {
    private static final int ID = 100;
    private static final ExecutorService IO = Executors.newSingleThreadExecutor();

    /** Is there anything to do while the app is closed? Not without shared health data, a widget, the evening's reminder or a head to head. */
    private static boolean needed(Context c) {
        return HealthReader.inBackground(c) || Widget.on(c) || Today.read(c).optInt("eve", 0) > 0 || Duo.on(c);
    }

    /** Starts the hourly job, or stops it when there's nothing for it to do. Called whenever that may have changed. */
    static void schedule(Context c) {
        JobScheduler js = c.getSystemService(JobScheduler.class);
        if (js == null) return;
        boolean needed = needed(c);
        Alerts.since(c, needed);
        if (needed == (js.getPendingJob(ID) != null)) return;
        if (!needed) { js.cancel(ID); return; }
        js.schedule(new JobInfo.Builder(ID, new ComponentName(c, SyncJob.class))
                .setPeriodic(60 * 60 * 1000L, 20 * 60 * 1000L)
                .setPersisted(true)
                .build());
    }

    @Override
    public boolean onStartJob(JobParameters params) {
        Alerts.ran(this);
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
            Widget.refresh(this);
            Note.eveningAgain(this, false);
            Today.evening(this);
            Duo.check(this); // last: it goes to the server, and that can take a while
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
