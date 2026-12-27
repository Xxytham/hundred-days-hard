import { load } from "./lib.mjs"; import { squats } from "./squats.mjs"; import { situps } from "./situps.mjs"; import { nothing } from "./nothing.mjs";
const M = load(), kind = process.argv[2] || "squat", runs = +(process.argv[3] || 400), one = process.argv[4], from = +(process.env.SEED || 1);
const make = kind === "squat" ? squats : situps;
export function run(kind, s, more) {
  const at = [], dep = []; let notes = []; const feed = M.sense(kind, { rep: (t, i) => at.push([t, i]), depth: (p) => dep.push(p), note: (w) => notes.push(w) });
  for (const q of s) { feed(...q); if (more) more(q[0], dep[dep.length - 1]); } return { at, notes, dep };
}
if (one) {
  const s = make(+one), R = run(kind, s.s); console.log(s.n, "done", R.at.length, "counted", s.who, "D", (s.D || 0).toFixed(2), "down", s.down.toFixed(1), "bot", s.bot.toFixed(1), "up", s.up.toFixed(1), "top", s.top.toFixed(1), s.ph.fuse, JSON.stringify(s.ph.bias.map((x) => +x.toFixed(2))), R.notes.join(" "));
  const c = R.at.map((x) => x[0]); s.ends.forEach((e, k) => { const m = c.filter((t) => t > (k ? (s.ends[k - 1] + e) / 2 : 0) && t <= (s.ends[k + 1] ? (e + s.ends[k + 1]) / 2 : 1e12)); console.log("rep", k + 1, "ends", (e / 1000).toFixed(2), "counted", m.map((t) => ((t - e) / 1000).toFixed(2) + " " + R.at.find((x) => x[0] === t)[1].deep.toFixed(2)).join(" , ") || "MISSED"); });
} else {
  const t0 = Date.now(); let ex = 0, w1 = 0, err = 0, reps = 0, lag = [], bad = [], over = 0, under = 0, de = []; const by = {};
  for (let k = 0; k < runs; k++) {
    const s = make(from + k); let i = 0; const z = s.want || null, D = s.D; const R = run(kind, s.s, z ? (t, p) => { if (p != null) de.push(Math.abs(p - z(t))); } : null), c = R.at.length;
    const b = by[s.who + " " + s.ph.fuse] || (by[s.who + " " + s.ph.fuse] = [0, 0, 0, 0]); b[0]++; b[1] += s.n; b[2] += Math.abs(c - s.n); if (c === s.n) b[3]++;
    reps += s.n; err += Math.abs(c - s.n); if (c > s.n) over += c - s.n; else under += s.n - c; if (c === s.n) { ex++; R.at.forEach((x, k) => lag.push(x[0] - s.ends[k])); } else bad.push((from + k) + ":" + c + "/" + s.n); if (Math.abs(c - s.n) <= 1) w1++;
  }
  lag.sort((a, b) => a - b); const q = (p) => Math.round(lag[Math.floor(p * (lag.length - 1))]);
  console.log(kind, runs, "sets: exact", (100 * ex / runs).toFixed(1) + "%", "within 1", (100 * w1 / runs).toFixed(1) + "%", "reps right", (100 - 100 * err / reps).toFixed(2) + "%", "of", reps, "missed", under, "extra", over, "| counted", q(0.05), q(0.5), q(0.95), "ms after the end", de.length ? "| depth off by " + (de.reduce((a, b) => a + b, 0) / de.length).toFixed(3) : "", "|", ((Date.now() - t0) / 1000).toFixed(1) + "s");
  if (process.env.V) console.log(Object.entries(by).sort().map(([k, b]) => k + " " + b[3] + "/" + b[0] + " off " + (100 * b[2] / b[1]).toFixed(1) + "%").join("\n"));
  console.log("wrong:", bad.slice(0, 40).join(" "));
}
