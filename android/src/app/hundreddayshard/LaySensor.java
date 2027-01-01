package app.hundreddayshard;

import android.content.Context;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;

import java.util.Locale;

/**
 * Is the phone lying on the bench, or in a hand? While a workout's log is up the page is told what the accelerometer
 * feels, about 15 times a second and four times at once, as window.__lay([t, x, y, z, t, ...]) (ms on the phone's own
 * clock, m/s²); it decides by itself (laySense() in app.html). Nothing else changes: the screen may go dark as usual.
 */
final class LaySensor implements SensorEventListener {
    interface Out { void js(String code); }

    private final SensorManager sm;
    private final Out out;
    private final Handler h = new Handler(Looper.getMainLooper());
    private final StringBuilder some = new StringBuilder();
    private int n = 0;
    private long last = 0;
    private boolean on = false;

    LaySensor(Context c, Out out) {
        sm = (SensorManager) c.getSystemService(Context.SENSOR_SERVICE);
        this.out = out;
    }

    void start() {
        stop();
        Sensor s = sm == null ? null : sm.getDefaultSensor(Sensor.TYPE_ACCELEROMETER);
        if (s == null) return;
        on = true;
        sm.registerListener(this, s, 62000, h);
    }

    void stop() {
        if (!on) return;
        on = false;
        sm.unregisterListener(this);
        some.setLength(0);
        n = 0;
    }

    @Override
    public void onSensorChanged(SensorEvent e) {
        if (!on) return;
        long now = SystemClock.elapsedRealtime();
        if (now - last < 45) return; // some phones send more than they're asked for
        last = now;
        some.append(n++ == 0 ? "" : ",").append(String.format(Locale.US, "%d,%.3f,%.3f,%.3f", now, e.values[0], e.values[1], e.values[2]));
        if (n < 4) return;
        out.js("window.__lay&&window.__lay([" + some + "])");
        some.setLength(0);
        n = 0;
    }

    @Override
    public void onAccuracyChanged(Sensor s, int accuracy) { }
}
