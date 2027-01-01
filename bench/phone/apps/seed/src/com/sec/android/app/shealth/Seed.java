package com.sec.android.app.shealth;
import android.app.Instrumentation; import android.os.*; import android.health.connect.*; import android.health.connect.datatypes.*; import android.health.connect.datatypes.units.*;
import java.time.*; import java.util.*; import java.util.concurrent.*;
/** Made-up data for the emulator, written as if by Samsung Health. */
public class Seed extends Instrumentation {
  Bundle args; Random r = new Random(7);
  @Override public void onCreate(Bundle b) { args = b; start(); }
  static Metadata m() { return new Metadata.Builder().setRecordingMethod(1).build(); }
  static Metadata m(Device d) { return new Metadata.Builder().setRecordingMethod(1).setDevice(d).build(); }
  @Override public void onStart() {
    int days = Integer.parseInt(args.getString("days", "30")), hrPer = Integer.parseInt(args.getString("hr", "144"));
    Bundle out = new Bundle(); List<android.health.connect.datatypes.Record> l = new ArrayList<>(); ZoneId z = ZoneId.systemDefault(); LocalDate today = LocalDate.now(); Instant now = Instant.now();
    try {
      int until = Integer.parseInt(args.getString("until", "1")); for (int d = days - 1; d >= until; d--) {
        Instant m = today.minusDays(d).atStartOfDay(z).toInstant();
        Instant s0 = m.minusSeconds(3600 - r.nextInt(3600)); List<SleepSessionRecord.Stage> st = new ArrayList<>(); Instant t = s0, e = s0.plusSeconds(25200); int[] ty = {4, 5, 6, 1};
        while (t.isBefore(e)) { Instant n = t.plusSeconds(1800); st.add(new SleepSessionRecord.Stage(t, n, ty[r.nextInt(4)])); t = n; }
        l.add(new SleepSessionRecord.Builder(m(), s0, e).setStages(st).build());
        for (int i = 0; i < 90; i++) { Instant a = m.plusSeconds(25200 + i * 600), b = a.plusSeconds(300); l.add(new StepsRecord.Builder(m(), a, b, 1 + r.nextInt(250)).build()); l.add(new DistanceRecord.Builder(m(), a, b, Length.fromMeters(r.nextInt(200))).build()); }
        for (int i = 0; i < 6; i++) { Instant a = m.plusSeconds(28800 + i * 7000); l.add(new NutritionRecord.Builder(m(), a, a.plusSeconds(60)).setEnergy(Energy.fromCalories(100000 + r.nextInt(500000))).setProtein(Mass.fromGrams(r.nextInt(50))).setTotalFat(Mass.fromGrams(r.nextInt(30))).setDietaryFiber(Mass.fromGrams(r.nextInt(9))).setMealType(1 + r.nextInt(4)).setMealName("Food " + i).build()); }
        for (int i = 0; i < 2; i++) { Instant a = m.plusSeconds(43200 + i * 14400), b = a.plusSeconds(1800); l.add(new ExerciseSessionRecord.Builder(m(), a, b, i == 0 ? ExerciseSessionType.EXERCISE_SESSION_TYPE_WALKING : ExerciseSessionType.EXERCISE_SESSION_TYPE_OTHER_WORKOUT).build()); l.add(new ActiveCaloriesBurnedRecord.Builder(m(), a, b, Energy.fromCalories(300000)).build()); l.add(new TotalCaloriesBurnedRecord.Builder(m(), a, b, Energy.fromCalories(350000)).build()); }
        if (d % 3 == 0) { Instant a = m.plusSeconds(64800); l.add(new ExerciseSessionRecord.Builder(m(), a, a.plusSeconds(1500), ExerciseSessionType.EXERCISE_SESSION_TYPE_ROWING_MACHINE).build()); }
        Instant a0 = m.plusSeconds(26000);
        l.add(new WeightRecord.Builder(m(), a0, Mass.fromGrams(90000 + r.nextInt(2000))).build()); l.add(new BodyFatRecord.Builder(m(), a0, Percentage.fromValue(25)).build()); l.add(new Vo2MaxRecord.Builder(m(), a0, 0, 38).build()); l.add(new BasalMetabolicRateRecord.Builder(m(), a0, Power.fromWatts(90)).build());
        for (int i = 0; i < 40; i++) l.add(new OxygenSaturationRecord.Builder(m(), m.plusSeconds(i * 600), Percentage.fromValue(95)).build());
        for (int i = 0; i < hrPer; i++) { Instant a = m.plusSeconds((long) i * 86400 / hrPer); List<HeartRateRecord.HeartRateSample> s = new ArrayList<>(); for (int k = 0; k < 10; k++) s.add(new HeartRateRecord.HeartRateSample(50 + r.nextInt(60), a.plusSeconds(k * 59))); l.add(new HeartRateRecord.Builder(m(), a, a.plusSeconds(590), s).build()); }
      }
      if (args.getString("just") != null) { l.clear(); l.add(new StepsRecord.Builder(m(), now.minusSeconds(900), now.minusSeconds(600), 777).build()); }
      if (args.getString("water") != null) { l.clear(); Instant a = now.minusSeconds(7200), e = a.plusSeconds(1800); List<ExerciseRoute.Location> g = new ArrayList<>(); for (int i = 0; i < 100; i++) g.add(new ExerciseRoute.Location.Builder(a.plusSeconds(i * 18), 42.35 + i * 0.0005, -71.1).build());
        l.add(new ExerciseSessionRecord.Builder(m(), a, e, ExerciseSessionType.EXERCISE_SESSION_TYPE_ROWING).setRoute(new ExerciseRoute(g)).build()); }
      // One walk of 35 minutes, 1.5 miles: all of it by the watch, and its minutes counted by the phone too, as Samsung Health writes both
      if (args.getString("twice") != null) { l.clear(); Instant a = now.minusSeconds(7200), e = a.plusSeconds(2100); Device w = new Device.Builder().setManufacturer("samsung").setModel("watch").setType(Device.DEVICE_TYPE_WATCH).build(), p = new Device.Builder().setManufacturer("samsung").setModel("phone").setType(Device.DEVICE_TYPE_PHONE).build();
        l.add(new ExerciseSessionRecord.Builder(m(w), a, e, ExerciseSessionType.EXERCISE_SESSION_TYPE_WALKING).build()); l.add(new DistanceRecord.Builder(m(w), a, e, Length.fromMeters(2414)).build()); l.add(new StepsRecord.Builder(m(w), a, e, 3400).build()); l.add(new ActiveCaloriesBurnedRecord.Builder(m(w), a, e, Energy.fromCalories(170000)).build());
        for (int i = 0; i < 35; i++) { Instant s = a.plusSeconds(i * 60); l.add(new DistanceRecord.Builder(m(p), s, s.plusSeconds(60), Length.fromMeters(62)).build()); l.add(new StepsRecord.Builder(m(p), s, s.plusSeconds(60), 90).build()); l.add(new ActiveCaloriesBurnedRecord.Builder(m(p), s, s.plusSeconds(60), Energy.fromCalories(4000)).build()); } }
      // Health Connect refuses records from the future
      HealthConnectManager h = getContext().getSystemService(HealthConnectManager.class); int bad = 0; String err = "";
      List<android.health.connect.datatypes.Record> ok = new ArrayList<>(); for (android.health.connect.datatypes.Record x : l) { Instant end = x instanceof IntervalRecord ? ((IntervalRecord) x).getEndTime() : ((InstantRecord) x).getTime(); if (end.isBefore(now)) ok.add(x); }
      long t0 = SystemClock.elapsedRealtime();
      for (int i = 0; i < ok.size(); i += 500) { CountDownLatch c = new CountDownLatch(1); String[] er = {null};
        h.insertRecords(ok.subList(i, Math.min(ok.size(), i + 500)), Runnable::run, new OutcomeReceiver<InsertRecordsResponse, HealthConnectException>() { public void onResult(InsertRecordsResponse x) { c.countDown(); } public void onError(HealthConnectException e) { er[0] = e.toString(); c.countDown(); } });
        c.await(120, TimeUnit.SECONDS); if (er[0] != null) { bad++; err = er[0]; } }
      out.putString("seeded", ok.size() + " records in " + (SystemClock.elapsedRealtime() - t0) + " ms, failed batches " + bad + " " + err);
    } catch (Throwable e) { out.putString("error", android.util.Log.getStackTraceString(e)); }
    finish(0, out);
  }
}
