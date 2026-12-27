// Runs the counter over cached sessions: node run.mjs [squat|situp|nothing|nosit ...]; P='{"x":1}' overrides tuning numbers
import fs from "node:fs"; import { load, DIR } from "./lib.mjs";
const M = load(), kinds = process.argv.slice(2), P = process.env.P ? JSON.parse(process.env.P) : null;
for (const K of kinds.length ? kinds : ["squat", "nothing"]) {
  let runs = 0, ex = 0, w1 = 0, err = 0, reps = 0, over = 0, under = 0, false0 = 0; const by = {}, wrong = [], lag = [], notes = {}, t0 = Date.now(); let dsum = 0, dn = 0, falseBy = {};
  for (const f of fs.readdirSync(DIR + "cache").filter((x) => x.startsWith(K + "-") && x.endsWith(".json"))) {
    const buf = fs.readFileSync(DIR + "cache/" + f.replace(".json", ".bin")), a = new Float64Array(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length));
    for (const s of JSON.parse(fs.readFileSync(DIR + "cache/" + f))) {
      if (process.env.EV && s.seed % +process.env.EV) continue;
      if (process.env.ONE && s.seed !== +process.env.ONE) continue;
      const at = [], nt = []; let p = 0; const kind = K === "nothing" || K === "dad" ? "squat" : K === "nosit" ? "situp" : K, on = { rep: (t, i) => at.push([t, i]), depth: (x) => { p = x; }, note: (w) => nt.push(w) }; if (P) on.P = P; let i0 = 0; if (s.go) { const w = []; for (; i0 < s.len && a[(s.at + i0) * 8] < s.go; i0++) { const j = (s.at + i0) * 8; w.push([a[j], a[j + 1], a[j + 2], a[j + 3], a[j + 4], a[j + 5], a[j + 6]]); } on.recent = w; } const feed = M.sense(kind, on);
      let zmin = 1e9, top = 0; for (let i = i0; i < s.len; i++) { const j = (s.at + i) * 8; feed(a[j], a[j + 1], a[j + 2], a[j + 3], a[j + 4], a[j + 5], a[j + 6]); if (s.n && a[j] > s.ends[0] && a[j] < s.ends[s.n - 1]) { const want = K === "squat" || K === "dad" ? -a[j + 7] / s.D : a[j + 7]; dsum += Math.abs(p - Math.max(0, Math.min(1, want))); dn++; } }
      const c = at.length, key = s.who + (K === "nothing" || K === "nosit" ? "" : " " + s.fuse), b = by[key] || (by[key] = [0, 0, 0, 0]); runs++; reps += s.n; err += Math.abs(c - s.n); b[0]++; b[1] += s.n; b[2] += Math.abs(c - s.n); if (c === s.n) { ex++; b[3]++; s.ends.forEach((e, k) => lag.push(at[k][0] - e)); } else wrong.push(s.seed + ":" + c + "/" + s.n); if (Math.abs(c - s.n) <= 1) w1++;
      if (c > s.n) over += c - s.n; else under += s.n - c; nt.forEach((w) => (notes[s.who + " " + w] = (notes[s.who + " " + w] || 0) + 1));
      if (process.env.ONE) { console.log(K, s.seed, s.who, s.fuse, "D", s.D, JSON.stringify(s.info || ""), c + "/" + s.n); s.ends.forEach((e, k) => { const m = at.filter((x) => x[0] > (k ? (s.ends[k - 1] + e) / 2 : 0) && x[0] <= (s.ends[k + 1] ? (e + s.ends[k + 1]) / 2 : 1e12)); console.log(k + 1, (e / 1000).toFixed(2), m.map((x) => ((x[0] - e) / 1000).toFixed(2) + " d" + x[1].deep.toFixed(2) + " " + (x[1].ms / 1000).toFixed(1)).join(" , ") || "MISSED"); }); if (!s.n) console.log(at.map((x) => (x[0] / 1000).toFixed(2) + " " + x[1].deep.toFixed(2) + " " + x[1].ms).join(" , ")); }
    }
  }
  lag.sort((x, y) => x - y); const q = (p) => Math.round(lag[Math.floor(p * (lag.length - 1))] || 0);
  console.log(K, runs, "exact", (100 * ex / runs).toFixed(1) + "%", "within1", (100 * w1 / runs).toFixed(1) + "%", reps ? "reps right " + (100 - 100 * err / reps).toFixed(2) + "% of " + reps : "", "missed", under, "extra", over, "lag", q(0.05), q(0.5), q(0.95), "depth err", (dsum / dn).toFixed(3), ((Date.now() - t0) / 1000).toFixed(1) + "s");
  if (process.env.V || K.startsWith("no")) console.log(Object.entries(by).sort().map(([k, b]) => k + " " + b[3] + "/" + b[0] + (b[2] ? " off " + b[2] : "")).join(" | "));
  if (process.env.V) console.log("notes", JSON.stringify(notes)); if (!process.env.Q) console.log("wrong", wrong.slice(0, 50).join(" "));
}
