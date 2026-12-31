package app.hundreddayshard;

import android.app.Activity;
import android.os.Bundle;
import android.widget.ScrollView;
import android.widget.TextView;

/** Shown by Health Connect when you ask why 100 Days Hard wants health data. */
public class PrivacyActivity extends Activity {
    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        TextView t = new TextView(this);
        int pad = (int) (24 * getResources().getDisplayMetrics().density);
        t.setPadding(pad, pad, pad, pad);
        t.setTextSize(16);
        t.setText("How 100 Days Hard uses your health data\n\n"
                + "The app reads your daily nutrition (calories and protein), body weight, steps, sleep, workouts (with the calories burned and distance covered during them), "
                + "and body stats from your watch (body fat, BMR, heart rate, resting heart rate, heart rate variability, VO2 max and blood oxygen) "
                + "from Health Connect, so you don't have to type in what Samsung Health already knows, "
                + "and so your daily tasks can tick themselves.\n\n"
                + "It only reads. It never writes to Health Connect. The numbers stay on this phone, in the app and in "
                + "its backup files in Download/100 Days Hard, and in Drive if you switch that on. The one exception is the head to head, and only if you pair with someone.\n\n"
                + "A head to head is between two or three phones that paired in the same room. The others see your first name, how many of your daily tasks "
                + "you did each day, your workouts and, as points, how hard each one was and how much better than the last (never the heart rate itself), new bests, days in a row, rowing times and your best set in the week's contest, whether you logged food and landed on your target (as points, never what or how much), "
                + "the goals you set, how far along they are and the best sets behind them (a body weight goal only as how much is left to go), "
                + "and, unless you switch them off, how much your weight has changed or has left to go (never your weight) and your workout as it goes, set by set. It is locked on your phone, for each of them on its own, and can only be opened on theirs: "
                + "the server that passes it on can't read it. What you eat, your sleep, heart rate, age and sex are never sent. Leaving, in Settings under Leaderboard, deletes what you shared.\n\n"
                + "You can turn access off at any time in Health Connect.");
        ScrollView s = new ScrollView(this);
        s.addView(t);
        setContentView(s);
    }
}
