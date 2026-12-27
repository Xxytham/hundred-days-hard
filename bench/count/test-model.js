// The number: what goes into app.html is the same (testNorm, testAge)
const TT_N = { // the middle of the population at 25, 35, 45, 55, 65 and 75: men, women; sd = how far people the same age are apart
  push: { m: [24, 18.5, 14, 10.7, 8.7, 6.5], f: [16.7, 15, 12, 8, 7, 5], sd: { m: 1.2, f: 1.4 }, root: true },
  sit: { m: [37.5, 33.2, 28.3, 23.4, 18.8, 14.5], f: [31.9, 25.4, 20.1, 15.2, 9.7, 7], sd: { m: 9, f: 9 } },
};
const kneeTo = (n, sex, knee) => sex === "f" ? (knee ? n : 1.306 * n + 9.2) : knee ? Math.max(n * 0.17, (n - 9.2) / 1.306) : n;
function mid(k, sex, a) { const l = TT_N[k][sex], x = Math.max(-1, Math.min(6, (a - 25) / 10)), i = Math.max(0, Math.min(4, Math.floor(x))), v = l[i] + (l[i + 1] - l[i]) * (x - i); return TT_N[k].root ? Math.sqrt(Math.max(0.5, v)) : Math.max(0.5, v); }
function testZ(r, sex, age) { const o = {}; ["push", "sit"].forEach((k) => { if (!(r[k] > 0)) return; const N = TT_N[k], n = k === "push" ? kneeTo(r[k], sex, r.knee) : r[k], v = N.root ? Math.sqrt(n) : n; o[k] = { z: Math.max(-2.5, Math.min(2.5, (v - mid(k, sex, age)) / N.sd[sex])), g: Math.max(0.02, (mid(k, sex, age - 10) - mid(k, sex, age + 10)) / 20 / N.sd[sex]) }; }); return o; }
function testAge(r, sex, age) { let a = 0, b = 1 / 100; const o = testZ(r, sex, age); Object.values(o).forEach((x) => { a += x.g * x.z; b += x.g * x.g; }); return Math.max(18, Math.min(80, age - a / b)); }
const cdf = (z) => { const t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989423 * Math.exp(-z * z / 2), p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p; };
function testPlace(r, sex, age) { const l = Object.values(testZ(r, sex, age)); if (!l.length) return null; const m = l.length, z = l.reduce((s, x) => s + x.z, 0) / m / Math.sqrt((1 + (m - 1) * 0.5) / m); return Math.max(1, Math.min(99, Math.round(100 * cdf(z)))); }
module.exports = { TT_N, mid, testAge, testPlace, testZ };
if (require.main === module) {
  const rnd = () => { let u = 0; for (let i = 0; i < 12; i++) u += Math.random(); return u - 6; }, R = (x) => x.toFixed(1), pc = (l, p) => l.slice().sort((a, b) => a - b)[Math.floor(p * (l.length - 1))];
  const make = (sex, age, fit, one = 0.6) => { const o = {}; ["push", "sit"].forEach((k) => { const N = TT_N[k], z = fit + one * rnd(); let v = mid(k, sex, age) + z * N.sd[sex]; v = N.root ? Math.max(0, v) ** 2 : Math.max(0, v); o[k] = Math.round(v); }); if (sex === "f") o.knee = true; return o; };
  console.log("the middle person"); for (const sex of ["m", "f"]) for (const a of [30, 40, 48, 58, 68, 75]) { const r = {}; ["push", "sit"].forEach((k) => { const v = mid(k, sex, a); r[k] = Math.round(TT_N[k].root ? v * v : v); }); if (sex === "f") r.knee = true; process.stdout.write(sex + a + " " + JSON.stringify(r) + " -> " + R(testAge(r, sex, a)) + "\n"); }
  console.log("a crowd (fitness sd .7, each thing sd .6): 5, 25, 50, 75, 95%"); for (const sex of ["m", "f"]) for (const a of [32, 48, 58, 68]) { const l = []; for (let i = 0; i < 4000; i++) l.push(testAge(make(sex, a, 0.7 * rnd()), sex, a)); console.log(sex, a, [0.05, 0.25, 0.5, 0.75, 0.95].map((p) => R(pc(l, p))).join("  ")); }
  console.log("the same person again next day (push ±1.5, sit ±2)"); { const d = []; for (let i = 0; i < 4000; i++) { const r = make("m", 55, 0.7 * rnd()), s = { push: Math.max(1, Math.round(r.push + 1.5 * rnd())), sit: Math.max(1, Math.round(r.sit + 2 * rnd())) }; d.push(Math.abs(Math.round(testAge(r, "m", 55)) - Math.round(testAge(s, "m", 55)))); } console.log("moves by", [0.5, 0.9, 0.99].map((p) => pc(d, p)).join(" / ")); }
  console.log("people over a challenge");
  for (const [n, sex, a, l] of [["58, nothing since school", "m", 58, [[3, 9], [6, 13], [10, 18], [13, 22], [17, 26]]], ["48, used to train", "m", 48, [[12, 22], [18, 26], [23, 30], [27, 33], [30, 36]]], ["52, on her knees", "f", 52, [[5, 8], [9, 12], [13, 16], [16, 20], [20, 23]]], ["40, fit already", "m", 40, [[35, 42], [38, 45], [40, 46], [42, 48], [45, 50]]], ["58, back trouble, no sit-ups", "m", 58, [[3, 0], [6, 0], [10, 0], [13, 0], [17, 0]]]])
    console.log(n + ":", l.map(([p, i]) => Math.round(testAge({ push: p, sit: i, knee: sex === "f" }, sex, a))).join(" -> "));
  console.log("one odd station: 48-year-old, all average", R(testAge({ push: 13, sit: 27 }, "m", 48)), "sit-ups counted as 1:", R(testAge({ push: 13, sit: 1 }, "m", 48)), "as 60:", R(testAge({ push: 13, sit: 60 }, "m", 48)));
  console.log("under 30, out of 100:", [[20, [30, 40]], [20, [40, 48]], [20, [10, 25]], [25, [24, 37]]].map(([a, [p, i]]) => a + ": " + testPlace({ push: p, sit: i }, "m", a)).join(", "));
}
