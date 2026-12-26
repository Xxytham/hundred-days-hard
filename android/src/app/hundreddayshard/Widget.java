package app.hundreddayshard;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.res.ColorStateList;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.Rect;
import android.graphics.Typeface;
import android.os.Build;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONObject;

import java.time.LocalDate;
import java.time.format.TextStyle;
import java.time.temporal.ChronoUnit;
import java.util.Locale;

/** Home-screen widget, a small day sheet: the day number (crossed off once every task is done), one square per task,
 *  calories and protein against their goals, the streak and the next goal step. */
public class Widget extends AppWidgetProvider {
    private static final String NEW_DAY = "app.hundreddayshard.NEW_DAY";

    // The system asks for one when a widget is added, after a restart of the phone and after an update of the app
    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        refresh(c, true);
        SyncJob.schedule(c);
    }

    @Override
    public void onReceive(Context c, Intent i) {
        if (NEW_DAY.equals(i.getAction())) refresh(c);
        else super.onReceive(c, i);
    }

    @Override
    public void onEnabled(Context c) {
        SyncJob.schedule(c);
    }

    @Override
    public void onDisabled(Context c) {
        SyncJob.schedule(c);
    }

    private static int[] ids(Context c) {
        int[] ids = AppWidgetManager.getInstance(c).getAppWidgetIds(new ComponentName(c, Widget.class));
        return ids == null ? new int[0] : ids;
    }

    /** Is there one on the home screen? */
    static boolean on(Context c) { return ids(c).length > 0; }

    private static long nextDay = 0;

    /** Draws it again if anything it's drawn from has changed: the page's numbers, the board, the day, the phone's theme. */
    static void refresh(Context c) { refresh(c, false); }

    private static synchronized void refresh(Context c, boolean always) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        int[] ids = ids(c);
        if (ids.length == 0) return;
        JSONObject b = Board.read(c);
        org.json.JSONArray rows = b.optJSONArray("rows");
        String news = b.optString("news", "");
        // On the leaderboard: the three rows around you in place of the last two lines, and a week that's over until it's opened
        boolean race = rows != null && rows.length() > 1 && System.currentTimeMillis() < b.optLong("ends", 0) && news.isEmpty();
        turnAt(c, race ? b.optLong("ends", 0) : Long.MAX_VALUE);
        JSONObject s = Today.read(c);
        android.content.res.Configuration look = c.getResources().getConfiguration();
        String from = Today.today() + race + java.util.Arrays.toString(ids) + look.uiMode + look.fontScale + look.densityDpi + look.getLocales() + s + b;
        from = java.util.UUID.nameUUIDFromBytes(from.getBytes()).toString();
        android.content.SharedPreferences prefs = c.getSharedPreferences("app", Context.MODE_PRIVATE);
        if (!always && from.equals(prefs.getString("widgetDrawn", ""))) return;
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget);
        float dp = c.getResources().getDisplayMetrics().density;
        int day = Today.dayNumber(s), total = s.optInt("total", 100);
        boolean setUp = s.has("startDate"), isToday = Today.today().equals(s.optString("date"));
        int shown = Math.max(1, Math.min(day, total));
        int done = isToday ? s.optInt("tasksDone", 0) : 0, tasks = s.optInt("tasksTotal", 0);
        boolean crossed = setUp && tasks > 0 && done >= tasks;

        v.setImageViewBitmap(R.id.w_num, dayNumber(c, setUp ? String.valueOf(shown) : "100", crossed, dp));
        v.setContentDescription(R.id.w_num, setUp ? "Day " + shown + (crossed ? ", crossed off" : "") : "100 Days Hard");
        LocalDate now = LocalDate.now();
        v.setTextViewText(R.id.w_date, now.getDayOfWeek().getDisplayName(TextStyle.FULL, Locale.getDefault())
                + "  " + now.getDayOfMonth() + " " + now.getMonth().getDisplayName(TextStyle.SHORT, Locale.getDefault()));
        v.setTextViewText(R.id.w_of, setUp ? "Day of " + total : "Open the app to start");
        if (tasks > 0) {
            v.setImageViewBitmap(R.id.w_tasks, taskSquares(c, done, tasks, dp));
            v.setContentDescription(R.id.w_tasks, done + " of " + tasks + " tasks done");
            v.setViewVisibility(R.id.w_tasks, View.VISIBLE);
        } else v.setViewVisibility(R.id.w_tasks, View.GONE);

        int streak = isToday ? s.optInt("streak", 0) : s.optInt("streakYesterday", s.optInt("streak", 0));
        // Days crossed off come first, since that number never goes down; the run after it
        int all = Math.max(streak, s.optInt("crossed", 0));
        String line = all + (all == 1 ? " day crossed off" : " days crossed off") + (streak > 1 ? ", " + streak + " in a row" : "");
        if (race) v.setImageViewBitmap(R.id.w_board, Board.bars(c, rows, Math.round(300 * dp), 18 * dp));
        v.setViewVisibility(R.id.w_board, race ? View.VISIBLE : View.GONE);
        v.setTextViewText(R.id.w_streak, news.isEmpty() ? line : news);
        v.setViewVisibility(R.id.w_streak, !news.isEmpty() || (all > 0 && !race) ? View.VISIBLE : View.GONE);

        double kcal = Today.num(s, "kcal"), goal = s.optDouble("calorieGoal", 2500), protein = Today.num(s, "protein"), pg = s.optDouble("proteinGoal", 150);
        boolean lose = !"build".equals(s.optString("aim"));
        double scale = lose ? (goal + 100) * 1.1 : goal;
        String state = lose ? (kcal > goal + 100 ? "over" : kcal >= goal - 100 ? "met" : "under") : (kcal >= goal ? "met" : "under");
        v.setTextViewText(R.id.w_kcal, String.format(Locale.US, "%,d", Math.round(kcal)));
        v.setProgressBar(R.id.w_kcal_bar, 1000, (int) Math.min(1000, scale > 0 ? kcal / scale * 1000 : 0), false);
        v.setTextViewText(R.id.w_protein, Math.round(protein) + " g");
        v.setProgressBar(R.id.w_protein_bar, 1000, (int) Math.min(1000, pg > 0 ? protein / pg * 1000 : 0), false);
        if (Build.VERSION.SDK_INT >= 31) {
            // DESIGN.md: blue = not there yet, green = goal met, over the range = ink (red only ever means done)
            int color = "over".equals(state) ? INK : "met".equals(state) ? c.getColor(R.color.w_green) : c.getColor(R.color.w_blue);
            v.setColorStateList(R.id.w_kcal_bar, "setProgressTintList", ColorStateList.valueOf(color));
        }
        // Food tracking switched off in the app: no calorie or protein rows
        int food = s.optBoolean("food", true) ? View.VISIBLE : View.GONE;
        for (int id : new int[] {R.id.w_food, R.id.w_kcal_row, R.id.w_kcal_bar, R.id.w_protein_row, R.id.w_protein_bar}) v.setViewVisibility(id, food);
        // A countdown from Settings ("Exam week in 12 days", its first day on the right), worked out here so it moves on
        // each day even before the app opens. It shows until its day has passed, in the next goal's line.
        String cdName = s.optString("cdName", "").trim(), cdDate = s.optString("cdDate", "");
        long left = -1;
        LocalDate cd = null;
        try { if (!cdDate.isEmpty()) { cd = LocalDate.parse(cdDate); left = ChronoUnit.DAYS.between(now, cd); } } catch (Exception ignored) { }
        boolean counting = cd != null && left >= 0;
        if (counting) {
            String name = cdName.isEmpty() ? "Countdown" : cdName, lower = name.substring(0, 1).toLowerCase(Locale.getDefault()) + name.substring(1);
            if (left > 0) v.setImageViewBitmap(R.id.w_cd_num, countNumber(c, (int) left, dp));
            v.setViewVisibility(R.id.w_cd_num, left > 0 ? View.VISIBLE : View.GONE);
            v.setContentDescription(R.id.w_cd_num, left + (left == 1 ? " day" : " days") + " to " + lower);
            v.setTextViewText(R.id.w_count, left == 0 ? name + " starts" : "to " + lower);
            v.setTextViewText(R.id.w_count_day, "today"); // only on the day itself; otherwise everyone knows when it is
            v.setViewVisibility(R.id.w_count_day, left == 0 ? View.VISIBLE : View.GONE);
        }
        v.setViewVisibility(R.id.w_cd, counting ? View.VISIBLE : View.GONE);
        String next = s.optString("nextGoal", "");
        v.setTextViewText(R.id.w_next, next.isEmpty() ? "" : "Next: " + next);
        v.setViewVisibility(R.id.w_next, next.isEmpty() || race ? View.GONE : View.VISIBLE);

        PendingIntent open = PendingIntent.getActivity(c, 1, new Intent(c, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        v.setOnClickPendingIntent(R.id.w_root, open);
        m.updateAppWidget(ids, v);
        prefs.edit().putString("widgetDrawn", from).apply();
    }

    /** The day number and the countdown turn at midnight, and the board's rows go when its week ends. An alarm that waits
     *  for the phone to be awake does it, so nothing has to wake it (the widget used to ask for a redraw every 30 minutes,
     *  day and night). Everything else that changes comes with the page's numbers or the hourly SyncJob. */
    private static void turnAt(Context c, long ends) {
        long now = System.currentTimeMillis(), at = LocalDate.now().plusDays(1).atStartOfDay(java.time.ZoneId.systemDefault()).toInstant().toEpochMilli() + 1000;
        if (ends > now) at = Math.min(at, ends + 1000);
        if (at == nextDay && now < at) return;
        android.app.AlarmManager am = c.getSystemService(android.app.AlarmManager.class);
        if (am == null) return;
        am.setWindow(android.app.AlarmManager.RTC, at, 10 * 60 * 1000L, PendingIntent.getBroadcast(c, 2, new Intent(NEW_DAY, null, c, Widget.class),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        nextDay = at;
    }

    private static final int INK = 0xFF121212, RED = 0xFFD4202C;
    private static Typeface bodoni;

    /** The day number in Bodoni Moda, as on Today's sheet (widgets can't use the app's fonts, so it's drawn as a picture),
     *  struck through with one rising stroke of red marker when every task is done (the same curve as the app's .xmark). */
    static Bitmap dayNumber(Context c, String text, boolean crossed, float dp) {
        if (bodoni == null) {
            try { bodoni = c.getResources().getFont(R.font.bodoni_figures); } catch (Exception e) { bodoni = Typeface.SERIF; }
        }
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setTypeface(bodoni);
        p.setColor(INK);
        float h = 62 * dp;                       // the ImageView's height
        p.setTextSize(h * 1.02f);
        Rect b = new Rect();
        p.getTextBounds(text, 0, text.length(), b);
        int w = Math.max(1, (int) Math.ceil(p.measureText(text) + 4 * dp));
        Bitmap bm = Bitmap.createBitmap(w, (int) h, Bitmap.Config.ARGB_8888);
        Canvas cv = new Canvas(bm);
        float base = (h + b.height()) / 2f;     // centre the figures' height in the picture
        cv.drawText(text, 2 * dp, base, p);
        if (crossed) {
            Paint m = new Paint(Paint.ANTI_ALIAS_FLAG);
            m.setStyle(Paint.Style.STROKE);
            m.setStrokeCap(Paint.Cap.ROUND);
            m.setStrokeWidth(h * 0.09f);
            m.setColor(RED);
            m.setAlpha(225);
            Path path = new Path();
            path.moveTo(w * 0.04f, h * 0.62f);
            path.quadTo(w * 0.46f, h * 0.54f, w * 0.96f, h * 0.42f);
            cv.drawPath(path, m);
        }
        return bm;
    }

    /** The countdown's number in Bodoni ("12"), smaller than the day number, with "days" after it in the plain face. */
    static Bitmap countNumber(Context c, int n, float dp) {
        if (bodoni == null) {
            try { bodoni = c.getResources().getFont(R.font.bodoni_figures); } catch (Exception e) { bodoni = Typeface.SERIF; }
        }
        float h = 32 * dp, sp = c.getResources().getDisplayMetrics().scaledDensity;
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG), u = new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setTypeface(bodoni); p.setColor(INK); p.setTextSize(h * 1.02f);
        u.setTypeface(Typeface.create(Typeface.DEFAULT, Typeface.BOLD)); u.setColor(INK); u.setTextSize(13 * sp);
        String num = String.valueOf(n), unit = n == 1 ? " day" : " days";
        Rect b = new Rect();
        p.getTextBounds(num, 0, num.length(), b);
        float nw = p.measureText(num), uw = u.measureText(unit);
        int w = Math.max(1, (int) Math.ceil(nw + uw + 2 * dp));
        Bitmap bm = Bitmap.createBitmap(w, (int) h, Bitmap.Config.ARGB_8888);
        Canvas cv = new Canvas(bm);
        float base = (h + b.height()) / 2f;
        cv.drawText(num, 0, base, p);
        cv.drawText(unit, nw + 2 * dp, base, u);
        return bm;
    }

    /** One small square per task, red when done, like the squares beside the number on Today's sheet. */
    static Bitmap taskSquares(Context c, int done, int total, float dp) {
        int n = Math.min(total, 12);
        float sz = 10 * dp, gap = 3 * dp;
        Bitmap bm = Bitmap.createBitmap((int) Math.ceil(n * sz + (n - 1) * gap), (int) sz, Bitmap.Config.ARGB_8888);
        Canvas cv = new Canvas(bm);
        Paint p = new Paint();
        for (int i = 0; i < n; i++) {
            p.setColor(i < done ? RED : c.getColor(R.color.w_track));
            float x = i * (sz + gap);
            cv.drawRect(x, 0, x + sz, sz, p);
        }
        return bm;
    }
}
