// Made-up data for the benchmark and the same-screens check. Nobody's real numbers: everything comes from a fixed
// random seed, laid out like a real install (see "Data shape" in CLAUDE.md).
const pad = (n) => String(n).padStart(2, "0");
export const iso = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
export const add = (s, n) => { const [y, m, d] = s.split("-").map(Number); return iso(new Date(y, m - 1, d + n)); };
function rng(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const PLAN = {
  push: [["Bench press", "chest", 135, 8], ["Incline dumbbell press", "chest", 50, 10], ["Cable fly", "chest", 30, 12], ["Overhead press", "shoulders", 85, 8], ["Lateral raise", "shoulders", 15, 14], ["Tricep pushdown", "triceps", 50, 12], ["Skullcrusher", "triceps", 55, 10], ["Push-ups", "chest", 0, 20], ["Plank", "abs", 0, 60]],
  pull: [["Lat pulldown", "back", 120, 10], ["Seated cable row", "back", 110, 10], ["Assisted pull-ups", "back", 60, 8], ["Barbell row", "back", 115, 8], ["Dumbbell curl", "biceps", 25, 10], ["Hammer curl", "biceps", 30, 10], ["Dead hang", "forearms", 0, 45], ["Hanging leg raise", "abs", 0, 12]],
  legs: [["Squat", "", 185, 6], ["Romanian deadlift", "", 155, 8], ["Leg press", "", 270, 10], ["Leg extension", "", 100, 12], ["Leg curl", "", 90, 12], ["Calf raise", "", 140, 15], ["Cable crunch", "abs", 70, 15]],
};
const NUTR = { carbs: 240, fat: 75, satFat: 20, transFat: 0.4, sugar: 60, fiber: 26, cholesterol: 280, sodium: 2400, potassium: 2900, calcium: 950, iron: 12, magnesium: 330, zinc: 11, vitA: 800, vitC: 85, vitD: 12, vitE: 11, vitK: 100, vitB6: 1.8, vitB12: 3, folate: 380, caffeine: 160 };

// today: "YYYY-MM-DD"; days: how much history, today included. Rounds are 100 days long.
export function seed({ today, days, board = true }) {
  const R = rng(days * 7919), near = (v, p) => v * (1 - p + R() * 2 * p), first = add(today, -(days - 1));
  const habits = [["workout", "Workout"], ["protein", "Hit protein goal"], ["water", "Drink 3 L of water"], ["steps", "10,000 steps"], ["sleep", "Get 8 hours of sleep"], ["read", "Read 10 pages"]].map(([id, name]) => ({ id, name }));
  const nRound = Math.floor((days - 1) / 100), start = add(first, nRound * 100);
  const settings = {
    startDate: start, totalDays: 100, calorieGoal: 2400, calorieAim: "lose", proteinGoal: 180, stepsTarget: 10000, sleepTarget: 8, workoutsTarget: 2, unit: "lb", habits,
    targetLog: [{ from: "0000-00-00", calorieGoal: 2500, calorieAim: "lose", proteinGoal: 170, stepsTarget: 9000, sleepTarget: 7.5, workoutsTarget: 1 }, { from: add(today, -40), calorieGoal: 2400, calorieAim: "lose", proteinGoal: 180, stepsTarget: 10000, sleepTarget: 8, workoutsTarget: 2 }],
    rounds: Array.from({ length: nRound }, (_, i) => ({ startDate: add(first, i * 100), totalDays: 100, endDate: add(first, i * 100 + 99), goals: [], split: "ppl" })),
    plans: Object.fromEntries(Object.entries(PLAN).map(([t, l]) => [t, l.map(([name, group]) => ({ name, group }))])),
    setupDone: true, groupsSorted: true, othersSorted: true, autoOffered: true, workoutOffered: true, notifAsked: true, seenRedesign: true, sex: "m", birthYear: 2000, rowing: true, healthSource: "samsung", lastExport: Date.parse(today + "T08:00:00"), updatedAt: 1,
    ...(board ? { board: { id: "benchbenchbe", key: "k".repeat(24), name: "Bench", v: 4, share: {} } } : { boardNo: true }),
  };
  const out = {}, types = ["push", "pull", "legs"];
  let wk = 0, uid = 0;
  for (let i = 0; i < days; i++) {
    const d = add(first, i), p = i / 400, last = i === days - 1, t0 = Date.parse(d + "T00:00:00"), lift = i % 7 !== 6 && !last;
    const type = types[wk % 3];
    const steps = Math.round(near(last ? 6200 : 10400, 0.18)), sleep = Math.round(near(475, 0.12)), kcal = Math.round(near(last ? 1300 : 2380, 0.08)), protein = Math.round(near(last ? 90 : 182, 0.1));
    const sessions = [];
    if (lift) sessions.push({ name: "Other workout", strength: true, start: t0 + 17 * 36e5, min: Math.round(near(62, 0.15)), kcal: Math.round(near(380, 0.2)), auto: false });
    if (i % 2 === 0) sessions.push({ name: "Walking", strength: false, start: t0 + 9 * 36e5, min: Math.round(near(36, 0.2)), kcal: 150, auto: true, walk: true, miles: +near(1.7, 0.2).toFixed(2), steps: Math.round(near(3600, 0.1)) });
    if (i % 3 === 1) sessions.push({ name: "Rowing machine", strength: false, row: true, start: t0 + 12 * 36e5, min: 22, sec: Math.round(near(1320, 0.03)), m: Math.round(near(5000, 0.02)), kcal: 240, auto: false, hr: 148, hrMax: 171 });
    const day = {
      kcal, protein, kcalSrc: "health", weight: i % 2 ? null : +(212 - i * 0.07 + R()).toFixed(1), workout: null, updatedAt: t0,
      habits: {}, autoTicks: {},
      health: { steps, sleepMin: sleep, deepMin: Math.round(sleep * 0.16), remMin: Math.round(sleep * 0.22), lightMin: Math.round(sleep * 0.62), sleepStart: t0 - 36e5 * 0.8, sleepEnd: t0 - 36e5 * 0.8 + sleep * 6e4, bodyFat: +(24 - i * 0.012).toFixed(1), bmr: 1900, sleepHr: Math.round(near(56, 0.06)), vo2: +(38 + p * 5 + R()).toFixed(1), spo2: 96, burned: Math.round(near(520, 0.2)), active: Math.round(near(510, 0.2)), nutr: Object.fromEntries(Object.entries(NUTR).map(([k, v]) => [k, +near(v, 0.25).toFixed(1)])), sessions,
        ...(i >= days - 2 ? { meals: [{ t: t0 + 8.5 * 36e5, meal: 1, kcal: 480, protein: 38, name: "Oats" }, { t: t0 + 12.6 * 36e5, meal: 2, kcal: 720, protein: 52, name: "Chicken bowl" }] } : {}) },
    };
    if (lift) {
      const n = Math.floor(wk / 3);
      day.workout = { type, saved: true, savedAt: t0 + 18.2 * 36e5, startedAt: t0 + 17 * 36e5, exercises: PLAN[type].map(([name, group, w, r]) => {
        const W = w ? Math.round((w * (1 + n * 0.012 * (0.6 + R() * 0.6))) / 5) * 5 : 0, up = w ? 0 : Math.floor(n / 3), sets = [0, 1, 2].map((k) => ({ w: W, r: Math.max(1, r + up - k + Math.round(R() * 2 - 1)), ...(k === 2 ? { rir: 1 } : {}) }));
        return { id: "e" + ++uid, name, unit: "lb", group, setList: sets, weight: sets[0].w, reps: sets[0].r, sets: 3 };
      }) };
      wk++;
    }
    habits.forEach((h, k) => { day.habits[h.id] = last ? k > 3 : i % 9 !== 4 || k !== 2; });
    out[d] = day;
  }
  const goals = { updatedAt: 1, list: [["Push-ups in one go", ["10", "20", "30", "40", "50"]], ["Pull-ups", ["1", "3", "5", "8", "10"]], ["Dead hang", ["0:30", "0:45", "1:00", "1:30"]], ["Running", ["0.5 mi", "1 mi", "2 mi", "5K"]]].map(([name, st], i) => ({ id: "g" + i, name, focus: "", steps: st.map((text, k) => ({ id: "s" + k, text, done: k < 2, doneDay: k < 2 ? 5 + k * 9 : null })) })) };
  return { settings, goals, days: out };
}

// What Health Connect hands back: every day in the range, as HealthReader sends it. bump > 0 changes today's numbers;
// "all" changes every day (a first sync, or a new phone).
export function healthDays(data, from, to, bump) {
  const out = {};
  Object.keys(data.days).filter((d) => d >= from && d <= to).forEach((d) => {
    const x = data.days[d], h = JSON.parse(JSON.stringify(x.health));
    out[d] = { ...h, kcal: x.kcal, protein: x.protein };
    if (bump === "all" || (bump && d === to)) { out[d].steps += bump === "all" ? 37 : bump * 211; out[d].kcal += 41; }
  });
  return out;
}

const names = ["Alex", "Sam", "Robin", "Kai", "Noor", "Jules", "Max", "Remy"];
export function board(today) { // the server's answer to /w/sync
  const [y, m, dd] = today.split("-").map(Number), dow = (new Date(y, m - 1, dd).getDay() + 6) % 7, week = add(today, -dow), R = rng(5);
  const days = (n) => Array.from({ length: 7 }, (_, i) => (i <= n ? [3 + Math.floor(R() * 4), 6, R() > 0.4 ? 1 : 0, R() > 0.8 ? 1 : 0] : [0, 0, 0, 0]));
  const rows = [{ p: "me", name: "Bench", d: days(dow), s: 0 }].concat(names.map((name, i) => ({ p: "p" + i, name, d: days(dow), s: 0, ...(i % 2 ? { watch: true } : {}) })));
  return { ok: true, now: 0, me: "me", week, no: 1, ends: 0, rows, wins: names.map((n, i) => ({ id: i + 1, p: "p" + i, k: "best", n: "Squat", v: 200 + i * 5, r: 5, u: "lb", d: week, c: i })), claps: [], given: [], last: null, contest: { k: "pushups", rows: [] } };
}
