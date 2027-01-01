package app.hundreddayshard;

import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.health.connect.HealthConnectException;
import android.health.connect.HealthConnectManager;
import android.health.connect.ReadRecordsRequestUsingFilters;
import android.health.connect.ReadRecordsResponse;
import android.health.connect.TimeInstantRangeFilter;
import android.health.connect.datatypes.ActiveCaloriesBurnedRecord;
import android.health.connect.datatypes.BasalMetabolicRateRecord;
import android.health.connect.datatypes.BodyFatRecord;
import android.health.connect.datatypes.Device;
import android.health.connect.datatypes.DistanceRecord;
import android.health.connect.datatypes.ExerciseRoute;
import android.health.connect.datatypes.ExerciseSessionRecord;
import android.health.connect.datatypes.ExerciseSessionType;
import android.health.connect.datatypes.HeartRateRecord;
import android.health.connect.datatypes.HeartRateVariabilityRmssdRecord;
import android.health.connect.datatypes.IntervalRecord;
import android.health.connect.datatypes.Metadata;
import android.health.connect.datatypes.NutritionRecord;
import android.health.connect.datatypes.OxygenSaturationRecord;
import android.health.connect.datatypes.Record;
import android.health.connect.datatypes.RestingHeartRateRecord;
import android.health.connect.datatypes.SleepSessionRecord;
import android.health.connect.datatypes.StepsRecord;
import android.health.connect.datatypes.TotalCaloriesBurnedRecord;
import android.health.connect.datatypes.Vo2MaxRecord;
import android.health.connect.datatypes.WeightRecord;
import android.health.connect.datatypes.units.Mass;
import android.os.Build;
import android.os.OutcomeReceiver;

import org.json.JSONArray;
import org.json.JSONObject;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.HashSet;
import java.util.IdentityHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.concurrent.Executor;
import java.util.function.Consumer;

/**
 * Reads what Samsung Health shares through Health Connect (Android 14+): daily food totals (calories, protein and the rest of the label),
 * body weight, steps, sleep and exercise sessions (with the calories burned during them), and the watch's body stats:
 * body fat, resting heart rate, heart rate variability, VO2 max, BMR, blood oxygen, and heart rate (averaged over each night's
 * sleep, a resting heart rate for watches that don't share one). Sleep also brings its deep, REM and light minutes and when the
 * night's sleep began and ended, and the day's calories burned come along. When the app is open it also reads today's and
 * yesterday's food entries one by one (time, meal, calories, protein), for the coach. Each type is read only if its
 * permission was granted.
 */
final class HealthReader {
    static final String NUTRITION = "android.permission.health.READ_NUTRITION";
    static final String WEIGHT = "android.permission.health.READ_WEIGHT";
    static final String STEPS = "android.permission.health.READ_STEPS";
    static final String SLEEP = "android.permission.health.READ_SLEEP";
    static final String EXERCISE = "android.permission.health.READ_EXERCISE";
    static final String ACTIVE_CAL = "android.permission.health.READ_ACTIVE_CALORIES_BURNED";
    static final String TOTAL_CAL = "android.permission.health.READ_TOTAL_CALORIES_BURNED";
    static final String DISTANCE = "android.permission.health.READ_DISTANCE";
    static final String BODY_FAT = "android.permission.health.READ_BODY_FAT";
    static final String RESTING_HR = "android.permission.health.READ_RESTING_HEART_RATE";
    static final String HRV = "android.permission.health.READ_HEART_RATE_VARIABILITY";
    static final String VO2 = "android.permission.health.READ_VO2_MAX";
    static final String HEART_RATE = "android.permission.health.READ_HEART_RATE";
    static final String SPO2 = "android.permission.health.READ_OXYGEN_SATURATION";
    static final String BMR = "android.permission.health.READ_BASAL_METABOLIC_RATE";
    // Without this, Health Connect only gives apps about 30 days from before they were first allowed (Android 15+).
    static final String HISTORY = "android.permission.health.READ_HEALTH_DATA_HISTORY";
    // And this lets the hourly background sync (SyncJob) read while the app is closed (Android 15+).
    static final String BACKGROUND = "android.permission.health.READ_HEALTH_DATA_IN_BACKGROUND";
    // GPS routes of other apps' sessions, for the distance of a row on the water (Android 15+). Android ignores an app that
    // asks for this one like the rest: it's given in Health Connect, or in its own question about one session
    // (MainActivity.Bridge.healthRoutes). So it isn't asked for, and it doesn't count as something not shared.
    static final String ROUTES = "android.permission.health.READ_EXERCISE_ROUTES";
    private static final boolean HAS_HISTORY = Build.VERSION.SDK_INT >= 35;
    static final String[] PERMISSIONS = HAS_HISTORY
            ? new String[] {NUTRITION, WEIGHT, STEPS, SLEEP, EXERCISE, ACTIVE_CAL, TOTAL_CAL, DISTANCE, BODY_FAT, RESTING_HR, HRV, VO2, HEART_RATE, SPO2, BMR, HISTORY, BACKGROUND, ROUTES}
            : new String[] {NUTRITION, WEIGHT, STEPS, SLEEP, EXERCISE, ACTIVE_CAL, TOTAL_CAL, DISTANCE, BODY_FAT, RESTING_HR, HRV, VO2, HEART_RATE, SPO2, BMR};
    static final String[] ASK = Arrays.stream(PERMISSIONS).filter(p -> !ROUTES.equals(p)).toArray(String[]::new);
    private static final String[] NAMES = {"food", "weight", "steps", "sleep", "workouts", "active calories", "calories burned", "distance",
            "body fat", "resting heart rate", "heart rate variability", "VO2 max", "heart rate", "blood oxygen", "BMR", "older history", "background updates", "exercise routes"};
    // Stats sent as the day's average rather than its latest reading.
    private static final HashSet<String> AVERAGED = new HashSet<>(Arrays.asList("hrv", "sleepHr", "spo2"));

    private static final Map<Integer, String> TYPES = new HashMap<>();
    // Session types that are lifting rather than cardio. One of these on the same day as a workout saved
    // in the app counts as that same workout.
    private static final List<Integer> STRENGTH = new ArrayList<>();
    static {
        TYPES.put(ExerciseSessionType.EXERCISE_SESSION_TYPE_BIKING, "Biking");
        TYPES.put(ExerciseSessionType.EXERCISE_SESSION_TYPE_BIKING_STATIONARY, "Stationary bike");
        TYPES.put(ExerciseSessionType.EXERCISE_SESSION_TYPE_SWIMMING_POOL, "Swimming");
        TYPES.put(ExerciseSessionType.EXERCISE_SESSION_TYPE_SWIMMING_OPEN_WATER, "Open-water swim");
        TYPES.put(ExerciseSessionType.EXERCISE_SESSION_TYPE_ROWING, "Rowing");
        TYPES.put(ExerciseSessionType.EXERCISE_SESSION_TYPE_ROWING_MACHINE, "Rowing machine");
        TYPES.put(ExerciseSessionType.EXERCISE_SESSION_TYPE_RACQUETBALL, "Racquetball");
        TYPES.put(ExerciseSessionType.EXERCISE_SESSION_TYPE_TENNIS, "Tennis");
        TYPES.put(ExerciseSessionType.EXERCISE_SESSION_TYPE_SKIING, "Skiing");
        TYPES.put(ExerciseSessionType.EXERCISE_SESSION_TYPE_SNOWBOARDING, "Snowboarding");
        TYPES.put(ExerciseSessionType.EXERCISE_SESSION_TYPE_HIKING, "Hiking");
        TYPES.put(ExerciseSessionType.EXERCISE_SESSION_TYPE_WALKING, "Walking");
        TYPES.put(ExerciseSessionType.EXERCISE_SESSION_TYPE_RUNNING, "Running");
        TYPES.put(ExerciseSessionType.EXERCISE_SESSION_TYPE_RUNNING_TREADMILL, "Treadmill run");
        TYPES.put(ExerciseSessionType.EXERCISE_SESSION_TYPE_ELLIPTICAL, "Elliptical");
        TYPES.put(ExerciseSessionType.EXERCISE_SESSION_TYPE_STAIR_CLIMBING, "Stairs");
        TYPES.put(ExerciseSessionType.EXERCISE_SESSION_TYPE_STAIR_CLIMBING_MACHINE, "Stair machine");
        TYPES.put(ExerciseSessionType.EXERCISE_SESSION_TYPE_HIGH_INTENSITY_INTERVAL_TRAINING, "HIIT");
        TYPES.put(ExerciseSessionType.EXERCISE_SESSION_TYPE_YOGA, "Yoga");
        TYPES.put(ExerciseSessionType.EXERCISE_SESSION_TYPE_PILATES, "Pilates");
        TYPES.put(ExerciseSessionType.EXERCISE_SESSION_TYPE_BADMINTON, "Badminton");
        TYPES.put(ExerciseSessionType.EXERCISE_SESSION_TYPE_SQUASH, "Squash");
        TYPES.put(ExerciseSessionType.EXERCISE_SESSION_TYPE_TABLE_TENNIS, "Table tennis");
        TYPES.put(ExerciseSessionType.EXERCISE_SESSION_TYPE_BASKETBALL, "Basketball");
        TYPES.put(ExerciseSessionType.EXERCISE_SESSION_TYPE_SOCCER, "Soccer");
        TYPES.put(ExerciseSessionType.EXERCISE_SESSION_TYPE_VOLLEYBALL, "Volleyball");
        TYPES.put(ExerciseSessionType.EXERCISE_SESSION_TYPE_BOXING, "Boxing");
        TYPES.put(ExerciseSessionType.EXERCISE_SESSION_TYPE_MARTIAL_ARTS, "Martial arts");
        TYPES.put(ExerciseSessionType.EXERCISE_SESSION_TYPE_DANCING, "Dancing");
        TYPES.put(ExerciseSessionType.EXERCISE_SESSION_TYPE_GOLF, "Golf");
        TYPES.put(ExerciseSessionType.EXERCISE_SESSION_TYPE_OTHER_WORKOUT, "Workout");
        TYPES.put(ExerciseSessionType.EXERCISE_SESSION_TYPE_STRENGTH_TRAINING, "Strength training");
        TYPES.put(ExerciseSessionType.EXERCISE_SESSION_TYPE_WEIGHTLIFTING, "Weightlifting");
        TYPES.put(ExerciseSessionType.EXERCISE_SESSION_TYPE_CALISTHENICS, "Calisthenics");
        STRENGTH.add(ExerciseSessionType.EXERCISE_SESSION_TYPE_OTHER_WORKOUT);
        STRENGTH.add(ExerciseSessionType.EXERCISE_SESSION_TYPE_STRENGTH_TRAINING);
        STRENGTH.add(ExerciseSessionType.EXERCISE_SESSION_TYPE_WEIGHTLIFTING);
        STRENGTH.add(ExerciseSessionType.EXERCISE_SESSION_TYPE_CALISTHENICS);
    }
    // What the food label says beyond calories and protein, each in its usual unit (grams × the factor: g, mg or µg).
    // Samsung Health shares whatever its food entries have; a nutrient no entry had that day is left out.
    private static final String[] NUTR = {"carbs", "fat", "satFat", "transFat", "sugar", "fiber", "cholesterol", "sodium", "potassium", "calcium",
            "iron", "magnesium", "zinc", "vitA", "vitC", "vitD", "vitE", "vitK", "vitB6", "vitB12", "folate", "caffeine"};
    private static final double[] NUTR_X = {1, 1, 1, 1, 1, 1, 1e3, 1e3, 1e3, 1e3, 1e3, 1e3, 1e3, 1e6, 1e3, 1e6, 1e3, 1e6, 1e3, 1e6, 1e6, 1e3};
    private static Mass[] nutrients(NutritionRecord n) {
        return new Mass[] {n.getTotalCarbohydrate(), n.getTotalFat(), n.getSaturatedFat(), n.getTransFat(), n.getSugar(), n.getDietaryFiber(),
                n.getCholesterol(), n.getSodium(), n.getPotassium(), n.getCalcium(), n.getIron(), n.getMagnesium(), n.getZinc(), n.getVitaminA(),
                n.getVitaminC(), n.getVitaminD(), n.getVitaminE(), n.getVitaminK(), n.getVitaminB6(), n.getVitaminB12(), n.getFolate(), n.getCaffeine()};
    }
    private static final String SAMSUNG_HEALTH = "com.sec.android.app.shealth";
    static final String GARMIN_CONNECT = "com.garmin.android.apps.connectmobile";
    /** The app whose numbers win when several share the same thing (Settings → Tracking; Samsung Health unless the page says Garmin Connect). */
    private static volatile String prefer = SAMSUNG_HEALTH;
    /** Which app's records to use: the chosen one, else Samsung Health, else Garmin Connect, else none (all of them). */
    private static String pref(Map<String, ?> origins) {
        if (origins.containsKey(prefer)) return prefer;
        if (origins.containsKey(SAMSUNG_HEALTH)) return SAMSUNG_HEALTH;
        if (origins.containsKey(GARMIN_CONNECT)) return GARMIN_CONNECT;
        return null;
    }

    private HealthReader() { }

    private static boolean has(Context c, String permission) {
        return c.checkSelfPermission(permission) == PackageManager.PERMISSION_GRANTED;
    }

    /** "granted" once any type is shared, so a partial grant still syncs what it can. */
    static String status(Context c) {
        if (Build.VERSION.SDK_INT < 34) return "unavailable";
        try {
            if (c.getSystemService(HealthConnectManager.class) == null) return "unavailable";
        } catch (Throwable t) {
            return "unavailable";
        }
        for (String p : PERMISSIONS) if (!HISTORY.equals(p) && !BACKGROUND.equals(p) && has(c, p)) return "granted";
        return "not_granted";
    }

    /** Can the hourly job read anything while the app is closed? Without that permission Health Connect only gives an app
     *  in the background its own records, and this app writes none. */
    static boolean inBackground(Context c) {
        return HAS_HISTORY && has(c, BACKGROUND) && "granted".equals(status(c));
    }

    /** Names of the types not shared yet, as a JSON array. */
    static String missing(Context c) {
        JSONArray out = new JSONArray();
        if (!"unavailable".equals(status(c))) {
            for (int i = 0; i < PERMISSIONS.length; i++) if (!has(c, PERMISSIONS[i])) out.put(NAMES[i]);
        }
        return out.toString();
    }

    // How much to read. The background sync reads only what the widget and goal notifications use; opening the app
    // adds what Today needs; the Stats tab reads the rest (the full food label, body and heart stats, overnight heart rate).
    static final int WIDGET = 0, TODAY = 1, STATS = 2;

    /** The permission, or null (skip this type) when it isn't needed at this scope. */
    private static String at(int scope, int need, String permission) { return scope >= need ? permission : null; }

    static void read(Context c, String fromIso, String toIso, int scope, Executor ex, Consumer<String> done) {
        prefer = "garmin".equals(c.getSharedPreferences("app", Context.MODE_PRIVATE).getString("healthSource", "")) ? GARMIN_CONNECT : SAMSUNG_HEALTH;
        if (!"granted".equals(status(c))) {
            done.accept("{\"ok\":false,\"error\":\"permission\"}");
            return;
        }
        Sync sync = new Sync(c, fromIso, toIso, scope, ex, done);
        ex.execute(sync::start);
    }

    /**
     * One read of everything its scope needs, one request after another: Health Connect answers an app one at a time, and
     * asking for several at once came out slower (measured on Android 15). Once everything is in, it's all worked out in one
     * go. Runs on `ex` only, which has to do one thing at a time.
     */
    private static final class Sync {
        private static final int MOST = 200000; // records of one type
        private final Context c;
        private final HealthConnectManager hcm;
        private final Executor ex;
        private final Consumer<String> done;
        private final String fromIso, toIso;
        private final int scope;
        private final ZoneId zone = ZoneId.systemDefault();
        private final Days days = new Days(zone);
        private final Instant start, end;
        private long noRouteAt = 0; // when the last row without a distance was, whose route can't be read
        private String noRoute = null; // and which one: Android's question about routes will be about it
        private final TimeInstantRangeFilter range, sleepRange;
        private final ArrayDeque<Runnable> waiting = new ArrayDeque<>();

        private final List<NutritionRecord> nutrition = new ArrayList<>();
        private final List<WeightRecord> weights = new ArrayList<>();
        private final List<StepsRecord> stepRecords = new ArrayList<>();
        private final List<SleepSessionRecord> sleeps = new ArrayList<>();
        private final List<ExerciseSessionRecord> sessions = new ArrayList<>();
        private final List<ActiveCaloriesBurnedRecord> active = new ArrayList<>();
        private final List<TotalCaloriesBurnedRecord> total = new ArrayList<>();
        private final List<DistanceRecord> distances = new ArrayList<>();
        private final List<BodyFatRecord> fat = new ArrayList<>();
        private final List<RestingHeartRateRecord> resting = new ArrayList<>();
        private final List<HeartRateVariabilityRmssdRecord> hrv = new ArrayList<>();
        private final List<Vo2MaxRecord> vo2 = new ArrayList<>();
        private final List<OxygenSaturationRecord> spo2 = new ArrayList<>();
        private final List<BasalMetabolicRateRecord> bmr = new ArrayList<>();
        private final List<HeartRateRecord> hearts = new ArrayList<>();
        private boolean allHearts = false; // every heart-rate record of the range came in (not cut short by an error or MOST)
        private final Map<ExerciseSessionRecord, List<HeartRateRecord>> rowHearts = new IdentityHashMap<>();

        Sync(Context c, String fromIso, String toIso, int scope, Executor ex, Consumer<String> done) {
            this.c = c; this.fromIso = fromIso; this.toIso = toIso; this.scope = scope; this.ex = ex; this.done = done;
            hcm = c.getSystemService(HealthConnectManager.class);
            start = LocalDate.parse(fromIso).atStartOfDay(zone).toInstant();
            end = LocalDate.parse(toIso).plusDays(1).atStartOfDay(zone).toInstant();
            range = between(start, end);
            // Sleep that ends on the first day started the evening before.
            sleepRange = between(start.minus(Duration.ofDays(1)), end);
        }

        private static TimeInstantRangeFilter between(Instant a, Instant b) {
            return new TimeInstantRangeFilter.Builder().setStartTime(a).setEndTime(b).build();
        }

        // ---------- asking ----------

        void start() {
            want(at(scope, TODAY, EXERCISE), ExerciseSessionRecord.class, range, sessions, all -> wantDistances());
            want(NUTRITION, NutritionRecord.class, range, nutrition, null);
            want(at(scope, TODAY, WEIGHT), WeightRecord.class, range, weights, null);
            want(STEPS, StepsRecord.class, range, stepRecords, null);
            want(SLEEP, SleepSessionRecord.class, sleepRange, sleeps, null);
            want(at(scope, TODAY, ACTIVE_CAL), ActiveCaloriesBurnedRecord.class, range, active, null);
            want(at(scope, TODAY, TOTAL_CAL), TotalCaloriesBurnedRecord.class, range, total, null);
            want(at(scope, STATS, BODY_FAT), BodyFatRecord.class, range, fat, null);
            want(at(scope, STATS, RESTING_HR), RestingHeartRateRecord.class, range, resting, null);
            want(at(scope, STATS, HRV), HeartRateVariabilityRmssdRecord.class, range, hrv, null);
            want(at(scope, STATS, VO2), Vo2MaxRecord.class, range, vo2, null);
            want(at(scope, STATS, SPO2), OxygenSaturationRecord.class, range, spo2, null);
            want(at(scope, STATS, BMR), BasalMetabolicRateRecord.class, range, bmr, null);
            want(at(scope, STATS, HEART_RATE), HeartRateRecord.class, sleepRange, hearts, all -> allHearts = all);
            next();
        }

        /** Distance is only used for walks and rows, so only the time around them is read (during() allows a minute either
         *  side). Ones less than a day apart go together: a day of distance takes about as long as one more request. */
        private void wantDistances() {
            List<ExerciseSessionRecord> used = new ArrayList<>();
            for (ExerciseSessionRecord w : sessions) if (isRow(w) || w.getExerciseType() == ExerciseSessionType.EXERCISE_SESSION_TYPE_WALKING) used.add(w);
            used.sort((x, y) -> x.getStartTime().compareTo(y.getStartTime()));
            Instant a = null, b = null;
            for (ExerciseSessionRecord w : used) {
                Instant s = w.getStartTime().minusSeconds(61), e = w.getEndTime().plusSeconds(61);
                if (a != null && s.isAfter(b.plusSeconds(86400))) { wantDistance(a, b); a = null; }
                if (a == null) { a = s; b = e; } else if (e.isAfter(b)) b = e;
            }
            if (a != null) wantDistance(a, b);
        }

        private void wantDistance(Instant a, Instant b) {
            want(at(scope, TODAY, DISTANCE), DistanceRecord.class, between(a.isBefore(start) ? start : a, b.isAfter(end) ? end : b), distances, null);
        }

        /** Lines up one record type, every page of it. Nothing if its permission is missing or it isn't needed (null).
         *  `then` hears whether all of it came in. */
        private <T extends Record> void want(String permission, Class<T> type, TimeInstantRangeFilter range, List<T> into, Consumer<Boolean> then) {
            if (permission == null || !has(c, permission)) return;
            waiting.add(() -> page(type, range, into, -1, then));
        }

        private <T extends Record> void page(Class<T> type, TimeInstantRangeFilter range, List<T> into, long token, Consumer<Boolean> then) {
            ReadRecordsRequestUsingFilters.Builder<T> b =
                    new ReadRecordsRequestUsingFilters.Builder<>(type).setTimeRangeFilter(range).setPageSize(5000);
            if (token != -1) b.setPageToken(token);
            try {
                hcm.readRecords(b.build(), ex, new OutcomeReceiver<ReadRecordsResponse<T>, HealthConnectException>() {
                    @Override
                    public void onResult(ReadRecordsResponse<T> res) {
                        into.addAll(res.getRecords());
                        long next = res.getNextPageToken();
                        if (next != -1 && into.size() < MOST) waiting.addFirst(() -> page(type, range, into, next, then));
                        else if (then != null) then.accept(next == -1);
                        next();
                    }

                    @Override
                    public void onError(HealthConnectException e) {
                        if (then != null) then.accept(false);
                        next();
                    }
                });
            } catch (Exception e) { // Health Connect is gone, or reading isn't allowed at all
                done.accept("{\"ok\":false,\"error\":\"read\"}");
            }
        }

        private boolean rowsRead = false;

        /** Asks for the next one, or works it all out once nothing is left to ask for. */
        private void next() {
            if (waiting.isEmpty() && !rowsRead) { rowsRead = true; wantRowHearts(); }
            if (!waiting.isEmpty()) { waiting.poll().run(); return; }
            String out;
            try { out = work(); } catch (Throwable t) { out = "{\"ok\":false,\"error\":\"read\"}"; } // something unreadable: say so, never take the app down
            SharedPreferences app = noRoute == null ? null : c.getSharedPreferences("app", Context.MODE_PRIVATE);
            if (app != null && !noRoute.equals(app.getString("rowRoute", ""))) app.edit().putString("rowRoute", noRoute).commit();
            done.accept(out);
        }

        /** Heart rate during each rowing session, the newest 80 at most, and during the newest 24 of the others from the last three weeks
         *  (v1.30: how hard a workout was; nothing shows it yet). Not for the widget. The Stats read already has every reading; otherwise
         *  it's asked for one session at a time, so a whole season of heart-rate samples is never read at once. */
        private void wantRowHearts() {
            if (!has(c, HEART_RATE)) return;
            List<ExerciseSessionRecord> rows = new ArrayList<>();
            List<ExerciseSessionRecord> others = new ArrayList<>();
            Instant lately = Instant.now().minusSeconds(21 * 86400L);
            for (ExerciseSessionRecord w : sessions) if (isRow(w)) rows.add(w); else if (scope >= TODAY && w.getStartTime().isAfter(lately)) others.add(w);
            if (rows.isEmpty() && others.isEmpty()) return;
            java.util.Comparator<ExerciseSessionRecord> newest = (x, y) -> y.getStartTime().compareTo(x.getStartTime());
            rows.sort(newest);
            others.sort(newest);
            rows = new ArrayList<>(rows.subList(0, Math.min(80, rows.size())));
            rows.addAll(others.subList(0, Math.min(24, others.size())));
            Timeline<HeartRateRecord> line = scope >= STATS && allHearts ? new Timeline<>(hearts) : null;
            for (ExerciseSessionRecord w : rows) {
                List<HeartRateRecord> got = new ArrayList<>();
                rowHearts.put(w, got);
                // Health Connect gives the records that start during the session (and, by version, on its last moment or not)
                if (line != null && line.sorted && !w.getEndTime().isAfter(end)) {
                    int i = line.first(w.getStartTime()), j = line.after(w.getEndTime());
                    if (j == i || line.at[j - 1] != w.getEndTime().toEpochMilli()) { got.addAll(hearts.subList(i, j)); continue; }
                }
                want(HEART_RATE, HeartRateRecord.class, between(w.getStartTime(), w.getEndTime()), got, null);
            }
        }

        // ---------- working it out ----------

        private String work() {
            // day -> app that wrote it -> totals
            Map<String, Map<String, double[]>> food = new TreeMap<>();
            // day -> app -> {each nutrient's total..., then whether any entry had it...}
            Map<String, Map<String, double[]>> nutr = new TreeMap<>();
            Map<String, Map<String, double[]>> steps = new TreeMap<>();
            Map<String, Map<String, double[]>> sleep = new TreeMap<>();
            Map<String, Double> weightKg = new HashMap<>();
            // day -> app that wrote it -> sessions
            Map<String, Map<String, JSONArray>> workouts = new TreeMap<>();
            // Body stats: name -> day -> app that wrote it -> {sum, count, latest time, latest value}
            Map<String, Map<String, Map<String, double[]>>> stats = new HashMap<>();
            // day -> app -> {deep, REM, light} sleep minutes, and day -> app -> calories burned (total, active)
            Map<String, Map<String, double[]>> stages = new TreeMap<>();
            Map<String, Map<String, double[]>> burned = new TreeMap<>();
            // day -> app -> {minutes, start, end} of the day's longest sleep (the night, counted on the morning it ends)
            Map<String, Map<String, double[]>> nights = new TreeMap<>();
            // Today's and yesterday's food entries, one by one (only when the app is open): day -> app -> entries. Both days
            // are always sent while food is shared, even with no entries, so a deleted entry doesn't linger.
            Map<String, Map<String, JSONArray>> meals = new TreeMap<>();
            if (scope >= TODAY && has(c, NUTRITION)) {
                LocalDate last = LocalDate.parse(toIso);
                for (LocalDate d = last.minusDays(1); !d.isAfter(last); d = d.plusDays(1)) {
                    if (d.toString().compareTo(fromIso) >= 0) meals.put(d.toString(), new HashMap<>());
                }
            }

            for (NutritionRecord n : nutrition) {
                String day = days.of(n.getStartTime()), origin = origin(n.getMetadata());
                double[] t = slot(food, day, origin, 3);
                if (n.getEnergy() != null) t[0] += n.getEnergy().getInCalories();
                if (n.getProtein() != null) { t[1] += n.getProtein().getInGrams(); t[2] = 1; }
                Map<String, JSONArray> mealDay = meals.get(day);
                if (mealDay != null) {
                    // One entry: when, which meal Samsung Health filed it under (1 breakfast, 2 lunch, 3 dinner, 4 snack;
                    // left out when unknown), its calories and protein, and its name if it has one.
                    try {
                        JSONObject o = new JSONObject();
                        o.put("t", n.getStartTime().toEpochMilli());
                        int meal = n.getMealType();
                        if (meal > 0) o.put("meal", meal);
                        if (n.getEnergy() != null) o.put("kcal", Math.round(n.getEnergy().getInCalories() / 1000.0));
                        if (n.getProtein() != null) o.put("protein", Math.round(n.getProtein().getInGrams() * 10) / 10.0);
                        String name = n.getMealName();
                        if (name != null && !name.trim().isEmpty()) o.put("name", name.trim().length() > 40 ? name.trim().substring(0, 40) : name.trim());
                        mealDay.computeIfAbsent(origin, k -> new JSONArray()).put(o);
                    } catch (Exception ignored) { }
                }
                if (scope < STATS) continue; // the rest of the label is only for the Stats tab
                Mass[] ms = nutrients(n);
                double[] u = slot(nutr, day, origin, NUTR.length * 2);
                for (int i = 0; i < NUTR.length; i++) if (ms[i] != null) { u[i] += ms[i].getInGrams() * NUTR_X[i]; u[NUTR.length + i] = 1; }
            }

            Map<String, Instant> latest = new HashMap<>();
            for (WeightRecord w : weights) {
                String day = days.of(w.getTime());
                if (!latest.containsKey(day) || w.getTime().isAfter(latest.get(day))) {
                    latest.put(day, w.getTime());
                    weightKg.put(day, w.getWeight().getInGrams() / 1000.0);
                }
            }

            for (StepsRecord s : stepRecords) slot(steps, days.of(s.getStartTime()), origin(s.getMetadata()), 1)[0] += s.getCount();

            for (SleepSessionRecord n : sleeps) {
                // Count sleep on the morning it ends, minus time awake.
                String day = days.of(n.getEndTime()), origin = origin(n.getMetadata());
                double min = Duration.between(n.getStartTime(), n.getEndTime()).toMinutes();
                // When the night began and ended (the day's longest sleep), for bedtime and wake-up time
                double[] nt = slot(nights, day, origin, 3);
                if (min > nt[0]) { nt[0] = min; nt[1] = n.getStartTime().toEpochMilli(); nt[2] = n.getEndTime().toEpochMilli(); }
                double[] stg = slot(stages, day, origin, 3);
                for (SleepSessionRecord.Stage st : n.getStages()) {
                    int type = st.getType();
                    double sm = Duration.between(st.getStartTime(), st.getEndTime()).toMinutes();
                    if (type == SleepSessionRecord.StageType.STAGE_TYPE_SLEEPING_DEEP) stg[0] += sm;
                    else if (type == SleepSessionRecord.StageType.STAGE_TYPE_SLEEPING_REM) stg[1] += sm;
                    else if (type == SleepSessionRecord.StageType.STAGE_TYPE_SLEEPING_LIGHT) stg[2] += sm;
                    if (type == SleepSessionRecord.StageType.STAGE_TYPE_AWAKE
                            || type == SleepSessionRecord.StageType.STAGE_TYPE_AWAKE_IN_BED
                            || type == SleepSessionRecord.StageType.STAGE_TYPE_AWAKE_OUT_OF_BED) min -= sm;
                }
                slot(sleep, day, origin, 1)[0] += Math.max(0, min);
            }

            sessions(workouts);

            for (BodyFatRecord r : fat) stat(stats, "bodyFat", r.getTime(), r.getMetadata(), r.getPercentage().getValue());
            for (RestingHeartRateRecord r : resting) stat(stats, "restHr", r.getTime(), r.getMetadata(), r.getBeatsPerMinute());
            for (HeartRateVariabilityRmssdRecord r : hrv) stat(stats, "hrv", r.getTime(), r.getMetadata(), r.getHeartRateVariabilityMillis());
            for (Vo2MaxRecord r : vo2) stat(stats, "vo2", r.getTime(), r.getMetadata(), r.getVo2MillilitersPerMinuteKilogram());
            for (OxygenSaturationRecord r : spo2) stat(stats, "spo2", r.getTime(), r.getMetadata(), r.getPercentage().getValue());
            // Health Connect stores BMR as power; 1 watt over a day is about 20.65 kcal.
            for (BasalMetabolicRateRecord r : bmr) stat(stats, "bmr", r.getTime(), r.getMetadata(), r.getBasalMetabolicRate().getInWatts() * 86400 / 4184.0);
            sleepHeart(stats);
            for (TotalCaloriesBurnedRecord r : total) slot(burned, days.of(r.getStartTime()), origin(r.getMetadata()), 2)[0] += r.getEnergy().getInCalories() / 1000.0;
            for (ActiveCaloriesBurnedRecord r : active) slot(burned, days.of(r.getStartTime()), origin(r.getMetadata()), 2)[1] += r.getEnergy().getInCalories() / 1000.0;
            return toJson(food, nutr, weightKg, steps, sleep, workouts, stats, stages, burned, nights, meals, fromIso);
        }

        private void sessions(Map<String, Map<String, JSONArray>> workouts) {
            Timeline<StepsRecord> stepLine = new Timeline<>(stepRecords);
            Timeline<ActiveCaloriesBurnedRecord> activeLine = new Timeline<>(active);
            Timeline<TotalCaloriesBurnedRecord> totalLine = new Timeline<>(total);
            Timeline<DistanceRecord> distanceLine = new Timeline<>(distances);
            for (ExerciseSessionRecord w : sessions) {
                try {
                    JSONObject o = new JSONObject();
                    int type = w.getExerciseType();
                    o.put("name", TYPES.containsKey(type) ? TYPES.get(type) : "Workout");
                    o.put("strength", STRENGTH.contains(type));
                    o.put("start", w.getStartTime().toEpochMilli());
                    Duration length = Duration.between(w.getStartTime(), w.getEndTime());
                    o.put("min", length.toMinutes());
                    // Calories recorded inside the session's time window (a minute of slack either side)
                    double kcal = once(w, activeLine.during(w), r -> r.getEnergy().getInCalories() / 1000.0);
                    if (kcal <= 0) kcal = once(w, totalLine.during(w), r -> r.getEnergy().getInCalories() / 1000.0);
                    if (kcal > 0) o.put("kcal", Math.round(kcal));
                    o.put("auto", w.getMetadata().getRecordingMethod() == Metadata.RECORDING_METHOD_AUTOMATICALLY_RECORDED);
                    // Steps taken during the workout: the page counts the day's other steps as walking.
                    long n = Math.round(once(w, stepLine.during(w), r -> r.getCount()));
                    if (n > 0) o.put("steps", n);
                    o.put("sec", length.getSeconds());
                    if (isRow(w)) {
                        // Rowing: the metres rowed, for the page's rowing times and 2,000 m prediction.
                        o.put("row", true);
                        double m = once(w, distanceLine.during(w), r -> r.getDistance().getInMeters());
                        // On the water a watch often keeps only the GPS track: the distance is worked out from it
                        boolean track = false;
                        try {
                            if (w.hasRoute() && w.getRoute() != null) {
                                List<ExerciseRoute.Location> pts = w.getRoute().getRouteLocations();
                                track = pts.size() > 1;
                                if (m <= 0) for (int i = 1; i < pts.size(); i++) m += metres(pts.get(i - 1), pts.get(i));
                            }
                            else if (w.hasRoute() && m <= 0 && w.getStartTime().toEpochMilli() >= noRouteAt) {
                                noRouteAt = w.getStartTime().toEpochMilli();
                                noRoute = w.getMetadata().getId();
                            }
                        } catch (Exception ignored) { }
                        if (m > 0) o.put("m", Math.round(m));
                        // A row on the water: "Rowing" (not the machine) with a GPS track, or one the app called outdoor
                        if (type == ExerciseSessionType.EXERCISE_SESSION_TYPE_ROWING && (track || w.hasRoute())) o.put("water", true);
                    }
                    rowHeart(w, o);
                    if (type == ExerciseSessionType.EXERCISE_SESSION_TYPE_WALKING) {
                        // Walks only count as cardio from a mile up, so send their distance (steps are the
                        // fallback when no distance was recorded).
                        o.put("walk", true);
                        double m = once(w, distanceLine.during(w), r -> r.getDistance().getInMeters());
                        if (m > 0) o.put("miles", Math.round(m / 1609.344 * 100) / 100.0);
                    }
                    workouts.computeIfAbsent(days.of(w.getStartTime()), k -> new HashMap<>()).computeIfAbsent(origin(w.getMetadata()), k -> new JSONArray()).put(o);
                } catch (Exception ignored) { }
            }
        }

        // Average and highest heart rate during a session, and how many minutes were spent in each ten beats ("bpm": {"120": 9, "130": 14}).
        // A reading counts until the next one, for two minutes at most: a watch that lost touch hasn't measured the rest.
        private void rowHeart(ExerciseSessionRecord w, JSONObject o) throws Exception {
            List<HeartRateRecord> list = rowHearts.get(w);
            if (list == null) return;
            Instant s = w.getStartTime(), e = w.getEndTime();
            long sum = 0, max = 0;
            int n = 0;
            TreeMap<Long, Long> at = new TreeMap<>();
            for (HeartRateRecord h : list) for (HeartRateRecord.HeartRateSample hs : h.getSamples()) {
                if (hs.getTime().isBefore(s) || hs.getTime().isAfter(e)) continue;
                long b = hs.getBeatsPerMinute();
                sum += b; n++; if (b > max) max = b;
                at.put(hs.getTime().toEpochMilli(), b);
            }
            if (n == 0) return;
            o.put("hr", Math.round((double) sum / n));
            o.put("hrMax", max);
            TreeMap<Long, Double> in = new TreeMap<>();
            for (Map.Entry<Long, Long> x : at.entrySet()) {
                Long next = at.higherKey(x.getKey());
                in.merge(x.getValue() / 10 * 10, Math.min(120000L, (next == null ? e.toEpochMilli() : next) - x.getKey()) / 60000.0, Double::sum);
            }
            JSONObject bpm = new JSONObject();
            for (Map.Entry<Long, Double> x : in.entrySet()) if (x.getValue() >= 0.5) bpm.put(String.valueOf(x.getKey()), Math.round(x.getValue()));
            if (bpm.length() > 0) o.put("bpm", bpm);
        }

        // Resting heart rate the way watches measure it: the average while asleep, counted on the morning the night ends.
        private void sleepHeart(Map<String, Map<String, Map<String, double[]>>> stats) {
            if (hearts.isEmpty()) return;
            Timeline<HeartRateRecord> line = new Timeline<>(hearts);
            for (SleepSessionRecord n : sleeps) {
                Instant s = n.getStartTime(), e = n.getEndTime();
                for (int i = line.first(s.minusMillis(line.longest)), j = line.after(e); i < j; i++) {
                    HeartRateRecord h = hearts.get(i);
                    if (h.getEndTime().isBefore(s) || h.getStartTime().isAfter(e)) continue;
                    long sum = 0, last = 0;
                    int k = 0;
                    for (HeartRateRecord.HeartRateSample hs : h.getSamples()) {
                        if (hs.getTime().isBefore(s) || hs.getTime().isAfter(e)) continue;
                        last = hs.getBeatsPerMinute(); sum += last; k++;
                    }
                    if (k == 0) continue;
                    double[] t = stat(stats, "sleepHr", days.of(e), origin(h.getMetadata()));
                    t[0] += sum; t[1] += k;
                    if (e.toEpochMilli() >= t[2]) { t[2] = e.toEpochMilli(); t[3] = last; }
                }
            }
        }

        private void stat(Map<String, Map<String, Map<String, double[]>>> stats, String name, Instant when, Metadata meta, double value) {
            double[] t = stat(stats, name, days.of(when), origin(meta));
            t[0] += value; t[1]++;
            if (when.toEpochMilli() >= t[2]) { t[2] = when.toEpochMilli(); t[3] = value; }
        }

        private static double[] stat(Map<String, Map<String, Map<String, double[]>>> stats, String name, String day, String origin) {
            return stats.computeIfAbsent(name, k -> new HashMap<>()).computeIfAbsent(day, k -> new HashMap<>()).computeIfAbsent(origin, k -> new double[4]);
        }
    }

    /** The day a moment falls on. Records come in time order, so nearly every one is on the same day as the one before. */
    private static final class Days {
        private final ZoneId zone;
        private long from = 1, to = 0; // the last day looked up, in seconds
        private String day;

        Days(ZoneId zone) { this.zone = zone; }

        String of(Instant t) {
            long s = t.getEpochSecond();
            if (s >= from && s < to) return day;
            LocalDate d = t.atZone(zone).toLocalDate();
            day = d.toString();
            from = d.atStartOfDay(zone).toEpochSecond();
            to = d.plusDays(1).atStartOfDay(zone).toEpochSecond();
            if (to - from != 86400) to = from; // the clocks change that day: looked up every time
            return day;
        }
    }

    /** Records in time order, so the ones around a session are found without going through them all. Health Connect sends
     *  them in order; if it ever doesn't, every record is looked at. */
    private static final class Timeline<T extends IntervalRecord> {
        final List<T> all;
        final long[] at;
        final boolean sorted;
        long longest = 0; // the longest record, ms

        Timeline(List<T> all) {
            this.all = all;
            at = new long[all.size()];
            boolean ok = true;
            for (int i = 0; i < at.length; i++) {
                T r = all.get(i);
                at[i] = r.getStartTime().toEpochMilli();
                longest = Math.max(longest, r.getEndTime().toEpochMilli() - at[i] + 1);
                if (i > 0 && at[i] < at[i - 1]) ok = false;
            }
            sorted = ok;
        }

        /** The first record starting at t or later (0 when they aren't in order). */
        int first(Instant t) { return sorted ? find(t.toEpochMilli()) : 0; }
        /** The first record starting after t (the end when they aren't in order). */
        int after(Instant t) { return sorted ? find(t.toEpochMilli() + 1) : at.length; }

        private int find(long ms) {
            int lo = 0, hi = at.length;
            while (lo < hi) { int m = (lo + hi) >>> 1; if (at[m] < ms) lo = m + 1; else hi = m; }
            return lo;
        }

        /** The records inside a session, give or take a minute. */
        List<T> during(ExerciseSessionRecord w) {
            Instant s = w.getStartTime().minusSeconds(60), e = w.getEndTime().plusSeconds(60);
            List<T> out = new ArrayList<>();
            for (int i = first(s), j = after(e); i < j; i++) {
                T r = all.get(i);
                if (!r.getStartTime().isBefore(s) && !r.getEndTime().isAfter(e)) out.add(r);
            }
            return out;
        }
    }

    /** What was measured during a workout, once, however many apps and devices wrote it down. */
    private static <T extends IntervalRecord> double once(ExerciseSessionRecord w, List<T> in, java.util.function.ToDoubleFunction<T> v) {
        List<Once.Rec> l = new ArrayList<>();
        for (T r : in) {
            Device d = r.getMetadata().getDevice();
            l.add(new Once.Rec(r.getStartTime().toEpochMilli(), r.getEndTime().toEpochMilli(), v.applyAsDouble(r), origin(r.getMetadata()),
                d == null ? "" : d.getType() + "," + d.getManufacturer() + "," + d.getModel()));
        }
        return Once.of(l, w.getStartTime().toEpochMilli(), w.getEndTime().toEpochMilli(), origin(w.getMetadata()));
    }

    private static boolean isRow(ExerciseSessionRecord w) {
        int type = w.getExerciseType();
        return type == ExerciseSessionType.EXERCISE_SESSION_TYPE_ROWING || type == ExerciseSessionType.EXERCISE_SESSION_TYPE_ROWING_MACHINE;
    }

    private static String origin(Metadata meta) {
        String o = meta.getDataOrigin().getPackageName();
        return o == null ? "" : o;
    }

    // Metres between two GPS points (haversine)
    private static double metres(ExerciseRoute.Location a, ExerciseRoute.Location b) {
        double r = 6371000, la1 = Math.toRadians(a.getLatitude()), la2 = Math.toRadians(b.getLatitude());
        double dl = la2 - la1, dn = Math.toRadians(b.getLongitude() - a.getLongitude());
        double h = Math.sin(dl / 2) * Math.sin(dl / 2) + Math.cos(la1) * Math.cos(la2) * Math.sin(dn / 2) * Math.sin(dn / 2);
        return 2 * r * Math.asin(Math.min(1, Math.sqrt(h)));
    }

    private static double[] slot(Map<String, Map<String, double[]>> map, String day, String origin, int size) {
        return map.computeIfAbsent(day, k -> new HashMap<>()).computeIfAbsent(origin, k -> new double[size]);
    }

    /** The chosen app's numbers when it wrote any that day, so data copied into two apps isn't counted twice. */
    private static double[] pick(Map<String, double[]> origins, int size) {
        String k = pref(origins);
        if (k != null) return origins.get(k);
        double[] sum = new double[size];
        for (double[] t : origins.values()) for (int i = 0; i < size; i++) sum[i] = i == 2 ? Math.max(sum[i], t[i]) : sum[i] + t[i];
        return sum;
    }

    private static JSONObject day(JSONObject days, String key) throws Exception {
        JSONObject d = days.optJSONObject(key);
        if (d == null) { d = new JSONObject(); days.put(key, d); }
        return d;
    }

    private static String toJson(Map<String, Map<String, double[]>> food, Map<String, Map<String, double[]>> nutr, Map<String, Double> weightKg,
                                 Map<String, Map<String, double[]>> steps, Map<String, Map<String, double[]>> sleep,
                                 Map<String, Map<String, JSONArray>> workouts, Map<String, Map<String, Map<String, double[]>>> stats,
                                 Map<String, Map<String, double[]>> stages, Map<String, Map<String, double[]>> burned,
                                 Map<String, Map<String, double[]>> nights, Map<String, Map<String, JSONArray>> meals, String fromIso) {
        try {
            JSONObject days = new JSONObject();
            for (Map.Entry<String, Map<String, double[]>> e : food.entrySet()) {
                double[] t = pick(e.getValue(), 3);
                JSONObject d = day(days, e.getKey());
                d.put("kcal", Math.round(t[0] / 1000.0)); // Health Connect stores energy in small calories
                if (t[2] > 0) d.put("protein", Math.round(t[1]));
            }
            for (Map.Entry<String, Map<String, double[]>> e : nutr.entrySet()) {
                int n = NUTR.length;
                String k = pref(e.getValue());
                double[] t = k != null ? e.getValue().get(k) : null;
                if (t == null) {
                    t = new double[n * 2];
                    for (double[] o : e.getValue().values()) for (int i = 0; i < n * 2; i++) t[i] = i < n ? t[i] + o[i] : Math.max(t[i], o[i]);
                }
                JSONObject j = new JSONObject();
                for (int i = 0; i < n; i++) if (t[n + i] > 0) j.put(NUTR[i], Math.round(t[i] * 10) / 10.0);
                if (j.length() > 0) day(days, e.getKey()).put("nutr", j);
            }
            for (Map.Entry<String, Double> e : weightKg.entrySet()) day(days, e.getKey()).put("weightKg", e.getValue());
            for (Map.Entry<String, Map<String, double[]>> e : steps.entrySet()) day(days, e.getKey()).put("steps", Math.round(pick(e.getValue(), 1)[0]));
            for (Map.Entry<String, Map<String, double[]>> e : sleep.entrySet()) {
                if (e.getKey().compareTo(fromIso) >= 0) day(days, e.getKey()).put("sleepMin", Math.round(pick(e.getValue(), 1)[0]));
            }
            for (Map.Entry<String, Map<String, JSONArray>> e : workouts.entrySet()) {
                Map<String, JSONArray> origins = e.getValue();
                String k = pref(origins);
                JSONArray list = k != null ? origins.get(k) : new JSONArray();
                if (k == null) for (JSONArray a : origins.values()) for (int i = 0; i < a.length(); i++) list.put(a.get(i));
                else {
                    // Rows from other apps (a rowing machine's own app, say) are kept too, unless the chosen app
                    // already has a session at that time.
                    for (Map.Entry<String, JSONArray> o : origins.entrySet()) {
                        if (o.getKey().equals(k)) continue;
                        for (int i = 0; i < o.getValue().length(); i++) {
                            JSONObject r = o.getValue().optJSONObject(i);
                            if (r == null || !r.optBoolean("row")) continue;
                            long s0 = r.optLong("start"), s1 = s0 + r.optLong("sec") * 1000;
                            boolean clash = false;
                            for (int j = 0; j < list.length(); j++) {
                                JSONObject q = list.optJSONObject(j);
                                if (q == null) continue;
                                long q0 = q.optLong("start"), q1 = q0 + Math.max(q.optLong("sec"), q.optLong("min") * 60) * 1000;
                                if (s0 < q1 && q0 < s1) { clash = true; break; }
                            }
                            if (!clash) list.put(r);
                        }
                    }
                }
                day(days, e.getKey()).put("sessions", list);
            }
            for (Map.Entry<String, Map<String, double[]>> e : stages.entrySet()) {
                if (e.getKey().compareTo(fromIso) < 0) continue;
                double[] t = pick(e.getValue(), 3);
                if (t[0] + t[1] + t[2] <= 0) continue; // a night without stages
                JSONObject d = day(days, e.getKey());
                d.put("deepMin", Math.round(t[0])); d.put("remMin", Math.round(t[1])); d.put("lightMin", Math.round(t[2]));
            }
            for (Map.Entry<String, Map<String, double[]>> e : nights.entrySet()) {
                if (e.getKey().compareTo(fromIso) < 0) continue;
                // The chosen app's night if it has one, else the longest any app recorded
                String k = pref(e.getValue());
                double[] t = k != null ? e.getValue().get(k) : null;
                if (t == null) for (double[] o : e.getValue().values()) if (t == null || o[0] > t[0]) t = o;
                if (t == null || t[0] <= 0) continue;
                JSONObject d = day(days, e.getKey());
                d.put("sleepStart", (long) t[1]); d.put("sleepEnd", (long) t[2]);
            }
            for (Map.Entry<String, Map<String, JSONArray>> e : meals.entrySet()) {
                Map<String, JSONArray> origins = e.getValue();
                String k = pref(origins);
                JSONArray list = k != null ? origins.get(k) : new JSONArray();
                if (k == null) for (JSONArray a : origins.values()) for (int i = 0; i < a.length(); i++) list.put(a.get(i));
                day(days, e.getKey()).put("meals", list);
            }
            for (Map.Entry<String, Map<String, double[]>> e : burned.entrySet()) {
                double[] t = pick(e.getValue(), 2);
                JSONObject d = day(days, e.getKey());
                if (t[0] > 0) d.put("burned", Math.round(t[0]));
                if (t[1] > 0) d.put("active", Math.round(t[1]));
            }
            // HRV is the day's average (the watch measures it through the night); the rest are the day's latest reading.
            for (Map.Entry<String, Map<String, Map<String, double[]>>> m : stats.entrySet()) {
                boolean avg = AVERAGED.contains(m.getKey());
                for (Map.Entry<String, Map<String, double[]>> e : m.getValue().entrySet()) {
                    Map<String, double[]> origins = e.getValue();
                    String k = pref(origins);
                    double[] t = k != null ? origins.get(k) : null;
                    if (t == null) for (double[] o : origins.values()) if (t == null || o[2] > t[2]) t = o;
                    if (t == null || t[1] == 0) continue;
                    double v = avg ? t[0] / t[1] : t[3];
                    day(days, e.getKey()).put(m.getKey(), Math.round(v * 10) / 10.0);
                }
            }
            JSONObject out = new JSONObject();
            out.put("ok", true);
            out.put("days", days);
            return out.toString();
        } catch (Exception ex) {
            return "{\"ok\":false,\"error\":\"format\"}";
        }
    }
}
