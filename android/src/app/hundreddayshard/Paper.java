package app.hundreddayshard;

import android.content.Context;
import android.content.res.Configuration;
import android.graphics.Bitmap;
import android.graphics.BitmapShader;
import android.graphics.BlendMode;
import android.graphics.BlurMaskFilter;
import android.graphics.Canvas;
import android.graphics.LinearGradient;
import android.graphics.Matrix;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.PathMeasure;
import android.graphics.RadialGradient;
import android.graphics.Rect;
import android.graphics.RectF;
import android.graphics.Shader;
import android.graphics.Typeface;
import android.graphics.drawable.Icon;

import java.io.ByteArrayOutputStream;
import java.util.Random;

/**
 * The pictures in the notifications: things from the app's world, on real paper, lit from above. A goal is a number on a pad
 * with a tick in red marker; a finished day is its own sheet with the marker beside it; the evening is a torn-off slip with
 * what's left on it; an update is a fresh sheet with its name. Each carries its own paper, so it reads on whatever the phone
 * puts behind it. Everything here is measured in dp: the canvas is scaled to the phone.
 */
final class Paper {
    private static final int INK = 0xFF141414;

    private final Context c;
    private final float dp;
    private final boolean night, narrow; // narrow: a phone where the closed one has little room, so its picture is smaller
    private final int sheet, edge, dim, empty;
    private Bitmap bm;
    private Canvas cv;

    private Paper(Context c) {
        this.c = c;
        dp = c.getResources().getDisplayMetrics().density;
        night = (c.getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
        narrow = narrow(c);
        sheet = night ? 0xFFE4E0D7 : 0xFFFBFAF6; edge = night ? 0xFFA9A49A : 0xFFCFCCC4; dim = night ? 0xFF5A574F : 0xFF66645E; empty = night ? 0xFFC9C4B8 : 0xFFE4E2DC;
    }

    static boolean narrow(Context c) { return c.getResources().getConfiguration().screenWidthDp < 380; }

    private void open(float w, float h) {
        bm = Bitmap.createBitmap((int) Math.ceil(w * dp), (int) Math.ceil(h * dp), Bitmap.Config.ARGB_8888);
        bm.setDensity(c.getResources().getDisplayMetrics().densityDpi);
        cv = new Canvas(bm);
        cv.scale(dp, dp);
    }

    private static Paint fill(int color) { Paint p = new Paint(Paint.ANTI_ALIAS_FLAG); p.setColor(color); return p; }

    private static Paint fill(Shader s) { Paint p = new Paint(Paint.ANTI_ALIAS_FLAG); p.setShader(s); return p; }

    private static Shader down(float y0, float y1, int[] colors, float[] at) { return new LinearGradient(0, y0, 0, y1, colors, at, Shader.TileMode.CLAMP); }

    /** The picture as a file, a twentieth the size. */
    static Icon small(Bitmap b) {
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        b.compress(Bitmap.CompressFormat.WEBP_LOSSY, 94, o);
        byte[] f = o.toByteArray();
        return Icon.createWithData(f, 0, f.length);
    }

    // ---- Print ----

    private Paint bodoni(float zero, int color) { return Art.bodoni(c, zero, color); }

    private float width(Paint f, String t) { return f.measureText(t); }

    // ---- Paper ----

    private static Bitmap grain;

    /** The paper's fibres: a small tile of soft noise. */
    private static Bitmap grain() {
        if (grain != null) return grain;
        int n = 128;
        float[] a = new float[n * n], b = new float[n * n];
        Random r = new Random(34);
        for (int i = 0; i < a.length; i++) a[i] = r.nextFloat() - 0.5f;
        for (int y = 0; y < n; y++) for (int x = 0; x < n; x++) { // a little softer than plain noise, and it tiles
            float s = 0;
            for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) s += a[((y + j + n) % n) * n + (x + i + n) % n] * (i == 0 && j == 0 ? 4 : i == 0 || j == 0 ? 2 : 1);
            b[y * n + x] = s / 16;
        }
        int[] px = new int[n * n];
        for (int i = 0; i < px.length; i++) { int v = Math.min(26, Math.round(Math.abs(b[i]) * 64)); px[i] = v << 24 | (b[i] > 0 ? 0xFFFFFF : 0x3A3428); }
        return grain = Bitmap.createBitmap(px, n, n, Bitmap.Config.ARGB_8888);
    }

    /** Paper in the shape given: its shadow, its colour, the light falling off towards the bottom, the grain, and a fine edge. */
    private void paper(Path shape, float top, float bottom, float lift) {
        Paint s = fill(night ? 0xB0000000 : 0x3D000000);
        s.setMaskFilter(new BlurMaskFilter(1.6f * lift, BlurMaskFilter.Blur.NORMAL));
        cv.save(); cv.translate(0, 1.1f * lift); cv.drawPath(shape, s); cv.restore();
        s.setMaskFilter(new BlurMaskFilter(0.5f, BlurMaskFilter.Blur.NORMAL));
        s.setAlpha(night ? 120 : 70);
        cv.save(); cv.translate(0, 0.35f); cv.drawPath(shape, s); cv.restore();
        cv.drawPath(shape, fill(sheet));
        cv.drawPath(shape, fill(down(top, bottom, new int[] {0x14FFFFFF, 0x00FFFFFF, 0x00000000, 0x12000000}, new float[] {0, 0.35f, 0.6f, 1})));
        BitmapShader g = new BitmapShader(grain(), Shader.TileMode.REPEAT, Shader.TileMode.REPEAT);
        Matrix m = new Matrix(); m.setScale(1 / dp, 1 / dp); g.setLocalMatrix(m);
        cv.drawPath(shape, fill(g));
        if (!night) { Paint l = fill(0x24000000); l.setStyle(Paint.Style.STROKE); l.setStrokeWidth(0.5f); cv.drawPath(shape, l); }
    }

    private static Path box(float x, float y, float w, float h) { Path p = new Path(); p.addRect(x, y, x + w, y + h, Path.Direction.CW); return p; }

    /** The pages still under it: a few edges, each a little narrower. */
    private void pages(float x, float y, float w, int n, float step) {
        for (int i = n; i > 0; i--) {
            float in = 0.7f * i, top = y - 1, bottom = y + i * step;
            cv.drawRect(x + in, top, x + w - in, bottom, fill(edge));
            cv.drawRect(x + in, top, x + w - in, bottom - 0.55f, fill(sheet));
            cv.drawRect(x + in, y, x + w - in, bottom - 0.55f, fill(0x18000000));
        }
    }

    /** The black strip a calendar hangs from, with the shade it throws on the sheet. */
    private void binding(float x, float y, float w, float h) {
        cv.drawRect(x, y + h, x + w, y + h * 1.9f, fill(down(y + h, y + h * 1.9f, new int[] {0x42000000, 0x12000000, 0}, new float[] {0, 0.4f, 1})));
        cv.drawRect(x, y, x + w, y + h, fill(down(y, y + h, new int[] {night ? 0xFF6A6A70 : 0xFF4A4A4E, 0xFF232326, 0xFF101012, 0xFF070708}, new float[] {0, 0.16f, 0.62f, 1})));
    }

    /** One pair of wire loops through the strip. */
    private void rings(float x, float y, float h, float s) {
        for (int i = 0; i < 2; i++) {
            float at = x + i * 2.3f * s, w = 1.15f * s, bottom = y + h + 2.2f * s;
            cv.drawCircle(at + w / 2, bottom, 1.15f * s, fill(night ? 0xFF3A3832 : 0xFF55534E));
            cv.drawRoundRect(new RectF(at, y - 1.6f * s, at + w, bottom + 0.2f * s), w / 2, w / 2, fill(new LinearGradient(at, 0, at + w, 0, new int[] {0xFF6E7277, 0xFFF6F7F8, 0xFFA6AAAF, 0xFF4E5257}, new float[] {0, 0.38f, 0.7f, 1}, Shader.TileMode.CLAMP)));
        }
    }

    // ---- The red marker ----

    /** One stroke of marker along a line: from is how hard it lands and to how hard it leaves (1 = the felt's full width), the
     *  ink darker along its edges and dry towards the end. Multiplied, so the paper and the print show through. */
    private void marker(Path line, float w, float from, float to, int color, long seed) {
        PathMeasure pm = new PathMeasure(line, false);
        float len = pm.getLength(), wob = 0;
        int n = Math.max(30, Math.round(len / 0.6f));
        float[] pos = new float[2], tan = new float[2], x = new float[n + 1], y = new float[n + 1], nx = new float[n + 1], ny = new float[n + 1], hw = new float[n + 1];
        Random r = new Random(seed);
        Path p = new Path(), join = new Path();
        for (int i = 0; i <= n; i++) {
            float t = i / (float) n;
            pm.getPosTan(len * t, pos, tan);
            wob = wob * 0.95f + (r.nextFloat() - 0.5f) * 0.012f;
            float land = 1 - (float) Math.pow(1 - Math.min(1, t / 0.3f), 2), leave = (float) Math.pow(Math.max(0, (t - 0.35f) / 0.65f), 1.6f);
            x[i] = pos[0]; y[i] = pos[1]; nx[i] = -tan[1]; ny[i] = tan[0]; hw[i] = w / 2 * (from + (1 - from) * land - (1 - to) * leave + wob);
        }
        p.moveTo(x[0] + nx[0] * hw[0], y[0] + ny[0] * hw[0]);
        for (int i = 1; i <= n; i++) p.lineTo(x[i] + nx[i] * hw[i], y[i] + ny[i] * hw[i]);
        for (int i = n; i >= 0; i--) p.lineTo(x[i] - nx[i] * hw[i], y[i] - ny[i] * hw[i]);
        p.close();
        for (int i = 0; i <= n; i++) { // round ends, like the felt, and round where it turns sharply
            boolean turn = i > 1 && i < n - 1 && nx[i - 2] * nx[i + 2] + ny[i - 2] * ny[i + 2] < 0.9f;
            if (i == 0 || i == n || turn) join.addCircle(x[i], y[i], hw[i], Path.Direction.CW);
        }
        p.op(join, Path.Op.UNION);
        Paint ink = fill(color); ink.setAlpha(238); ink.setBlendMode(BlendMode.MULTIPLY);
        Paint pool = fill(color == INK ? 0xFF000000 : 0xFF9E101C); pool.setStyle(Paint.Style.STROKE); pool.setBlendMode(BlendMode.MULTIPLY);
        cv.save();
        cv.clipPath(p);
        cv.drawPath(p, ink);
        for (float k : new float[] {0.3f, 0.14f}) { pool.setStrokeWidth(w * k); pool.setAlpha(44); cv.drawPath(p, pool); }
        Paint dry = new Paint(Paint.ANTI_ALIAS_FLAG); dry.setStyle(Paint.Style.STROKE); dry.setStrokeCap(Paint.Cap.ROUND);
        for (int k = 0; k < 9; k++) { // the felt's streaks, where it runs dry
            float off = (k - 4) / 9f * 1.7f + (r.nextFloat() - 0.5f) * 0.1f, begin = 0.5f + r.nextFloat() * 0.34f;
            Path s = new Path();
            for (int a = Math.round(begin * n), i = a; i <= n; i++) { float mx = x[i] + nx[i] * hw[i] * off, my = y[i] + ny[i] * hw[i] * off; if (i == a) s.moveTo(mx, my); else s.lineTo(mx, my); }
            dry.setStrokeWidth(w * (0.02f + r.nextFloat() * 0.045f)); dry.setColor(sheet); dry.setAlpha(40 + r.nextInt(70));
            cv.drawPath(s, dry);
        }
        cv.restore();
    }

    /** A tick in marker, in a box w wide and h high: a short stroke down and a long one up. */
    private void tick(float x, float y, float w, float h, float thick, long seed) {
        Path t = new Path();
        t.moveTo(x + w * 0.02f, y + h * 0.56f);
        t.cubicTo(x + w * 0.1f, y + h * 0.62f, x + w * 0.2f, y + h * 0.78f, x + w * 0.29f, y + h * 0.97f);
        t.cubicTo(x + w * 0.42f, y + h * 0.62f, x + w * 0.66f, y + h * 0.24f, x + w, y + h * 0.01f);
        marker(t, thick, 0.62f, 0.4f, Art.RED, seed);
    }

    /** The marker itself, its tip at x, y: angle in degrees, len long, d thick. */
    private void pen(float x, float y, float angle, float len, float d) {
        cv.save();
        cv.translate(x, y); cv.rotate(angle);
        float r = d / 2;
        Path all = new Path();
        all.moveTo(0, -0.12f * d); all.lineTo(0.42f * d, -0.2f * d); all.lineTo(0.5f * d, -0.3f * d); all.lineTo(1.15f * d, -0.42f * d); all.lineTo(1.2f * d, -r); all.lineTo(len, -r);
        all.lineTo(len, r); all.lineTo(1.2f * d, r); all.lineTo(1.15f * d, 0.42f * d); all.lineTo(0.5f * d, 0.3f * d); all.lineTo(0.42f * d, 0.2f * d); all.lineTo(0, 0.12f * d); all.close();
        Paint s = fill(night ? 0x9C000000 : 0x66000000);
        s.setMaskFilter(new BlurMaskFilter(0.24f * d, BlurMaskFilter.Blur.NORMAL));
        cv.save(); cv.rotate(-angle); cv.translate(0.05f * d, 0.3f * d); cv.rotate(angle); cv.drawPath(all, s); cv.restore();
        float[] at = {0, 0.1f, 0.3f, 0.42f, 0.72f, 1};
        int[] red = {0xFF7A0A14, 0xFFC41B27, 0xFFFF8A8A, 0xFFDF2733, 0xFFB31520, 0xFF5E0610}, black = {0xFF000000, 0xFF2A2A2D, 0xFF8B8C91, 0xFF38383C, 0xFF161618, 0xFF000000}, steel = {0xFF55595E, 0xFFB9BDC2, 0xFFFFFFFF, 0xFFC4C8CC, 0xFF7C8085, 0xFF3E4146}, felt = {0xFF5E0610, 0xFF9C101B, 0xFFC92431, 0xFFB01522, 0xFF8C0C18, 0xFF4A040C};
        Path nib = new Path(); nib.moveTo(0.5f * d, -0.2f * d); nib.lineTo(0.16f * d, -0.16f * d); nib.quadTo(-0.06f * d, 0, 0.16f * d, 0.16f * d); nib.lineTo(0.5f * d, 0.2f * d); nib.close();
        cv.drawPath(nib, fill(down(-0.2f * d, 0.2f * d, felt, at)));
        Path cone = new Path(); cone.moveTo(0.42f * d, -0.27f * d); cone.lineTo(1.2f * d, -0.42f * d); cone.lineTo(1.2f * d, 0.42f * d); cone.lineTo(0.42f * d, 0.27f * d); cone.close();
        cv.drawPath(cone, fill(down(-0.42f * d, 0.42f * d, black, at)));
        cv.drawRect(1.18f * d, -r, len - 0.5f * d, r, fill(down(-r, r, red, at)));
        cv.drawRect(1.18f * d, -r, 1.36f * d, r, fill(down(-r, r, steel, at)));
        cv.drawRect(len - 0.62f * d, -r * 0.94f, len, r * 0.94f, fill(down(-r, r, black, at)));
        cv.drawRect(len - 0.62f * d, -r, len - 0.54f * d, r, fill(0x66000000));
        cv.restore();
    }

    // ---- The pictures ----

    /** A goal: its number on a pad, ticked in marker once it's reached (not when it went past the range). */
    static Bitmap goal(Context c, String[] fig, boolean ticked) {
        Paper p = new Paper(c);
        float zero = p.narrow ? 18 : 21.5f, pad = p.narrow ? 7 : 9, bind = 6.5f, y = 2, h = 39.5f, n = p.figure(null, fig, 0, 0, zero), w = pad + n + (ticked ? p.narrow ? 31 : 37 : pad);
        p.open(w + 6, 46);
        float x = 3;
        p.pages(x, y + h, w, 2, 1.1f);
        p.paper(box(x, y, w, h), y, y + h, 1.2f);
        p.binding(x, y, w, bind);
        p.rings(x + 8, y, bind, 0.95f); p.rings(x + w - 11.4f, y, bind, 0.95f);
        p.figure(p.cv, fig, x + pad - 1, y + bind + 4.4f + (21.5f + zero) / 2, zero);
        if (ticked) p.tick(x + pad + n + 3, y + bind + 3.5f, p.narrow ? 25 : 29, 25.5f, 5.6f, 7);
        return p.bm;
    }

    /** The same, opened: the unit printed beside it, and along the bottom how far that is: the marker's line on a scale with
     *  the goal (or the range's two ends) on it. */
    static Bitmap goalBig(Context c, String[] fig, String unit, boolean ticked, double v, double lo, double hi, double end) {
        Paper p = new Paper(c);
        float W = 320, x = 4, y = 4, w = W - 8, h = 95, bind = 11, pad = 14, right = x + w - pad;
        p.open(W, y + h + 8);
        Paint u = p.sans(15.5f, true, INK);
        float side = p.width(u, unit) + 8 + (ticked ? 64 : 0), zero = 41, room = w - 2 * pad - side, n = p.figure(null, fig, 0, 0, zero);
        if (n > room) { zero *= room / n; n = p.figure(null, fig, 0, 0, zero); }
        p.pages(x, y + h, w, 3, 1.3f);
        p.paper(box(x, y, w, h), y, y + h, 2);
        p.binding(x, y, w, bind);
        for (float at : new float[] {22, 31, w - 36.5f, w - 27.5f}) p.rings(x + at, y, bind, 1.6f);
        float base = y + bind + 10 + 41;
        p.figure(p.cv, fig, x + pad - 1, base, zero);
        p.cv.drawText(unit, x + pad + n + 8, base, u);
        if (ticked) p.tick(right - 52, y + bind + 7, 54, 46, 10, 7);
        float sy = y + 80, x0 = x + pad, len = w - 2 * pad, at = end > 0 ? (float) (len * Math.max(0, Math.min(1, v / end))) : 0;
        p.cv.drawRect(x0, sy - 3, x0 + len, sy + 3, fill(p.empty));
        Path line = new Path(); line.moveTo(x0 + 3, sy + 0.2f); line.quadTo(x0 + at / 2, sy - 0.7f, x0 + Math.max(4, at - 3), sy);
        p.marker(line, 6.6f, 0.95f, 0.9f, ticked ? Art.RED : INK, 3);
        for (double g : new double[] {lo, hi}) if (g > 0 && g < end) { float gx = x0 + (float) (len * g / end); p.cv.drawRect(gx - 2, sy - 3.6f, gx + 2, sy + 3.6f, fill(p.sheet)); p.cv.drawRect(gx - 1, sy - 7, gx + 1, sy + 7, fill(INK)); }
        return p.bm;
    }

    /** A day with every task done: its sheet, and the marker lying ready beside the number. */
    static Bitmap day(Context c, int day) {
        Paper p = new Paper(c);
        String[] fig = {String.valueOf(day)};
        boolean wide = day > 99 || p.narrow; // so the words beside it still fit with large text
        float zero = day > 99 && p.narrow ? 17.5f : wide ? 21 : 25, pad = 8, bind = 6.5f, x = 3, y = 1.5f, h = 39.5f, n = p.figure(null, fig, 0, 0, zero), w = pad + n + (wide ? 11 : 17);
        p.open(x + w + (wide ? 27 : 36), 46);
        p.pages(x, y + h, w, 3, 1);
        p.paper(box(x, y, w, h), y, y + h, 1.2f);
        p.binding(x, y, w, bind);
        p.figure(p.cv, fig, x + pad - 1, y + bind + 3.7f + (25 + zero) / 2, zero);
        p.pen(x + pad + n + (wide ? 2 : 3), y + 31, -17, wide ? 35 : 47, wide ? 7.5f : 8);
        return p.bm;
    }

    /** The same, opened: a square for each task, all done, as beside the number on Now. */
    static Bitmap dayBig(Context c, int day, int left, int tasks, String says) {
        Paper p = new Paper(c);
        String[] fig = {String.valueOf(day)};
        int edges = Math.max(1, Math.min(6, Math.round(left / 100f * 6 + 0.5f)));
        float W = 320, x = 4, y = 3, w = W - 8, h = 94, bind = 11, pad = 14, zero = day > 99 ? 47 : 58, n = p.figure(null, fig, 0, 0, zero);
        p.open(W, y + h + edges * 1.3f + 4);
        p.pages(x, y + h, w, edges, 1.3f);
        p.paper(box(x, y, w, h), y, y + h, 2);
        p.binding(x, y, w, bind);
        p.figure(p.cv, fig, x + pad - 1, y + bind + 12 + (58 + zero) / 2, zero);
        float sx = x + pad + n + 14, room = x + w - pad - sx;
        Paint t = p.sans(16, true, INK);
        if (p.width(t, says) > room) t.setTextSize(t.getTextSize() * room / p.width(t, says));
        p.cv.drawText(says, sx, y + bind + 23, t);
        p.boxes(sx, y + bind + 32, room, tasks, tasks, 17);
        p.pen(sx + 1, y + h - 13, -4, Math.min(178, room + 2), 13.5f);
        return p.bm;
    }

    /** What's left in the evening: how many, on a slip torn off along its holes. */
    static Bitmap left(Context c, int left) {
        Paper p = new Paper(c);
        String[] fig = {String.valueOf(left)};
        float zero = 25, pad = 8, x = 4, y = 3, h = 38, n = p.figure(null, fig, 0, 0, zero), w = pad + n + pad;
        p.open(x + w + 4, 46);
        p.cv.rotate(-2.5f, x + w / 2, y + h / 2);
        p.paper(p.torn(x, y, w, h, 1.3f), y, y + h, 1.3f);
        p.figure(p.cv, fig, x + pad, y + 7.5f + zero, zero);
        return p.bm;
    }

    /** The same, opened, with a square for each of today's tasks. */
    static Bitmap leftBig(Context c, int left, int total, String says) {
        Paper p = new Paper(c);
        String[] fig = {String.valueOf(left)};
        float W = 320, x = 5, y = 5, w = W - 10, h = 70, pad = 14, zero = 46, n = p.figure(null, fig, 0, 0, zero);
        p.open(W, y + h + 7);
        p.cv.rotate(-0.7f, x + w / 2, y + h / 2);
        p.paper(p.torn(x, y, w, h, 2.1f), y, y + h, 2);
        p.figure(p.cv, fig, x + pad, y + 12.5f + zero, zero);
        float sx = x + pad + n + 14;
        p.cv.drawText(says, sx, y + 25.5f, p.sans(16, true, INK));
        p.boxes(sx, y + 35.5f + Math.max(0, 23 - (x + w - pad - sx) / (Math.min(12, total) * 1.42f)) / 2, x + w - pad - sx, total - left, total, 23);
        return p.bm;
    }

    /** An update: a new sheet with its name on it, one corner coming up. */
    /** The stamp of the leaderboard: a name in a double frame, in red ink that didn't take everywhere. w and h of its outer frame. */
    private void stamp(float x, float y, float w, float h, String who, long seed) {
        Paint line = fill(Art.RED);
        line.setStyle(Paint.Style.STROKE);
        cv.save(); cv.rotate(-4, x + w / 2, y + h / 2);
        int layer = cv.saveLayer(x - 4, y - 4, x + w + 4, y + h + 4, null);
        line.setStrokeWidth(h * 0.055f); cv.drawRoundRect(new RectF(x, y, x + w, y + h), h * 0.1f, h * 0.1f, line);
        float in = h * 0.085f;
        line.setStrokeWidth(h * 0.022f); cv.drawRoundRect(new RectF(x + in, y + in, x + w - in, y + h - in), h * 0.05f, h * 0.05f, line);
        float size = h * 0.56f;
        Paint t = sans(size, true, Art.RED);
        while (t.measureText(who) > w - h * 0.42f && size > h * 0.2f) t = sans(size -= h * 0.02f, true, Art.RED);
        cv.drawText(who, x + (w - t.measureText(who)) / 2, y + h / 2 + size * 0.35f, t);
        Random r = new Random(seed);
        Paint gone = fill(0xFF000000); gone.setBlendMode(BlendMode.CLEAR);
        for (int i = 0; i < w * h / 9; i++) { gone.setAlpha(255); cv.drawCircle(x + r.nextFloat() * w, y + r.nextFloat() * h, h * (0.004f + r.nextFloat() * r.nextFloat() * 0.022f), gone); }
        cv.restoreToCount(layer); cv.restore();
    }

    /** A slip with their stamp on it. */
    static Bitmap cheer(Context c, String who) {
        Paper p = new Paper(c);
        float x = 4, y = 3, w = 74, h = 38;
        p.open(x + w + 4, 46);
        p.cv.rotate(-1.5f, x + w / 2, y + h / 2);
        p.paper(p.torn(x, y, w, h, 1.3f), y, y + h, 1.3f);
        p.stamp(x + 8, y + 7, w - 16, h - 12, who, who.hashCode());
        return p.bm;
    }

    static Bitmap cheerBig(Context c, String who) {
        Paper p = new Paper(c);
        float W = 320, x = 5, y = 5, w = W - 10, h = 86;
        p.open(W, y + h + 7);
        p.cv.rotate(-0.7f, x + w / 2, y + h / 2);
        p.paper(p.torn(x, y, w, h, 2.1f), y, y + h, 2);
        p.stamp(x + (w - 176) / 2, y + 15, 176, h - 26, who, who.hashCode());
        return p.bm;
    }

    static Bitmap update(Context c, String name) {
        Paper p = new Paper(c);
        float most = p.narrow ? 92 : 128, bind = 6.5f, pad = 9, x = 3, y = 1.5f, h = 41;
        Name m = p.fit(name, most, h - bind - 9, 19);
        float w = m.w + 2 * pad + 5;
        p.open(w + 7, 46);
        p.fresh(x, y, w, h, bind, 11, 1.2f);
        p.name(m, x + pad, y + bind - (m.lines.length > 1 ? 1.6f : 0), h - bind); // two lines leave room under them for a p
        return p.bm;
    }

    static Bitmap updateBig(Context c, String name, String says) {
        Paper p = new Paper(c);
        Paint t = p.sans(15.5f, true, INK);
        float W = 320, bind = 11, pad = 15, x = 4, y = 3, w = W - 8;
        Name m = p.fit(name, w - 2 * pad, 60, 45);
        float tall = m.cap + (m.lines.length - 1) * m.cap * 1.36f, h = bind + 14 + tall + (m.lines.length > 1 ? 14 : 12) + t.getTextSize() * 0.72f + 13;
        p.open(W, y + h + 6);
        p.fresh(x, y, w, h, bind, 30, 2);
        p.name(m, x + pad, y + bind + 14, tall);
        p.cv.drawText(says, x + pad, y + h - 13, t);
        return p.bm;
    }

    // ---- Parts of them ----

    private Paint sans(float size, boolean bold, int color) {
        Paint u = fill(color);
        u.setFlags(u.getFlags() | Paint.SUBPIXEL_TEXT_FLAG | Paint.LINEAR_TEXT_FLAG);
        u.setTypeface(Typeface.create(Typeface.DEFAULT, bold ? Typeface.BOLD : Typeface.NORMAL));
        u.setTextSize(size * Math.min(1.3f, c.getResources().getConfiguration().fontScale));
        return u;
    }

    /** Figures with their units, printed: gives the width; draws only with a canvas. */
    private float figure(Canvas on, String[] runs, float x, float y, float zero) {
        Paint f = bodoni(zero, INK), u = sans(0, true, INK);
        u.setTextSize(zero * 0.5f);
        Rect b = new Rect();
        f.getTextBounds(runs[0], 0, runs[0].length(), b);
        float at = x + Math.max(0, -b.left);
        for (int i = 0; i < runs.length; i++) { Paint q = i % 2 == 0 ? f : u; if (on != null) on.drawText(runs[i], at, y, q); at += q.measureText(runs[i]); }
        return at - x;
    }

    /** A printed box for each task, the done ones first, ticked in marker. */
    private void boxes(float x, float y, float room, int done, int total, float most) {
        int n = Math.max(1, Math.min(12, total)), on = total > 12 ? Math.round(12f * done / total) : done;
        float s = Math.min(most, room / (n + (n - 1) * 0.42f + 0.2f)), step = s * 1.42f;
        Paint q = fill(dim); q.setStyle(Paint.Style.STROKE); q.setStrokeWidth(Math.max(1, s * 0.065f));
        for (int i = 0; i < n; i++) cv.drawRect(x + i * step + 0.6f, y + 0.6f, x + i * step + s - 0.6f, y + s - 0.6f, q);
        Random r = new Random(5);
        for (int i = 0; i < on; i++) { // no two ticks by hand are the same
            float a = r.nextFloat() - 0.5f, b = r.nextFloat() - 0.5f, k = r.nextFloat() - 0.5f;
            tick(x + i * step + s * (0.1f + 0.08f * a), y - s * (0.12f + 0.1f * b), s * (1.08f + 0.16f * k), s * (0.98f + 0.1f * a), s * 0.24f, 7 + i);
        }
    }

    /** A slip with the bites of its perforation along the top. */
    private Path torn(float x, float y, float w, float h, float r) {
        Path p = box(x, y, w, h), holes = new Path();
        int n = Math.round(w / (r * 3.1f));
        for (int i = 0; i <= n; i++) holes.addCircle(x + i * w / n, y, r, Path.Direction.CW);
        p.op(holes, Path.Op.DIFFERENCE);
        return p;
    }

    /** A sheet whose bottom right corner has come up, k large, with the next one under it. */
    private void fresh(float x, float y, float w, float h, float bind, float k, float lift) {
        float r = x + w, b = y + h;
        paper(box(x, y, w, h), y, b, lift);
        Path s = new Path();
        s.moveTo(x, y); s.lineTo(r, y); s.lineTo(r, b - k); s.quadTo(r - k * 0.42f, b - k * 0.62f, r - k, b); s.lineTo(x, b); s.close();
        // what the corner leaves in shade on the sheet below
        Path under = box(r - k * 1.02f, b - k * 1.02f, k * 1.02f, k * 1.02f);
        cv.save(); cv.clipPath(under); cv.drawRect(r - k * 1.02f, b - k * 1.02f, r, b, fill(new LinearGradient(r - k * 0.72f, b - k * 0.72f, r, b, new int[] {0x70000000, 0x2E000000, 0x0A000000}, new float[] {0, 0.45f, 1}, Shader.TileMode.CLAMP))); cv.restore();
        cv.save(); cv.clipPath(s); paper(box(x, y, w, h), y, b, 0.01f); cv.restore();
        Path turn = new Path(); // the back of the corner
        turn.moveTo(r, b - k); turn.quadTo(r - k * 0.42f, b - k * 0.62f, r - k, b); turn.quadTo(r - k * 0.86f, b - k * 0.5f, r - k * 0.74f, b - k * 0.78f); turn.quadTo(r - k * 0.46f, b - k * 0.86f, r, b - k); turn.close();
        Paint t = fill(0x80000000); t.setMaskFilter(new BlurMaskFilter(k * 0.07f, BlurMaskFilter.Blur.NORMAL));
        cv.save(); cv.clipPath(box(x, y, w, h)); cv.translate(-k * 0.03f, k * 0.04f); cv.drawPath(turn, t); cv.restore();
        cv.drawPath(turn, fill(night ? 0xFFEDEAE2 : 0xFFFFFFFF));
        cv.drawPath(turn, fill(new LinearGradient(r - k * 0.8f, b - k * 0.8f, r - k * 0.38f, b - k * 0.38f, new int[] {0x30000000, 0x00000000, 0x00FFFFFF, 0x38000000}, new float[] {0, 0.35f, 0.6f, 1}, Shader.TileMode.CLAMP)));
        binding(x, y, w, bind);
    }

    private static final class Name { String[] lines; float cap, w; }

    /** The name as large as it goes in w by h: on one line, or broken in two, where the halves come out most alike, when that's clearly larger. */
    private Name fit(String name, float w, float h, float most) {
        String[][] ways = {{name}, null};
        Paint f = bodoni(10, INK);
        float best = Float.MAX_VALUE;
        for (int i = name.indexOf(' '); i > 0; i = name.indexOf(' ', i + 1)) {
            float a = Math.max(f.measureText(name.substring(0, i)), f.measureText(name.substring(i + 1)));
            if (a < best) { best = a; ways[1] = new String[] {name.substring(0, i), name.substring(i + 1)}; }
        }
        Name out = null;
        for (String[] l : ways) {
            if (l == null) continue;
            float wide = 0;
            for (String t : l) wide = Math.max(wide, f.measureText(t));
            Name m = new Name();
            m.lines = l; m.cap = Math.min(Math.min(most, l.length == 1 ? h : h / 2.36f), 10 * w / wide); m.w = wide * m.cap / 10;
            if (out == null || m.cap > out.cap * 1.25f) out = m;
        }
        return out;
    }

    /** Printed, in the middle of what's there between y and y + h. */
    private void name(Name m, float x, float y, float h) {
        Paint f = bodoni(m.cap, INK);
        float step = m.cap * 1.36f, tall = m.cap + (m.lines.length - 1) * step, at = y + (h - tall) / 2 + m.cap;
        for (String l : m.lines) { cv.drawText(l, x, at, f); at += step; }
    }
}
