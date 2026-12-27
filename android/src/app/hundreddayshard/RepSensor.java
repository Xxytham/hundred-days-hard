package app.hundreddayshard;

import android.app.Activity;
import android.content.Context;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.view.WindowManager;

import java.util.Locale;

/**
 * The push-up counter's eyes: the phone lies flat under the chest, so the proximity sensor says when the chest is right
 * over it, the light sensor says how much light the body blocks, and the accelerometer says whether the phone is lying
 * flat or has been picked up. No camera, no permission. The page does the counting (repSense() in app.html); this only
 * passes readings on, as window.__rep(near, lux, flat, at), the first three -1 when the phone has no such sensor. at is
 * when the reading was made (ms, the phone's own clock): the page can be busy for a moment, drawing a celebration, and
 * then gets several at once. Every change of near or flat goes out by itself, in order.
 */
final class RepSensor implements SensorEventListener {
    interface Out { void js(String code); }

    private final Activity act;
    private final Out out;
    private final SensorManager sm;
    private final Handler h = new Handler(Looper.getMainLooper());
    private boolean on = false;
    private int near = -1, flat = -1;
    private float lux = -1f, gx = 0f, gy = 0f, gz = 0f;
    private boolean primed = false;

    RepSensor(Activity act, Out out) {
        this.act = act;
        this.out = out;
        sm = (SensorManager) act.getSystemService(Context.SENSOR_SERVICE);
    }

    void start() {
        stop();
        on = true;
        near = flat = -1; lux = -1f; primed = false;
        if (sm != null) {
            listen(Sensor.TYPE_PROXIMITY, SensorManager.SENSOR_DELAY_GAME);
            listen(Sensor.TYPE_LIGHT, SensorManager.SENSOR_DELAY_GAME);
            listen(Sensor.TYPE_ACCELEROMETER, SensorManager.SENSOR_DELAY_UI);
        }
        // Stay lit, at a steady brightness: automatic brightness would dim the number each time the chest covers the sensor
        WindowManager.LayoutParams p = act.getWindow().getAttributes();
        p.screenBrightness = 0.7f;
        act.getWindow().setAttributes(p);
        act.getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        h.postDelayed(beat, 250);
    }

    void stop() {
        if (!on) return;
        on = false;
        h.removeCallbacks(beat);
        if (sm != null) sm.unregisterListener(this);
        WindowManager.LayoutParams p = act.getWindow().getAttributes();
        p.screenBrightness = WindowManager.LayoutParams.BRIGHTNESS_OVERRIDE_NONE;
        act.getWindow().setAttributes(p);
        act.getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    }

    private void listen(int type, int rate) {
        Sensor s = sm.getDefaultSensor(type);
        if (s != null) sm.registerListener(this, s, rate, h);
    }

    // Proximity and light only report changes, so the page also gets a steady beat
    private final Runnable beat = new Runnable() {
        @Override public void run() {
            if (!on) return;
            send(SystemClock.elapsedRealtime());
            h.postDelayed(this, 250);
        }
    };

    private void send(long at) {
        out.js(String.format(Locale.US, "window.__rep&&window.__rep(%d,%.1f,%d,%d)", near, lux, flat, at));
    }

    // When the sensor made it, or now if its clock isn't the one everything else goes by (some phones stamp differently)
    private static long when(SensorEvent e) {
        long now = SystemClock.elapsedRealtime(), t = e.timestamp / 1000000L;
        return t > now || now - t > 2000 ? now : t;
    }

    @Override
    public void onSensorChanged(SensorEvent e) {
        if (!on) return;
        switch (e.sensor.getType()) {
            case Sensor.TYPE_PROXIMITY: {
                int v = e.values[0] < Math.min(e.sensor.getMaximumRange(), 5f) ? 1 : 0;
                if (v != near) { near = v; send(when(e)); }
                break;
            }
            case Sensor.TYPE_LIGHT:
                lux = Math.max(0f, e.values[0]);
                send(when(e));
                break;
            case Sensor.TYPE_ACCELEROMETER: {
                // Gravity's direction, smoothed so a buzz or a bump on the floor doesn't read as being picked up
                float k = primed ? 0.2f : 1f;
                primed = true;
                gx += (e.values[0] - gx) * k; gy += (e.values[1] - gy) * k; gz += (e.values[2] - gz) * k;
                double g = Math.sqrt(gx * gx + gy * gy + gz * gz);
                int v = g > 1 && gz / g > (flat == 1 ? 0.90 : 0.95) ? 1 : 0; // screen up, within about 18 degrees; 25 to leave
                if (v != flat) { flat = v; send(when(e)); }
                break;
            }
            default:
        }
    }

    @Override
    public void onAccuracyChanged(Sensor s, int accuracy) { }
}
