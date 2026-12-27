package app.hundreddayshard;

import android.content.Context;
import android.os.Build;
import android.os.VibrationAttributes;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.VibratorManager;

import java.util.ArrayList;
import java.util.List;

/**
 * What the phone does in your hand. The page writes a score and this plays it the best way this phone's motor can.
 *
 * A score is steps with spaces between: a letter for what it is, how strong (1 to 100), and "@" how long to wait after the
 * step before (ms). "c60 l30@45" is a click, then 45 ms later a softer, duller tick.
 *   c click   t tick   l low tick   d thud   s spin   r quick rise   R slow rise   f quick fall
 *   h hum, with ":" how long (ms): "h40:280"      B a blast, by itself
 *
 * In the order they're tried:
 *   1. The maker's own effects (VibrationEffect.Composition), tuned for this very motor. One the phone doesn't have would
 *      silence the whole score, so each is asked for once and has a stand-in made of the others.
 *   2. For what lasts (h, B): a curve of strength and sharpness (Android 16's envelopes), where the motor can follow one.
 *   3. A strength for each millisecond. It starts and ends at nothing, which is what lets the motor brake.
 *   4. A phone that only knows on and off: short, or the system's own click.
 *
 * Android's touch feedback calls (performHapticFeedback) aren't used: Samsung's One UI leaves some of them out, the light
 * tick among them, and there the app felt like nothing.
 */
final class Feel {
    private Feel() { }

    private static final String KIND = "ctldsrRf";
    private static final int[] PRIM = { // the same order. Their numbers are part of Android's API; the last three came with Android 12
            VibrationEffect.Composition.PRIMITIVE_CLICK, VibrationEffect.Composition.PRIMITIVE_TICK, 8 /* LOW_TICK */, 2 /* THUD */, 3 /* SPIN */,
            VibrationEffect.Composition.PRIMITIVE_QUICK_RISE, VibrationEffect.Composition.PRIMITIVE_SLOW_RISE, VibrationEffect.Composition.PRIMITIVE_QUICK_FALL};
    // What stands in for one the phone doesn't have: letter, share of its strength in %, wait
    private static final String[] INSTEAD = {"", "", "t55@0", "c100@0 t60@12 t40@22", "t60@0 t45@45 t60@45", "t30@0 t50@35 t75@35", "t18@0 t28@70 t38@65 t50@60 t65@55 t82@50", "t85@0 t50@30 t25@40"};

    private static boolean asked, prims, curves, levels;
    private static boolean[] has = new boolean[8];

    private static final class Step { char k; float v; int ms; int gap; }

    static Vibrator motor(Context c) {
        return Build.VERSION.SDK_INT >= 31 ? ((VibratorManager) c.getSystemService(Context.VIBRATOR_MANAGER_SERVICE)).getDefaultVibrator() : (Vibrator) c.getSystemService(Context.VIBRATOR_SERVICE);
    }

    private static synchronized void ask(Vibrator v) {
        if (asked) return;
        asked = true;
        levels = v.hasAmplitudeControl();
        for (int i = 0; i < PRIM.length; i++) try { boolean[] b = v.arePrimitivesSupported(PRIM[i]); has[i] = b.length > 0 && b[0]; } catch (Throwable e) { has[i] = false; }
        prims = has[0] && has[1]; // a click and a tick are what everything else can be made of
        if (Build.VERSION.SDK_INT >= 36) try { curves = (Boolean) Vibrator.class.getMethod("areEnvelopeEffectsSupported").invoke(v); } catch (Throwable e) { curves = false; }
    }

    /** What this phone's motor can do, for a backup file: the only way to know from afar. */
    static String about(Context c) {
        try {
            Vibrator v = motor(c); ask(v); StringBuilder s = new StringBuilder();
            for (int i = 0; i < has.length; i++) if (has[i]) s.append(KIND.charAt(i));
            return Build.MANUFACTURER + " " + Build.MODEL + ", Android " + Build.VERSION.SDK_INT + ", own effects: " + (s.length() > 0 ? s : "none") + (levels ? ", strengths" : ", on and off") + (curves ? ", curves" : "")
                    + (Build.VERSION.SDK_INT >= 34 && !Float.isNaN(v.getResonantFrequency()) ? ", " + Math.round(v.getResonantFrequency()) + " Hz" : "");
        } catch (Throwable e) { return ""; }
    }

    static void stop(Context c) { try { motor(c).cancel(); } catch (Throwable ignored) { } }

    static void play(Context c, String score) {
        try {
            Vibrator v = motor(c);
            if (v == null || !v.hasVibrator()) return;
            ask(v);
            List<Step> s = read(score);
            if (s.isEmpty()) return;
            boolean lasts = false;
            for (Step x : s) if (x.k == 'h' || x.k == 'B') lasts = true;
            VibrationEffect e = null;
            if (!lasts && prims) e = own(s);
            if (e == null && lasts && curves) e = curve(s);
            if (e == null) e = levels ? wave(s) : plain(s);
            if (e == null) return;
            if (Build.VERSION.SDK_INT >= 33) v.vibrate(e, VibrationAttributes.createForUsage(VibrationAttributes.USAGE_TOUCH)); else v.vibrate(e);
        } catch (Throwable ignored) { } // a phone that can't: nothing is lost
    }

    private static List<Step> read(String score) {
        List<Step> l = new ArrayList<>();
        for (String t : (score == null ? "" : score).trim().split(" +")) {
            if (t.length() < 2 || (KIND + "hB").indexOf(t.charAt(0)) < 0 || l.size() >= 24) continue;
            int at = t.indexOf('@'), dur = t.indexOf(':');
            Step x = new Step();
            x.k = t.charAt(0);
            x.gap = at > 0 ? clamp(Integer.parseInt(t.substring(at + 1)), 0, 2000) : 0;
            x.ms = dur > 0 ? clamp(Integer.parseInt(t.substring(dur + 1, at > 0 ? at : t.length())), 20, 2000) : 0;
            x.v = clamp(Integer.parseInt(t.substring(1, dur > 0 ? dur : at > 0 ? at : t.length())), 1, 100) / 100f;
            l.add(x);
        }
        return l;
    }

    private static int clamp(int v, int a, int b) { return Math.max(a, Math.min(b, v)); }

    // 1. The maker's own
    private static VibrationEffect own(List<Step> s) {
        VibrationEffect.Composition o = VibrationEffect.startComposition();
        int n = 0;
        for (Step x : s) {
            int i = KIND.indexOf(x.k);
            if (has[i]) { if (n++ < 16) o.addPrimitive(PRIM[i], x.v, x.gap); continue; }
            int gap = x.gap;
            for (Step y : read(INSTEAD[i])) { if (n++ < 16) o.addPrimitive(PRIM[KIND.indexOf(y.k)], Math.max(0.01f, x.v * y.v), gap + y.gap); gap = 0; }
        }
        return o.compose();
    }

    // 2. A curve: how strong, and how sharp (0 = a dull rumble, 1 = a crisp buzz), at each corner. At most 16 corners, 20 ms or
    //    more apart, ending at nothing; a score too long for that is left to the next way
    private static VibrationEffect curve(List<Step> s) {
        List<float[]> p = new ArrayList<>();
        for (Step x : s) {
            if (x.gap >= 20 && !p.isEmpty()) p.add(new float[] {0, 0.3f, x.gap});
            switch (x.k) {
                case 'c': p.add(new float[] {x.v, 0.9f, 20}); p.add(new float[] {0, 0.9f, 20}); break;
                case 't': p.add(new float[] {x.v * 0.7f, 1, 20}); p.add(new float[] {0, 1, 20}); break;
                case 'l': p.add(new float[] {x.v * 0.45f, 0.5f, 20}); p.add(new float[] {0, 0.4f, 20}); break;
                case 'd': p.add(new float[] {x.v, 0.25f, 20}); p.add(new float[] {x.v * 0.5f, 0.1f, 60}); p.add(new float[] {0, 0, 70}); break;
                case 's': p.add(new float[] {x.v * 0.7f, 0.6f, 60}); p.add(new float[] {0, 0.2f, 70}); break;
                case 'r': p.add(new float[] {x.v, 0.7f, 150}); p.add(new float[] {0, 0.7f, 20}); break;
                case 'R': p.add(new float[] {x.v * 0.35f, 0.25f, 260}); p.add(new float[] {x.v, 0.8f, 240}); p.add(new float[] {0, 0.8f, 20}); break;
                case 'f': p.add(new float[] {x.v, 0.7f, 20}); p.add(new float[] {0, 0.1f, 90}); break;
                case 'h': p.add(new float[] {x.v * 0.8f, 0.55f, Math.max(20, x.ms / 5)}); p.add(new float[] {x.v, 0.8f, Math.max(20, x.ms * 3 / 5)}); p.add(new float[] {0, 0.5f, Math.max(20, x.ms / 5)}); break;
                default: // B: a crack, the weight of it, and it rolls away
                    p.add(new float[] {1, 0.9f, 20}); p.add(new float[] {1, 0.15f, 120}); p.add(new float[] {0.45f + 0.35f * x.v, 0.1f, (long) (160 + 160 * x.v)}); p.add(new float[] {0.2f + 0.15f * x.v, 0.05f, (long) (180 + 260 * x.v)}); p.add(new float[] {0, 0, 200});
            }
        }
        if (p.size() > 16) return null;
        try {
            Class<?> b = Class.forName("android.os.VibrationEffect$BasicEnvelopeBuilder");
            Object o = b.getConstructor().newInstance();
            b.getMethod("setInitialSharpness", float.class).invoke(o, p.get(0)[1]);
            java.lang.reflect.Method add = b.getMethod("addControlPoint", float.class, float.class, long.class);
            for (float[] q : p) add.invoke(o, q[0], q[1], (long) q[2]);
            return (VibrationEffect) b.getMethod("build").invoke(o);
        } catch (Throwable e) { return null; }
    }

    // 3. A strength (0 to 255) for each millisecond, then written as "this long, this strong"
    static int[] draw(List<Step> s) {
        int[] a = new int[6000];
        int at = 0, end = 0;
        for (Step x : s) {
            at += x.gap;
            int[] w = shape(x);
            for (int i = 0; i < w.length && at + i < a.length; i++) a[at + i] = Math.max(a[at + i], w[i]);
            at += w.length; end = Math.min(a.length, at);
        }
        return java.util.Arrays.copyOf(a, end);
    }

    private static int[] shape(Step x) {
        float v = 255 * x.v;
        switch (x.k) {
            case 'c': return flat(v, 16);
            case 't': return flat(v * 0.75f, 9);
            case 'l': return flat(v * 0.45f, 14);
            case 'd': { int[] a = new int[110]; for (int i = 0; i < 110; i++) a[i] = level(i < 34 ? v : v * 0.62f * (1 - (i - 34) / 76f)); return a; }
            case 's': { int[] a = new int[140]; for (int i = 0; i < 140; i++) a[i] = level(v * (0.25f + 0.5f * (float) Math.abs(Math.sin(i * Math.PI / 47)))); return a; }
            case 'r': return ramp(v, 150);
            case 'R': return ramp(v, 500);
            case 'f': { int[] a = new int[95]; for (int i = 0; i < 95; i++) a[i] = level(v * (1 - i / 95f) * (1 - i / 95f)); return a; }
            case 'h': { int[] a = new int[x.ms]; for (int i = 0; i < x.ms; i++) a[i] = level(v * Math.min(1, Math.min((i + 1) / 24f, (x.ms - i) / 40f)) * (0.75f + 0.25f * i / x.ms)); return a; }
            default: { // B
                int n = (int) (420 + 620 * x.v); int[] a = new int[n];
                for (int i = 0; i < n; i++) a[i] = level(i < 55 ? 255 : i < 75 ? 0 : i < 180 ? 235 : (90 + 110 * x.v) * (1 - (i - 180f) / (n - 180f)) * (0.8f + 0.2f * (float) Math.sin(i / 9f)));
                return a;
            }
        }
    }

    private static int level(float v) { return Math.max(0, Math.min(255, Math.round(v))); }
    private static int[] flat(float v, int ms) { int[] a = new int[ms]; java.util.Arrays.fill(a, level(v)); return a; }
    private static int[] ramp(float v, int ms) { int[] a = new int[ms]; for (int i = 0; i < ms; i++) { float k = (i + 1f) / ms; a[i] = level(v * k * k); } return a; }

    private static VibrationEffect wave(List<Step> s) {
        int[] a = draw(s);
        List<Long> t = new ArrayList<>(); List<Integer> l = new ArrayList<>();
        for (int i = 0; i < a.length; ) { // steps of 8 levels are finer than a hand can tell, and keep it short
            int q = a[i] == 0 ? 0 : Math.max(1, a[i] / 8 * 8), j = i;
            while (j < a.length && (a[j] == 0 ? 0 : Math.max(1, a[j] / 8 * 8)) == q) j++;
            t.add((long) (j - i)); l.add(Math.min(255, a[i] == 255 ? 255 : q)); i = j;
        }
        if (l.isEmpty()) return null;
        if (l.get(l.size() - 1) != 0) { t.add(12L); l.add(0); }
        long[] ts = new long[t.size()]; int[] ls = new int[l.size()]; boolean any = false;
        for (int i = 0; i < ts.length; i++) { ts[i] = t.get(i); ls[i] = l.get(i); any |= ls[i] > 0; }
        return any ? VibrationEffect.createWaveform(ts, ls, -1) : null;
    }

    // 4. On and off: how strong becomes how long
    private static VibrationEffect plain(List<Step> s) {
        if (s.size() == 1 && "ctl".indexOf(s.get(0).k) >= 0) return VibrationEffect.createPredefined(s.get(0).k == 'c' ? (s.get(0).v > 0.85f ? VibrationEffect.EFFECT_HEAVY_CLICK : VibrationEffect.EFFECT_CLICK) : VibrationEffect.EFFECT_TICK);
        long[] t = new long[s.size() * 2];
        for (int i = 0; i < s.size(); i++) {
            Step x = s.get(i);
            t[i * 2] = Math.max(i == 0 ? 0 : 30, x.gap);
            t[i * 2 + 1] = Math.max(6, Math.round((x.k == 'B' ? 420 : x.k == 'h' ? x.ms * 0.4f : x.k == 'd' ? 55 : x.k == 'R' ? 90 : x.k == 'c' ? 24 : 14) * x.v));
        }
        return VibrationEffect.createWaveform(t, -1);
    }
}
