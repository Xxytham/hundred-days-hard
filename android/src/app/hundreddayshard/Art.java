package app.hundreddayshard;

import android.content.Context;
import android.content.res.Configuration;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.Rect;
import android.graphics.Typeface;
import android.graphics.drawable.Icon;

/**
 * What the widget and the notifications can't write themselves (they can't use the app's fonts), drawn as pictures: figures in
 * Bodoni, the task boxes, a line of the week. Colours as in the app (DESIGN.md): red = done, blue = not there yet, green = goal met.
 */
final class Art {
    private Art() { }

    static final int RED = 0xFFD4202C, BLUE = 0xFF1D4FD8, GREEN = 0xFF12804A, WHITE = 0xFFFFFFFF;

    /** Is this one of the limited themes? */
    static boolean edition(String theme) { return "ny27".equals(theme); }

    /** The widget's colours: the app's theme (Settings, Appearance). In Dark the paper stays paper; Onyx is black; a limited theme has
     *  its own, foil (what the day number is printed in) among them. */
    static final class Look {
        int paper, ink, dim, track, blue = BLUE, red = RED, green = GREEN;
        int[] foil;

        static Look of(Context c) {
            String t = c.getSharedPreferences("app", Context.MODE_PRIVATE).getString("theme", "auto");
            boolean night = (c.getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
            Look k = new Look();
            if ("ny27".equals(t)) { k.paper = 0xFF0A1022; k.ink = 0xFFEEF0F7; k.dim = 0xFF97A0B8; k.track = 0xFF222B45; k.blue = 0xFF5B87FF; k.red = 0xFFF0404C; k.green = 0xFF22A768; k.foil = new int[] {0xFF8E97AE, 0xFFF7F8FC, 0xFFC9D3EA, 0xFFF3E9EF, 0xFFCFE3EE}; }
            else if ("onyx".equals(t)) { k.paper = 0xFF0B0B0B; k.ink = 0xFFECEAE5; k.dim = 0xFF9A9893; k.track = 0xFF2B2B2E; k.blue = 0xFF5B87FF; k.red = 0xFFE8333F; k.green = 0xFF22A768; }
            else if ("dark".equals(t) || "auto".equals(t) && night) { k.paper = 0xFFDCD8CF; k.ink = 0xFF141414; k.dim = 0xFF5E5B55; k.track = 0xFFC3BEB3; }
            else { k.paper = 0xFFFFFFFF; k.ink = 0xFF121212; k.dim = 0xFF6B6B6B; k.track = 0xFFE3E1DC; }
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

    /** An empty picture that knows the density it's drawn for, so it shows at that size whatever the phone's display size. */
    static Bitmap blank(Context c, int w, int h) {
        Bitmap bm = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
        bm.setDensity(c.getResources().getDisplayMetrics().densityDpi);
        return bm;
    }

    private static Paint paint(int color) { Paint p = new Paint(Paint.ANTI_ALIAS_FLAG); p.setColor(color); return p; }

    /** Figures in Bodoni with units in the plain face: runs = figure, unit, figure, unit… h = the height of the figures. */
    static Bitmap figure(Context c, String[] runs, float hDp, int color) { return figure(c, runs, hDp, color, null); }

    /** foil: printed in that instead of the colour, the light running across it from the top left. */
    private static Bitmap figure(Context c, String[] runs, float hDp, int color, int[] foil) {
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
        if (foil != null) f.setShader(new android.graphics.LinearGradient(0, 0, bm.getWidth(), bm.getHeight(), foil, null, android.graphics.Shader.TileMode.CLAMP));
        float x = in, y = h * 1.04f + dp; // a 5 or a 7 stands a little taller than a 0
        for (int i = 0; i < runs.length; i++) { Paint p = i % 2 == 0 ? f : u; cv.drawText(runs[i], x, y, p); x += p.measureText(runs[i]); }
        return bm;
    }

    /** The day number, struck through with one rising stroke of red marker once the day is crossed off in the app. */
    static Bitmap day(Context c, String text, boolean crossed, float hDp, Look k) {
        Bitmap n = figure(c, new String[] {text}, hDp, k.ink, k.foil);
        if (!crossed) return n;
        float w = n.getWidth(), h = n.getHeight(), dp = c.getResources().getDisplayMetrics().density, out = 5 * dp;
        Bitmap bm = blank(c, (int) (w + 2 * out), (int) h);
        Canvas cv = new Canvas(bm);
        cv.drawBitmap(n, out, 0, null);
        Paint m = paint(k.red);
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
        float dp = c.getResources().getDisplayMetrics().density, s = sDp * dp, line = 1.4f * dp;
        Bitmap bm = blank(c, (int) s, (int) s);
        Canvas cv = new Canvas(bm);
        if (r.done) {
            cv.drawColor(r.food ? k.green : k.red);
            check(cv, s);
            return bm;
        }
        if (!r.tick) cv.drawColor(k.track);
        if (r.part > 0) { Paint p = paint(r.food ? k.blue : k.red); p.setAlpha(r.food ? 190 : 140); cv.drawRect(0, s * (1 - Math.min(1, r.part)), s, s, p); }
        if (r.tick) { Paint p = paint(k.dim); p.setStyle(Paint.Style.STROKE); p.setStrokeWidth(line); cv.drawRect(line / 2, line / 2, s - line / 2, s - line / 2, p); }
        return bm;
    }

    /** How full a box in a notification is, from the bottom up, as strong as the widget's. White: the layout gives it its colour. */
    static Bitmap part(Context c, float part, float sDp) {
        float s = sDp * c.getResources().getDisplayMetrics().density;
        Bitmap bm = blank(c, (int) s, (int) s);
        Paint p = paint(WHITE);
        p.setAlpha(140);
        new Canvas(bm).drawRect(0, s * (1 - Math.min(1, part)), s, s, p);
        return bm;
    }

    /** A workout that's done: the same red box. */
    static Bitmap done(Context c, Look k, float sDp) { Left.Row r = new Left.Row(); r.done = true; return box(c, r, k, sDp); }

    /** A workout still to do, or going (red): a loaded bar from the side. */
    static Bitmap bar(Context c, int color, float sDp) {
        float s = sDp * c.getResources().getDisplayMetrics().density, u = s / 16;
        Bitmap bm = blank(c, (int) s, (int) s);
        Canvas cv = new Canvas(bm);
        Paint p = paint(color);
        cv.drawRect(0, 7.2f * u, s, 8.8f * u, p);
        for (float[] x : new float[][] {{1.3f, 4.9f, 1.9f}, {3.8f, 2, 2.4f}}) { // the small plate outside, the big one in: where, from how high, how thick
            cv.drawRect(x[0] * u, x[1] * u, (x[0] + x[2]) * u, s - x[1] * u, p);
            cv.drawRect(s - (x[0] + x[2]) * u, x[1] * u, s - x[0] * u, s - x[1] * u, p);
        }
        return bm;
    }

    /** A task's box in a notification: a thin square, and once it's ticked red with a check. A gray that holds on light and dark. */
    static Bitmap tick(Context c, boolean done, float sDp) {
        float s = sDp * c.getResources().getDisplayMetrics().density, line = s / 13;
        Bitmap bm = blank(c, (int) s, (int) s);
        Canvas cv = new Canvas(bm);
        if (done) { cv.drawColor(RED); check(cv, s); return bm; }
        Paint p = paint(0xFF85858A);
        p.setStyle(Paint.Style.STROKE); p.setStrokeWidth(line);
        cv.drawRect(line / 2, line / 2, s - line / 2, s - line / 2, p);
        return bm;
    }

    /** One person's week as a thin line with a dot where it stands, on the scale everybody in it shares. White: the layout gives it its
     *  colour, so it's right in light and dark. As a file, so it's small on its way and grows to the notification's width. */
    static Icon line(Context c, Points.Row r, java.util.List<Points.Row> all) {
        int days = 2, low = Integer.MAX_VALUE, high = 1;
        for (Points.Row x : all) { days = Math.max(days, x.days.length); for (int v : x.days) { low = Math.min(low, v); high = Math.max(high, v); } }
        float w = 320, h = 58, dot = 3.2f, k = 3;
        Bitmap bm = Bitmap.createBitmap((int) (w * k), (int) (h * k), Bitmap.Config.ARGB_8888);
        Canvas cv = new Canvas(bm);
        cv.scale(k, k);
        Paint p = paint(WHITE);
        p.setStyle(Paint.Style.STROKE); p.setStrokeWidth(r.me ? 2.4f : 1.8f); p.setStrokeCap(Paint.Cap.ROUND); p.setStrokeJoin(Paint.Join.ROUND);
        Path t = new Path();
        float x = 0, y = 0;
        for (int i = 0; i < r.days.length; i++) {
            x = dot + (w - 2 * dot) * i / (days - 1);
            y = h - dot - (h - 2 * dot) * (r.days[i] - low) / Math.max(1, high - low);
            if (i == 0) t.moveTo(x, y); else t.lineTo(x, y);
        }
        if (r.days.length > 0) { cv.drawPath(t, p); p.setStyle(Paint.Style.FILL); cv.drawCircle(x, y, dot, p); }
        return icon(bm);
    }

    /** The day as one bar, a piece for each task: the pieces themselves, or (full) how much of each is done. White, as the line above. */
    static Icon pieces(java.util.List<Float> parts, boolean full, float highDp) {
        int n = Math.max(1, parts.size());
        float w = 320, k = 3, gap = n > 12 ? 2 : 3, each = (w - gap * (n - 1)) / n;
        Bitmap bm = Bitmap.createBitmap((int) (w * k), Math.round(highDp * k), Bitmap.Config.ARGB_8888);
        Canvas cv = new Canvas(bm);
        cv.scale(k, k);
        for (int i = 0; i < parts.size(); i++) cv.drawRect(i * (each + gap), 0, i * (each + gap) + each * (full ? parts.get(i) : 1), highDp, paint(WHITE));
        return icon(bm);
    }

    private static Icon icon(Bitmap bm) {
        java.io.ByteArrayOutputStream out = new java.io.ByteArrayOutputStream();
        bm.compress(Bitmap.CompressFormat.PNG, 100, out);
        bm.recycle();
        return Icon.createWithData(out.toByteArray(), 0, out.size());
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

    // Cut for a box of 14 to 16 dp (the owner: "make the checkboxes checks better suited shape for such a small size"): thick, straight ends, a
    // sharp corner, nearly from edge to edge. A thin one with round ends is a smudge there
    private static void check(Canvas cv, float s) {
        Paint p = paint(WHITE);
        p.setStyle(Paint.Style.STROKE); p.setStrokeWidth(s * 0.165f); p.setStrokeCap(Paint.Cap.BUTT); p.setStrokeJoin(Paint.Join.MITER);
        Path t = new Path();
        t.moveTo(s * 0.17f, s * 0.5f); t.lineTo(s * 0.41f, s * 0.735f); t.lineTo(s * 0.83f, s * 0.265f);
        cv.drawPath(t, p);
    }

    /** What counts by itself, as one shape: empty, filled from the bottom as far as it is, or all of it once it's there. */
    static Bitmap mark(Context c, Left.Row r, Look k, float sDp) {
        int id = "kcal".equals(r.id) ? R.drawable.m_food : "protein".equals(r.id) ? R.drawable.m_protein : "steps".equals(r.id) ? R.drawable.m_steps : "sleep".equals(r.id) ? R.drawable.m_sleep : R.drawable.m_workout;
        int s = Math.round(sDp * c.getResources().getDisplayMetrics().density);
        Bitmap bm = blank(c, s, s);
        Canvas cv = new Canvas(bm);
        android.graphics.drawable.Drawable d = c.getDrawable(id).mutate();
        d.setBounds(0, 0, s, s);
        d.setTint(r.done ? r.food ? k.green : k.red : mix(k.track, k.dim, 0.2f));
        d.draw(cv);
        if (r.done || r.part <= 0) return bm;
        cv.clipRect(0, s * (22 - 20 * Math.max(0.08f, Math.min(0.95f, r.part))) / 24, s, s); // one that isn't done never looks done
        d.setTint(k.blue);
        d.draw(cv);
        return bm;
    }

    private static int mix(int a, int b, float t) {
        int o = 0xFF;
        for (int i = 16; i >= 0; i -= 8) o = o << 8 | Math.round((a >> i & 255) * (1 - t) + (b >> i & 255) * t);
        return o;
    }

    private static final java.util.regex.Pattern RUN = java.util.regex.Pattern.compile("[0-9,]+|[^0-9,]+");

    /** "8 h 20 m": the figures in Bodoni, so high, and what they are in plain letters after them. */
    static Bitmap amount(Context c, String t, float hDp, float unitDp, int color, int dim) {
        float dp = c.getResources().getDisplayMetrics().density;
        Paint[] p = amounts(c, hDp, unitDp);
        p[0].setColor(color); p[1].setColor(dim);
        Bitmap bm = blank(c, Math.max(1, (int) Math.ceil(amountWide(c, t, hDp, unitDp) * dp)), (int) Math.ceil((hDp * 1.04f + 4) * dp)); // the comma hangs below
        Canvas cv = new Canvas(bm);
        float x = 0;
        java.util.regex.Matcher m = RUN.matcher(t);
        while (m.find()) { Paint q = p[Character.isDigit(m.group().charAt(0)) ? 0 : 1]; cv.drawText(m.group(), x, (hDp * 1.04f + 0.5f) * dp, q); x += q.measureText(m.group()); }
        return bm;
    }

    static float amountWide(Context c, String t, float hDp, float unitDp) {
        Paint[] p = amounts(c, hDp, unitDp);
        float w = 0;
        java.util.regex.Matcher m = RUN.matcher(t);
        while (m.find()) w += p[Character.isDigit(m.group().charAt(0)) ? 0 : 1].measureText(m.group());
        return w / c.getResources().getDisplayMetrics().density + 1;
    }

    private static Paint[] amounts(Context c, float hDp, float unitDp) {
        float dp = c.getResources().getDisplayMetrics().density;
        Paint f = paint(0), u = paint(0);
        f.setTypeface(bodoni(c)); f.setTextSize(100);
        Rect b = new Rect();
        f.getTextBounds("0", 0, 1, b);
        f.setTextSize(100 * hDp * dp / b.height());
        u.setTypeface(Typeface.create("sans-serif", Typeface.NORMAL)); u.setTextSize(unitDp * dp);
        return new Paint[] {f, u};
    }

    /** One box per task in a row, the done ones first. */
    static Bitmap marks(Context c, int done, int total, Look k, float sDp) {
        float dp = c.getResources().getDisplayMetrics().density, s = sDp * dp, gap = Math.max(2 * dp, s * 0.28f);
        int n = Math.max(1, Math.min(total, 12)), on = total > 12 ? Math.round(12f * done / total) : done;
        Bitmap bm = blank(c, (int) Math.ceil(n * s + (n - 1) * gap), (int) Math.ceil(s));
        Canvas cv = new Canvas(bm);
        for (int i = 0; i < n; i++) {
            float x = i * (s + gap);
            cv.drawRect(x, 0, x + s, s, paint(i < on ? k.red : k.track));
        }
        return bm;
    }
}
