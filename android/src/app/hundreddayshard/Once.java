package app.hundreddayshard;

import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * How far, how many steps and how much was burned during one workout, when more than one thing was measuring (v1.35.1). A watch writes
 * down the whole walk, the phone in your pocket counts it minute by minute, another app does too, and adding all of that up made nearly
 * twice the miles. Plain Java: bench/tests/once.mjs runs it.
 */
final class Once {
    private Once() { }

    /** One record: from when to when (ms), how much, the app that wrote it and the device it was measured with. */
    static final class Rec {
        final long from, to;
        final double v;
        final String app, device;

        Rec(long from, long to, double v, String app, String device) { this.from = from; this.to = to; this.v = v; this.app = app; this.device = device; }
    }

    /**
     * What counts for the workout from..to that `app` wrote down. What the same app says about all of it comes first: that's the number
     * it shows itself. Else what it measured bit by bit, else the same from any other app: always one device's, and no minute twice.
     */
    static double of(List<Rec> all, long from, long to, String app) {
        double whole = 0, most = 0, other = 0;
        Map<String, List<Rec>> by = new HashMap<>();
        for (Rec r : all) {
            if (!(r.v > 0)) continue;
            boolean own = r.app.equals(app);
            if (own && r.to - r.from >= (to - from) * 0.9) whole = Math.max(whole, r.v);
            by.computeIfAbsent((own ? "+" : "-") + r.app + "\n" + r.device, k -> new ArrayList<>()).add(r);
        }
        if (whole > 0) return whole;
        for (Map.Entry<String, List<Rec>> e : by.entrySet()) {
            double v = lane(e.getValue());
            if (e.getKey().charAt(0) == '+') most = Math.max(most, v); else other = Math.max(other, v);
        }
        return most > 0 ? most : other;
    }

    /** Two rows of records over the same minutes (the whole walk, and its minutes) are told apart: each goes after the one that ended last before it. The fuller row counts. */
    private static double lane(List<Rec> l) {
        Collections.sort(l, (a, b) -> a.from != b.from ? Long.compare(a.from, b.from) : Long.compare(b.to, a.to));
        List<long[]> ends = new ArrayList<>();
        List<double[]> sums = new ArrayList<>();
        for (Rec r : l) {
            int at = -1;
            for (int i = 0; i < ends.size(); i++) if (ends.get(i)[0] <= r.from + 1000 && (at < 0 || ends.get(i)[0] > ends.get(at)[0])) at = i; // a second of overlap is only rounding
            if (at < 0) { at = ends.size(); ends.add(new long[1]); sums.add(new double[1]); }
            ends.get(at)[0] = Math.max(ends.get(at)[0], r.to);
            sums.get(at)[0] += r.v;
        }
        double m = 0;
        for (double[] s : sums) m = Math.max(m, s[0]);
        return m;
    }
}
