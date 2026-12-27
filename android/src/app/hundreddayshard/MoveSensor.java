package app.hundreddayshard;

import android.app.Activity;
import android.content.Context;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.os.Handler;
import android.os.Looper;
import android.view.WindowManager;

/**
 * How the phone moves and which way is up, for counting squats, sit-ups and jumps while it's held to the chest. The page
 * does the counting (window.MOVE in app.html); this only passes readings on, 100 a second in bunches of about 70 ms, as
 * window.__move([t, gx, gy, gz, ax, ay, az, …]): ms, gravity, and movement without gravity (m/s², in the phone's axes).
 * Movement is the plain accelerometer minus gravity rather than Android's linear acceleration sensor, which is the same
 * sum by definition but which phone makers filter as they like. No permission: 100 a second is under Android's limit.
 */
final class MoveSensor implements SensorEventListener {
    private static final int EVERY_US = 10000; // a jump is timed to the hundredth
    private static final long BUNCH_MS = 70;

    private final Activity act;
    private final RepSensor.Out out;
    private final SensorManager sm;
    private final Handler h = new Handler(Looper.getMainLooper());
    private final StringBuilder sb = new StringBuilder(1024);
    private final float[] g = new float[3];
    private boolean on = false, ownGravity = false, hasGravity = false;
    private double base = 0, first = 0; // sensor time to the clock's, and when this bunch began

    MoveSensor(Activity act, RepSensor.Out out) {
        this.act = act;
        this.out = out;
        sm = (SensorManager) act.getSystemService(Context.SENSOR_SERVICE);
    }

    static boolean has(Context c) {
        SensorManager m = (SensorManager) c.getSystemService(Context.SENSOR_SERVICE);
        return m != null && m.getDefaultSensor(Sensor.TYPE_ACCELEROMETER) != null;
    }

    void start() {
        stop();
        if (sm == null) return;
        Sensor acc = sm.getDefaultSensor(Sensor.TYPE_ACCELEROMETER), grav = sm.getDefaultSensor(Sensor.TYPE_GRAVITY);
        if (acc == null) return;
        on = true;
        sb.setLength(0); base = 0; hasGravity = false;
        ownGravity = grav == null || !sm.registerListener(this, grav, EVERY_US, 0, h);
        sm.registerListener(this, acc, EVERY_US, 0, h);
        act.getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    }

    void stop() {
        if (!on) return;
        on = false;
        sm.unregisterListener(this);
        act.getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    }

    @Override
    public void onSensorChanged(SensorEvent e) {
        if (!on) return;
        final float x = e.values[0], y = e.values[1], z = e.values[2];
        if (e.sensor.getType() == Sensor.TYPE_GRAVITY) {
            g[0] = x; g[1] = y; g[2] = z; hasGravity = true;
            return;
        }
        if (ownGravity) { // no gyroscope: the slow part of the accelerometer is gravity
            float k = hasGravity ? 0.04f : 1f;
            g[0] += (x - g[0]) * k; g[1] += (y - g[1]) * k; g[2] += (z - g[2]) * k;
            hasGravity = true;
        }
        if (!hasGravity) return;
        double ms = e.timestamp / 1e6;
        if (base == 0) base = System.currentTimeMillis() - ms;
        double t = base + ms;
        if (sb.length() == 0) { sb.append("window.__move&&window.__move(["); first = t; } else sb.append(',');
        sb.append(Math.round(t * 10) / 10.0);
        put(g[0]); put(g[1]); put(g[2]); put(x - g[0]); put(y - g[1]); put(z - g[2]);
        if (t - first < BUNCH_MS) return;
        out.js(sb.append("])").toString());
        sb.setLength(0);
    }

    private void put(float v) { sb.append(',').append(Math.round(v * 10000f) / 10000f); }

    @Override
    public void onAccuracyChanged(Sensor s, int accuracy) { }
}
