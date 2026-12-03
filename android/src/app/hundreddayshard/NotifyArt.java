package app.hundreddayshard;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Rect;
import android.graphics.Typeface;

import org.json.JSONObject;

import java.time.LocalDate;
import java.time.format.TextStyle;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * The pictures in goal notifications, drawn as small day sheets like the widget (DESIGN.md: paper, print, Bodoni for
 * the figures; blue = not there yet, green = goal met, ink = over the range, red = done). Two kinds: today's numbers
 * (calories, protein, steps, and sleep on a sleep alert) with flat bars, and the day sheet with every task ticked,
 * waiting to be crossed off in the app.
 */
final class NotifyArt {
    private NotifyArt() { }

    private static final int W = 1200, H = 600, PAD = 64, RED = 0xFFD4202C, INK = 0xFF121212;
    private static Typeface bodoni;

    private static Typeface bodoni(Context c) {
        if (bodoni == null) {
            try { bodoni = c.getResources().getFont(R.font.bodoni_figures); } catch (Exception e) { bodoni = Typeface.SERIF; }
        }
        return bodoni;
    }

    private static Paint text(Context c, float size, boolean bold, int color) {
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setTypeface(Typeface.create(Typeface.DEFAULT, bold ? Typeface.BOLD : Typeface.NORMAL));
        p.setTextSize(size);
        p.setColor(color);
        return p;
    }

    /** Paper with the binding strip along the top and today's date under it. */
    private static Canvas sheet(Context c, Bitmap bm, String right) {
        Canvas cv = new Canvas(bm);
        cv.drawColor(c.getColor(R.color.w_bg));
        Paint bind = new Paint();
        bind.setColor(c.getColor(R.color.w_bind));
        cv.drawRect(0, 0, bm.getWidth(), 34, bind);
        LocalDate now = LocalDate.now();
        String date = now.getDayOfWeek().getDisplayName(TextStyle.FULL, Locale.getDefault()) + "  " + now.getDayOfMonth() + " "
                + now.getMonth().getDisplayName(TextStyle.FULL, Locale.getDefault());
        cv.drawText(date, PAD, 108, text(c, 36, true, c.getColor(R.color.w_text)));
        if (right != null) {
            Paint m = text(c, 36, false, c.getColor(R.color.w_muted));
            cv.drawText(right, bm.getWidth() - PAD - m.measureText(right), 108, m);
        }
        return cv;
    }

    /** One column: the name, the figure in Bodoni (with its unit in the plain face), what it's against, and a flat bar. */
    private static final class Col {
        String name, aim;
        String[] runs;      // figure runs: even = Bodoni figures, odd = a unit in the plain face
        float frac, lo = -1, hi = -1;
        int color;
    }

    /** Today's numbers: calories and protein (with food tracking), steps, and last night's sleep on a sleep alert. */
    static Bitmap todayPanel(Context c, JSONObject s, List<String> goals, boolean over) {
        Bitmap bm = Bitmap.createBitmap(W, H, Bitmap.Config.ARGB_8888);
        int day = Today.dayNumber(s), total = s.optInt("total", 100);
        Canvas cv = sheet(c, bm, day >= 1 && day <= total ? "Day " + day + " of " + total : null);
        int blue = c.getColor(R.color.w_blue), green = c.getColor(R.color.w_green);
        List<Col> cols = new ArrayList<>();
        boolean build = "build".equals(s.optString("aim"));
        if (s.optBoolean("food", true) && s.optDouble("calorieGoal", 0) > 0) {
            double k = Today.num(s, "kcal"), g = s.optDouble("calorieGoal");
            Col x = new Col();
            x.name = "Calories";
            x.runs = new String[] {Today.fmt(k), " kcal"};
            if (build) {
                x.aim = "at least " + Today.fmt(g);
                x.frac = (float) (k / g); x.hi = 1f;
                x.color = k >= g ? green : blue;
            } else {
                double top = (g + 100) * 1.1; // as on Today: the bar runs to 110% of the range's top
                x.aim = "aim " + Today.fmt(g - 100) + "\u2013" + Today.fmt(g + 100);
                x.frac = (float) (k / top); x.lo = (float) ((g - 100) / top); x.hi = (float) ((g + 100) / top);
                x.color = k > g + 100 ? INK : k >= g - 100 ? green : blue;
            }
            cols.add(x);
            double p = Today.num(s, "protein"), pg = s.optDouble("proteinGoal", 0);
            if (pg > 0) {
                Col y = new Col();
                y.name = "Protein";
                y.runs = new String[] {Today.fmt(p), " g"};
                y.aim = "of " + Today.fmt(pg) + " g";
                y.frac = (float) (p / pg); y.hi = 1f;
                y.color = p >= pg ? green : blue;
                cols.add(y);
            }
        }
        if (s.optDouble("stepsTarget", 0) > 0) {
            double v = Today.num(s, "steps"), t = s.optDouble("stepsTarget");
            Col x = new Col();
            x.name = "Steps";
            x.runs = new String[] {Today.fmt(v)};
            x.aim = "of " + Today.fmt(t);
            x.frac = (float) (v / t); x.hi = 1f;
            x.color = v >= t ? green : blue;
            cols.add(x);
        }
        if (goals.contains("sleep") || cols.isEmpty()) {
            long m = Math.round(Today.num(s, "sleepMin"));
            double t = s.optDouble("sleepTarget", 8) * 60;
            Col x = new Col();
            x.name = "Sleep";
            x.runs = new String[] {String.valueOf(m / 60), " h ", String.valueOf(m % 60), " m"};
            x.aim = "of " + Today.hours(t / 60) + " h";
            x.frac = (float) (m / t); x.hi = 1f;
            x.color = m >= t ? green : blue;
            cols.add(0, x);
        }

        int n = cols.size();
        float gap = 56, colW = (W - 2 * PAD - gap * (n - 1)) / n;
        Paint fig = new Paint(Paint.ANTI_ALIAS_FLAG), unit = text(c, 40, true, c.getColor(R.color.w_text));
        fig.setTypeface(bodoni(c));
        fig.setColor(c.getColor(R.color.w_text));
        // One size for every figure, as large as the widest one allows
        float size = 150;
        for (Col x : cols) {
            fig.setTextSize(size);
            float w = runsWidth(x.runs, fig, unit);
            if (w > colW) size = Math.max(60, size * colW / w);
        }
        fig.setTextSize(size);
        Paint name = text(c, 36, true, c.getColor(R.color.w_text)), aim = text(c, 32, false, c.getColor(R.color.w_muted));
        Paint track = new Paint(), fill = new Paint(), tick = new Paint();
        track.setColor(c.getColor(R.color.w_track));
        tick.setColor(c.getColor(R.color.w_text));
        Rect b = new Rect();
        fig.getTextBounds("0123456789", 0, 10, b);
        // The block (name, figure, aim, bar) sits in the middle of the paper under the date
        float block = 36 + 34 + b.height() + 110 + 16, top = 140 + (H - 140 - block) / 2f;
        float nameBase = top + 36, figBase = nameBase + 34 + b.height(), barTop = figBase + 110;
        for (int i = 0; i < n; i++) {
            Col x = cols.get(i);
            float x0 = PAD + i * (colW + gap);
            cv.drawText(x.name, x0, nameBase, name);
            float at = x0;
            for (int r = 0; r < x.runs.length; r++) {
                Paint p = r % 2 == 0 ? fig : unit;
                cv.drawText(x.runs[r], at, figBase, p);
                at += p.measureText(x.runs[r]);
            }
            cv.drawText(x.aim, x0, figBase + 62, aim);
            // The bar: the track, the fill (never past the end), the range's two ends or the goal as thin rules
            cv.drawRect(x0, barTop, x0 + colW, barTop + 16, track);
            fill.setColor(x.color);
            cv.drawRect(x0, barTop, x0 + colW * Math.max(0, Math.min(1, x.frac)), barTop + 16, fill);
            if (x.lo >= 0) cv.drawRect(x0 + colW * x.lo - 2, barTop - 10, x0 + colW * x.lo + 2, barTop + 26, tick);
            if (x.hi >= 0 && x.hi < 1) cv.drawRect(x0 + colW * x.hi - 2, barTop - 10, x0 + colW * x.hi + 2, barTop + 26, tick);
        }
        return bm;
    }

    private static float runsWidth(String[] runs, Paint fig, Paint unit) {
        float w = 0;
        for (int r = 0; r < runs.length; r++) w += (r % 2 == 0 ? fig : unit).measureText(runs[r]);
        return w;
    }

    /** The day sheet with every task ticked: the number not crossed off yet (that happens in the app), "Day / of 100",
     *  one red square per task, and the streak it makes. */
    static Bitmap daySheet(Context c, JSONObject s) {
        Bitmap bm = Bitmap.createBitmap(W, H, Bitmap.Config.ARGB_8888);
        Canvas cv = sheet(c, bm, null);
        int day = Math.max(1, Today.dayNumber(s)), total = s.optInt("total", 100), tasks = Math.max(1, s.optInt("tasksTotal", 1));
        Paint num = new Paint(Paint.ANTI_ALIAS_FLAG);
        num.setTypeface(bodoni(c));
        num.setColor(c.getColor(R.color.w_text));
        num.setTextSize(day >= 100 ? 300 : 360);
        Rect b = new Rect();
        String d = String.valueOf(day);
        num.getTextBounds(d, 0, d.length(), b);
        float base = 160 + b.height();
        cv.drawText(d, PAD - b.left, base, num);
        float x = PAD + b.width() + 64;
        cv.drawText("Day", x, base - b.height() + 52, text(c, 44, true, c.getColor(R.color.w_text)));
        cv.drawText("of " + total, x, base - b.height() + 106, text(c, 44, false, c.getColor(R.color.w_muted)));
        // One square per task, all red: every one is ticked
        int shown = Math.min(tasks, 12);
        float sz = Math.min(48, (W - PAD - x - 12 * (shown - 1)) / shown), y = base - b.height() + 150;
        Paint sq = new Paint();
        sq.setColor(RED);
        for (int i = 0; i < shown; i++) cv.drawRect(x + i * (sz + 12), y, x + i * (sz + 12) + sz, y + sz, sq);
        int streak = s.optInt("streak", 0) + 1; // the snapshot's streak runs through yesterday until today is done
        String line = streak == 1 ? "Your first day crossed off" : streak + " days crossed off in a row";
        cv.drawText(line, x, base, text(c, 36, true, c.getColor(R.color.w_text)));
        return bm;
    }

    /** The small picture beside the words: a tiny day sheet with today's number. */
    static Bitmap sheetIcon(Context c, JSONObject s) {
        int sz = 256;
        Bitmap bm = Bitmap.createBitmap(sz, sz, Bitmap.Config.ARGB_8888);
        Canvas cv = new Canvas(bm);
        cv.drawColor(c.getColor(R.color.w_bg));
        Paint bind = new Paint();
        bind.setColor(c.getColor(R.color.w_bind));
        cv.drawRect(0, 0, sz, 40, bind);
        int day = Today.dayNumber(s), total = s.optInt("total", 100);
        String d = day >= 1 && day <= total ? String.valueOf(day) : "100";
        Paint num = new Paint(Paint.ANTI_ALIAS_FLAG);
        num.setTypeface(bodoni(c));
        num.setColor(c.getColor(R.color.w_text));
        num.setTextSize(d.length() > 2 ? 120 : 150);
        Rect b = new Rect();
        num.getTextBounds(d, 0, d.length(), b);
        cv.drawText(d, (sz - b.width()) / 2f - b.left, 40 + (sz - 40 + b.height()) / 2f, num);
        return bm;
    }
}
