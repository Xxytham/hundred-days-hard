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
                + "its backup file in Download/100 Days Hard. The one exception is the leaderboard, and only if you join it.\n\n"
                + "The leaderboard is optional. If you join it, everyone on it can see a nickname you pick, how many of your daily tasks "
                + "you did each day, your workouts and new bests as points, and whether your watch recorded your workouts. "
                + "Unless you switch them off, it also shows how much your weight has changed (never your weight), your new bests, "
                + "your days in a row, your rowing times, a mark while you are in a workout, and your best set in the week's contest. With leaderboard notifications on, the server also gets your time zone, so it knows what day it is for you. Your food, sleep, age and sex are never sent. The switches are in "
                + "Settings, under You and the challenge, Leaderboard. Turning one off removes it from the server, and leaving "
                + "deletes everything.\n\n"
                + "You can turn access off at any time in Health Connect.");
        ScrollView s = new ScrollView(this);
        s.addView(t);
        setContentView(s);
    }
}
