package app.hundreddayshard;

import android.content.Context;
import android.content.res.Configuration;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.Rect;
import android.graphics.RectF;
import android.graphics.Typeface;

/**
 * What the widget can't write itself (it can't use the app's fonts), drawn as pictures: figures in Bodoni, the task boxes,
 * which the notifications use too. The notifications' own pictures are in Paper. Colours as in the app (DESIGN.md): red = done, blue = not there
 * yet, green = goal met.
 */
final class Art {
    private Art() { }

    static final int RED = 0xFFD4202C, BLUE = 0xFF1D4FD8, GREEN = 0xFF12804A, WHITE = 0xFFFFFFFF;

    /** The widget's colours: the app's theme (Settings, Appearance). In Dark the paper stays paper; Onyx is black. */
    static final class Look {
        int paper, bind, ink, dim, track, blue = BLUE;
        boolean onyx;

        static Look of(Context c) {
            String t = c.getSharedPreferences("app", Context.MODE_PRIVATE).getString("theme", "auto");
            boolean night = (c.getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
            Look k = new Look();
            if ("onyx".equals(t)) { k.paper = 0xFF0B0B0B; k.bind = 0xFF1D1D20; k.ink = 0xFFECEAE5; k.dim = 0xFF9A9893; k.track = 0xFF2B2B2E; k.blue = 0xFF5B86FF; k.onyx = true; }
            else if ("dark".equals(t) || "auto".equals(t) && night) { k.paper = 0xFFDCD8CF; k.bind = 0xFF050505; k.ink = 0xFF141414; k.dim = 0xFF5E5B55; k.track = 0xFFC3BEB3; }
            else { k.paper = 0xFFFFFFFF; k.bind = 0xFF1A1A1A; k.ink = 0xFF121212; k.dim = 0xFF6B6B6B; k.track = 0xFFE3E1DC; }
            return k;
        }

        /** For a notification, whose background is the phone's: grays that hold on light and dark. */
        static Look note() {
            Look k = new Look();
            k.ink = WHITE; k.dim = 0xFF8A8A8A; k.track = 0x40888888; k.blue = 0xFF4C7BFF;
            return k;
        }
    }

    private static Typeface bodoni;

    private static Typeface bodoni(Context c) {
        if (bodoni == null) {
            try { bodoni = c.getResources().getFont(R.font.bodoni); } catch (Exception e) { bodoni = Typeface.SERIF; }
        }
        return bodoni;
    }

    /** Bodoni with figures h high (a zero, in whatever the canvas counts in). */
    static Paint bodoni(Context c, float h, int color) {
        Paint f = paint(color);
        f.setFlags(f.getFlags() | Paint.SUBPIXEL_TEXT_FLAG | Paint.LINEAR_TEXT_FLAG); // or every letter is spaced to whole units of a scaled canvas
        f.setTypeface(bodoni(c)); f.setTextSize(100);
        Rect b = new Rect();
        f.getTextBounds("0", 0, 1, b);
        f.setTextSize(100 * h / b.height());
        return f;
    }

    /** An empty picture that knows the density it's drawn for, so it shows at that size whatever the phone's display size. */
    private static Bitmap blank(Context c, int w, int h) {
        Bitmap bm = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
        bm.setDensity(c.getResources().getDisplayMetrics().densityDpi);
        return bm;
    }

    private static Paint paint(int color) { Paint p = new Paint(Paint.ANTI_ALIAS_FLAG); p.setColor(color); return p; }

    /** Figures in Bodoni with units in the plain face: runs = figure, unit, figure, unit… h = the height of the figures. */
    static Bitmap figure(Context c, String[] runs, float hDp, int color) {
        float dp = c.getResources().getDisplayMetrics().density, h = hDp * dp;
        Paint f = paint(color), u = paint(color);
        f.setTypeface(bodoni(c)); f.setTextSize(100);
        Rect b = new Rect();
        f.getTextBounds("0", 0, 1, b);
        f.setTextSize(100 * h / b.height());
        u.setTypeface(Typeface.create(Typeface.DEFAULT, Typeface.BOLD)); u.setTextSize(h * 0.46f);
        f.getTextBounds(runs[0], 0, runs[0].length(), b);
        float in = Math.max(0, -b.left); // a 5 leans out to the left of where it starts
        float w = in;
        for (int i = 0; i < runs.length; i++) w += (i % 2 == 0 ? f : u).measureText(runs[i]);
        Bitmap bm = blank(c, Math.max(1, (int) Math.ceil(w + 2 * dp)), (int) Math.ceil(h * 1.04f + 2 * dp));
        Canvas cv = new Canvas(bm);
        float x = in, y = h * 1.04f + dp; // a 5 or a 7 stands a little taller than a 0
        for (int i = 0; i < runs.length; i++) { Paint p = i % 2 == 0 ? f : u; cv.drawText(runs[i], x, y, p); x += p.measureText(runs[i]); }
        return bm;
    }

    /** The day number, struck through with one rising stroke of red marker once the day is crossed off in the app. */
    static Bitmap day(Context c, String text, boolean crossed, float hDp, int color) {
        Bitmap n = figure(c, new String[] {text}, hDp, color);
        if (!crossed) return n;
        float w = n.getWidth(), h = n.getHeight(), dp = c.getResources().getDisplayMetrics().density, out = 5 * dp;
        Bitmap bm = blank(c, (int) (w + 2 * out), (int) h);
        Canvas cv = new Canvas(bm);
        cv.drawBitmap(n, out, 0, null);
        Paint m = paint(RED);
        m.setStyle(Paint.Style.STROKE); m.setStrokeCap(Paint.Cap.ROUND); m.setStrokeWidth(h * 0.12f); m.setAlpha(225);
        Path p = new Path();
        p.moveTo(out * 0.6f + h * 0.06f, h * 0.64f);
        p.quadTo((w + 2 * out) * 0.46f, h * 0.55f, w + out * 1.3f - h * 0.06f, h * 0.38f);
        cv.drawPath(p, m);
        return bm;
    }

    /** A task's box, as on Now: filling from the bottom as it gets there, red with a white check once it's done. A task
     *  that can be ticked right here has a rim. */
    static Bitmap box(Context c, Left.Row r, Look k, float sDp) {
        float dp = c.getResources().getDisplayMetrics().density, s = sDp * dp, line = 1.6f * dp;
        Bitmap bm = blank(c, (int) s, (int) s);
        Canvas cv = new Canvas(bm);
        if (r.done) {
            cv.drawColor(RED);
            check(cv, s);
            return bm;
        }
        if (!r.tick) cv.drawColor(k.track);
        if (r.part > 0) { Paint p = paint(r.food ? k.blue : RED); p.setAlpha(r.food ? 255 : 130); cv.drawRect(0, s * (1 - Math.min(1, r.part)), s, s, p); }
        if (r.tick) { Paint p = paint(k.dim); p.setStyle(Paint.Style.STROKE); p.setStrokeWidth(line); cv.drawRect(line / 2, line / 2, s - line / 2, s - line / 2, p); }
        return bm;
    }

    /** The push-up counter's mark, as in the app: a stack of red with the best on top. */
    static Bitmap stack(Context c, float sDp) {
        float dp = c.getResources().getDisplayMetrics().density, s = sDp * dp, bar = s / 5.2f, gap = bar * 0.55f;
        Bitmap bm = blank(c, (int) s, (int) s);
        Canvas cv = new Canvas(bm);
        float y = (s - 4 * bar * 0.8f - 3 * gap) / 2;
        for (int i = 0; i < 4; i++) { cv.drawRect(0, y, s, y + bar * 0.8f, paint(i == 0 ? 0xFFF5C518 : 0xFFE02733)); y += bar * 0.8f + gap; }
        return bm;
    }

    private static void check(Canvas cv, float s) {
        Paint p = paint(WHITE);
        p.setStyle(Paint.Style.STROKE); p.setStrokeWidth(s * 0.13f); p.setStrokeCap(Paint.Cap.SQUARE);
        Path t = new Path();
        t.moveTo(s * 0.27f, s * 0.53f); t.lineTo(s * 0.44f, s * 0.69f); t.lineTo(s * 0.75f, s * 0.35f);
        cv.drawPath(t, p);
    }

    /** One box per task in a row, the done ones first. */
    static Bitmap marks(Context c, int done, int total, Look k, float sDp) {
        float dp = c.getResources().getDisplayMetrics().density, s = sDp * dp, gap = Math.max(2 * dp, s * 0.28f);
        int n = Math.max(1, Math.min(total, 12)), on = total > 12 ? Math.round(12f * done / total) : done;
        Bitmap bm = blank(c, (int) Math.ceil(n * s + (n - 1) * gap), (int) Math.ceil(s));
        Canvas cv = new Canvas(bm);
        for (int i = 0; i < n; i++) {
            float x = i * (s + gap);
            cv.drawRect(x, 0, x + s, s, paint(i < on ? RED : k.track));
        }
        return bm;
    }
}
