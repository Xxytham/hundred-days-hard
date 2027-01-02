// The drawing: sample data, nothing saved.
"use strict";
const DAYNAMES = ["Friday", "Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday"];
const weekday = (d) => DAYNAMES[(((d - TODAY) % 7) + 7) % 7];
const num = (n) => Math.round(n).toLocaleString("en-US"), hm = (m) => Math.floor(m / 60) + " h " + String(Math.round(m % 60)).padStart(2, "0") + " m";
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/* ---------- 34 made-up days ---------- */
const MISS = { 5: ["steps", "water"], 6: ["sleep", "steps", "pages"], 13: ["work", "protein"], 14: ["sleep"], 20: ["steps", "water", "pages"], 27: ["protein"] };
const TASKS = ["sleep", "steps", "protein", "work", "water", "pages"];
const past = {};
for (let d = 1; d <= TODAY; d++) {
  const m = MISS[d] || [], no = (k) => m.includes(k);
  past[d] = {
    miss: m, steps: Math.round(no("steps") ? 4200 + rnd() * 4300 : 10020 + rnd() * rnd() * 7200), sleep: Math.round(no("sleep") ? 330 + rnd() * 90 : 481 + rnd() * 52), protein: Math.round(no("protein") ? 118 + rnd() * 40 : 181 + rnd() * 24),
    kcal: Math.round(d % 9 === 4 ? 2600 + rnd() * 330 : 2310 + rnd() * 180), weight: Math.round((209.6 - d * .235 + (rnd() - .5) * 1.7) * 10) / 10, power: 0, heart: Math.round(59 - d * .19 + (rnd() - .5) * 2.4),
    work: no("work") ? 1 : 2, water: !no("water"), pages: !no("pages"), lift: ["Push day", "Pull day", "Legs"][d % 3],
  };
  past[d].power = Math.max(0, Math.round((d * .43 + (rnd() - .4) * 1.6) * 10) / 10);
}
Object.assign(past[TODAY], { steps: 7412, sleep: 492, protein: 118, kcal: 1480, weight: 201.4, power: 14.2, heart: 52, work: 1, water: false, pages: false, lift: "Pull day" }); past[1].power = 0;
const now = past[TODAY];
const wk = { done: 16, of: 21, exs: [
  { n: "Lat pulldown", last: [[120, 10], [120, 9], [120, 8]], sets: [[125, 10]], plan: [[125, 10], [125, 9], [125, 8]] },
  { n: "Dumbbell curl", last: [[25, 10], [25, 10], [25, 8]], sets: [], plan: [[30, 9], [30, 8], [25, 10]] }], i: 0, before: [["Pull-ups", "+10 lb × 8"], ["Barbell row", "155 × 9"], ["Seated cable row", "115 × 10"], ["Face pull", "50 × 14"], ["Shrug", "185 × 12"]], over: false };
let rest0 = Date.now() - 72000;

/* ---------- what's left today, top to bottom ---------- */
const left = [
  { id: "kcal", big: () => num(now.kcal), small: "kcal, aim 2,300–2,500", self: true },
  { id: "protein", big: () => num(now.protein), small: "of 180 g of protein", self: true, goal: 180 },
  { id: "steps", big: () => num(now.steps), small: "of 10,000 steps", self: true, goal: 10000 },
  { id: "water", big: () => "3", small: "L of water" },
  { id: "pages", big: () => "10", small: "pages of reading" },
];
const part = (t) => (t.goal ? clamp(now[t.id] / t.goal, 0, 1) : now[t.id] === true ? 1 : 0);
const share = () => (1 + (wk.over ? 1 : .5 + .5 * (wk.done - 15) / 6 * .8) + left.reduce((a, t) => a + (t.id === "kcal" ? 0 : part(t)), 0)) / 6;
const tasksDone = () => 1 + (wk.over ? 1 : 0) + left.filter((t) => t.id !== "kcal" && t.gone).length;
let finished = false;

/* ---------- sizes ---------- */
const L = {}; let tz = 1;
function measure() {
  const st = $("stage"); W = st.clientWidth; H = st.clientHeight; dpr = Math.min(3, devicePixelRatio || 1);
  cv.width = W * dpr; cv.height = H * dpr;
  const probe = document.createElement("span"); probe.textContent = "0"; probe.style.cssText = "position:absolute;visibility:hidden;font:100px/1 monospace"; st.append(probe); tz = clamp(probe.offsetHeight / 100, 1, 2); probe.remove();
  const cs = getComputedStyle(document.documentElement), low = H < 780, big = Math.min(tz, 1.3);
  const safeB = parseFloat(getComputedStyle(document.querySelector("nav")).paddingBottom) || 0;
  L.bar = 58 + safeB; L.bh = low ? 78 : 90; L.rh = clamp((H - 470) / 6.6, 48, 64); L.r1 = low ? 98 : 114; L.r2 = low ? 90 : 104; L.top = 20 + (safeB ? 24 : 0); L.nc = Math.round(100 * big);
  for (const [k, v] of Object.entries({ bar: L.bar, bh: L.bh, rh: L.rh, r1: L.r1, r2: L.r2, top: L.top, nc: L.nc })) document.documentElement.style.setProperty("--" + k, v + "px");
  g.font = "800 100px 'Bodoni Moda'"; const m = g.measureText("34"), base = (100 - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent;
  probe.style.cssText = "position:absolute;visibility:hidden;font:800 100px/1 'Bodoni Moda';letter-spacing:-.035em"; probe.textContent = "34"; st.append(probe); L.dW = probe.offsetWidth / 100 / tz; probe.remove();
  L.dTop = (base - m.actualBoundingBoxAscent) / 100; L.dH = m.actualBoundingBoxAscent / 100;
  const room = rowsTop(5) - L.top - 30 - 22 - 54 * big - 22; // the number, then the coach's two lines, then what's left
  L.num = Math.min(room / L.dH, W * .7 / L.dW); L.ny = L.top + 38;
  L.coach = L.ny + L.num * L.dH + 22;
  document.documentElement.style.setProperty("--tz", tz);
  L.pic = { y: L.top + 84 * Math.min(big, 1.15), s: Math.min(W - 32, H * .44) }; $("pic").style.cssText = "top:" + (L.pic.y - 10) + "px;height:" + (L.pic.s + 26) + "px"; $("list").style.top = L.pic.y + L.pic.s + 22 + "px";
}
const rowsTop = (n) => H - L.bar - (wk.over ? 0 : L.bh) - n * L.rh - 8;
const nowLevel = () => { if (finished) return 1; const n = left.filter((t) => !t.gone).length; return clamp(Math.min(H * share(), rowsTop(n) - 14) / H, 0, 1); };
const setTop = () => H - L.bar - L.bh - L.r1 - L.r2 - 40;
const setLevel = () => (setTop() - 10) * clamp(wk.done / wk.of, 0, 1) / H;

/* ---------- where the squares go ---------- */
const HIST = [
  { id: "days", n: "Days", v: () => String(crossed()), kind: "grid", t: () => crossed() + " crossed off, " + run() + " in a row", p: () => (finished ? "Your longest yet" : "One more is your longest yet") },
  { id: "power", n: "Strength", v: () => "14%<small>up</small>", kind: "line", t: () => "Strength", p: () => "Up 14% since day 1", f: (v) => "+" + v + "%" },
  { id: "weight", n: "Weight", v: () => "201.4<small>lb</small>", kind: "line", t: () => "Weight", p: () => "Down " + (past[1].weight - 201.4).toFixed(1) + " lb since day 1", f: (v) => v.toFixed(1) },
  { id: "steps", n: "Steps", v: () => num(now.steps), kind: "bar", goal: 10000, t: () => "Steps", f: num },
  { id: "sleep", n: "Sleep", v: () => hm(now.sleep), kind: "bar", goal: 480, t: () => "Sleep", f: hm, g: "8 h" },
  { id: "protein", n: "Protein", v: () => num(now.protein) + "<small>g</small>", kind: "bar", goal: 180, t: () => "Protein", f: (v) => v + " g" },
  { id: "kcal", n: "Calories", v: () => num(now.kcal), kind: "bar", goal: 2300, top: 2500, t: () => "Calories", f: num },
  { id: "heart", n: "Resting heart rate", v: () => "52", kind: "line", t: () => "Resting heart rate", p: () => "Down 7 since day 1", f: (v) => String(v) },
  { id: "goals", n: "Goals", v: () => "Pull-ups 8", kind: "steps", t: () => "Pull-ups in one go", p: () => "Next is 10" },
  { id: "water", n: "Water", v: () => "31<small>days</small>", kind: "grid", t: () => "3 L of water", p: () => "Done on " + count((x) => x.water) + " of " + TODAY + " days", has: (x) => x.water },
  { id: "pages", n: "Reading", v: () => "31<small>days</small>", kind: "grid", t: () => "10 pages read", p: () => "Done on " + count((x) => x.pages) + " of " + TODAY + " days", has: (x) => x.pages },
];
HIST.find((m) => m.id === "water").v = () => count((x) => x.water) + "<small>days</small>"; HIST.find((m) => m.id === "pages").v = () => count((x) => x.pages) + "<small>days</small>";
const count = (f) => { let n = 0; for (let d = 1; d <= TODAY; d++) if (f(past[d])) n++; return n; };
const crossed = () => 27 + (finished ? 1 : 0), run = () => (finished ? 7 : 6);
const metric = (id) => HIST.find((m) => m.id === id), met = (m, v) => v >= m.goal && (!m.top || v <= m.top);
for (let i = 1; i <= DAYS; i++) day.push(actor());
for (let i = 0; i < 12; i++) extra.push(actor());

function lay(o, d, t, wait, snap) { // at full screen only the others jump into place: the one you're in stays put until the camera leaves it
  if (snap && d === focus) { for (const k of ["x", "y", "w", "h"]) if (k in t) { o[k].set(t[k]); } const r = { ...t }; delete r.x; delete r.y; delete r.w; delete r.h; put(o, r); } else put(o, t, wait, snap);
}
function cellAt(d) { const s = L.pic.s, gap = 3, c = Math.floor((s - gap * 9) / 10), x0 = Math.round((W - c * 10 - gap * 9) / 2), i = d - 1; return { x: x0 + (i % 10) * (c + gap), y: Math.round(L.pic.y) + Math.floor(i / 10) * (c + gap), w: c, h: c }; }
const dayShare = (d) => (d === TODAY ? (finished ? 1 : share()) : d < TODAY ? 1 - past[d].miss.length / 6 : 0);
function arrange(id, snap) {
  const m = metric(id), P = L.pic, top = P.y + 40, base = P.y + P.s - 24, vals = []; for (let d = 1; d <= TODAY; d++) vals.push(past[d][id]);
  chart = { line: m.kind === "line", goal: null, notes: [] }; let showLines = 0; words.to(0); ring.to(m.kind === "grid" ? 1 : 0);
  for (const e of extra) put(e, { a: 0 }, 0, snap);
  if (m.kind === "grid") for (let d = 1; d <= DAYS; d++) lay(day[d], d, { ...cellAt(d), f: m.has ? (d <= TODAY && m.has(past[d]) ? 1 : 0) : dayShare(d), a: 1, c: "cell", tag: "", rc: "" }, snap ? 0 : d * 2.2, snap);
  if (m.kind === "bar") {
    const gap = 3, bw = Math.floor((W - 32 - gap * (TODAY - 1)) / TODAY), x0 = Math.round((W - bw * TODAY - gap * (TODAY - 1)) / 2), max = Math.max(...vals, m.goal) * 1.02, hh = (v) => Math.max(2, v / max * (base - top));
    for (let d = 1; d <= DAYS; d++) {
      if (d > TODAY) { lay(day[d], d, { a: 0, f: 0 }, 0, snap); continue; }
      const v = past[d][id], ok = met(m, v), h = hh(v); lay(day[d], d, { x: x0 + (d - 1) * (bw + gap), y: base - h, w: bw, h, f: ok ? 1 : 0, a: 1, c: ok ? "cell" : d === TODAY ? "ink" : "missed", tag: "", rc: "" }, snap ? 0 : d * 6, snap);
    }
    chart.goal = base - hh(m.goal); showLines = 1; chart.notes = [{ t: "Day 1", x: 16, y: base + 20 }, { t: "Today", x: W - 16, y: base + 20, end: true }];
  }
  if (m.kind === "line") {
    const lo = Math.min(...vals), hi = Math.max(...vals), s = 6, yy = (v) => base - 12 - (v - lo) / (hi - lo || 1) * (base - top - 24);
    for (let d = 1; d <= DAYS; d++) { if (d > TODAY) { lay(day[d], d, { a: 0, f: 0 }, 0, snap); continue; } const z = d === TODAY ? 12 : s, cx = 22 + (d - 1) / (TODAY - 1) * (W - 44); lay(day[d], d, { x: cx - z / 2, y: yy(vals[d - 1]) - z / 2, w: z, h: z, f: 0, a: 1, c: "ink", tag: "", rc: "" }, snap ? 0 : d * 5, snap); }
    showLines = 1; const up = vals[0] > vals[TODAY - 1]; chart.notes = [{ t: m.f(vals[0]), x: 16, y: yy(vals[0]) + (up ? -14 : 26) }, { t: "Day 1", x: 16, y: base + 20 }, { t: "Today", x: W - 16, y: base + 20, end: true }];
  }
  if (m.kind === "steps") {
    const l = [1, 3, 5, 8, 10, 12, 15], ok = 4, n = l.length, gap = 4, z = Math.floor((W - 32 - gap * (n - 1)) / n), rise = (base - top - z) / (n - 1);
    for (let d = 1; d <= DAYS; d++) { const i = d - (TODAY - n + 1); if (i < 0 || i >= n) { lay(day[d], d, { a: 0 }, 0, snap); continue; } lay(day[d], d, { x: 16 + i * (z + gap), y: base - z - i * rise, w: z, h: z, f: i < ok ? 1 : 0, a: 1, c: i === ok ? "missed" : "cell", tag: String(l[i]), val: "", tcol: i < ok ? null : "ink", rc: "" }, snap ? 0 : i * 40, snap); }
    words.to(1);
  }
  lines.to(showLines); if (snap) lines.set(0).to(showLines); kick();
}
const you = () => { const f = Math.floor(10 * (finished ? 6 : tasksDone()) / 6); return { fri: f, w: wk.over ? 3 : 2, total: 40 + f + (wk.over ? 15 : 10) + 5 }; }, DAD = 48;
function arrangeDuel(snap) {
  const y = you(), base = H - L.bar - L.bh - 18 - 122 * Math.min(tz, 1.15) - 26, top = L.top + 158, u = (base - top) / Math.max(y.total, DAD, 60), bw = Math.floor((W - 40 - 16) / 2), x1 = 20, x2 = W - 20 - bw, gap = 2;
  chart = { line: false, goal: null, notes: [] }; lines.to(0); ring.to(0); words.set(0).to(1); L.duel = { base, u, x1, x2, bw };
  const mine = [["Mon", 10], ["Tue", 10], ["Wed", 10], ["Thu", 10], ["Fri", y.fri]], dad = [["Mon", 10], ["Tue", 8], ["Wed", 10], ["Thu", 10], ["Fri", 5], ["Workout", 5]];
  for (let d = 1; d <= DAYS; d++) if (d < 30 || d > TODAY) lay(day[d], d, { a: 0 }, 0, snap);
  let at = 0;
  mine.forEach(([t, v], i) => { const d = 30 + i, h = Math.max(1, v * u - gap); lay(day[d], d, { x: x1, y: base - at * u - h, w: bw, h, f: 1, a: 1, c: "cell", tag: t, val: String(v), tcol: null, rc: "" }, snap ? 0 : i * 45, snap); at += v; });
  let k = 0; const more = (x, from, l, c, tcol) => l.forEach(([t, v], i) => { const e = extra[k++], h = v * u - gap, yy = base - from * u - h; from += v; if (e.a.p < .02) put(e, { x, y: yy - 40, w: bw, h, f: 0, a: 0, c }, 0, true); put(e, { x, y: yy, w: bw, h, f: 0, a: 1, c, tag: t, val: String(v), tcol }, 90 + i * 45); });
  more(x1, at, Array(y.w).fill(["Workout", 5]), "red", null); more(x1, at + y.w * 5, [["New best", 5]], "best", "ink2"); more(x2, 0, dad, "ink", "ground");
  $("sme").innerHTML = y.total + "<small>You</small>"; $("sdad").innerHTML = DAD + "<small>Dad</small>"; const h2 = 62 * .8 + 14;
  $("sme").style.transform = "translate(" + x1 + "px," + (base - y.total * u - h2) + "px)"; $("sdad").style.transform = "translate(" + x2 + "px," + (base - DAD * u - h2) + "px)"; $("dt").textContent = "You’re " + (y.total - DAD) + " ahead of Dad"; kick();
}

/* ---------- print ---------- */
let printed = "", printT = 0;
function print(html, soft) {
  if (html === printed) return; printed = html; const all = document.querySelectorAll(".txt"); clearTimeout(printT);
  const fill = () => all.forEach((t) => { t.innerHTML = html; t.classList.remove("off"); });
  if (soft || calm) fill(); else { all.forEach((t) => t.classList.add("off")); printT = setTimeout(fill, 130); }
}
const setNumber = (n) => document.querySelectorAll(".num").forEach((e) => (e.textContent = n));
const at = (y) => 'style="top:' + Math.round(y) + 'px"';
function printNow() {
  const x = 20 + L.num * L.dW + 14, y = L.ny + L.num * L.dH - 24;
  print('<div class="wk">Friday</div><div class="of" style="top:var(--top);right:20px">' + run() + ' in a row</div><div class="of" style="top:' + Math.round(y) + "px;left:" + Math.round(x) + 'px !important;right:auto">of 100</div><p class="coach" ' + at(L.coach) + ">" + (finished ? "Every pull went up and nothing was left lying. Legs tomorrow, so go to bed early." : "Best sleep this week. Chicken tonight covers the protein.") + "</p>");
  document.querySelectorAll(".of").forEach((e, i) => { if (i % 2) e.style.setProperty("left", Math.round(x) + "px", "important"); });
}
const ex = () => wk.exs[wk.i], fmtSet = ([w, r]) => w + " × " + r, power = ([w, r]) => w * (1 + r / 30);
function printSet(fresh) {
  const e = ex(), room = setTop() - L.top - 34 - 16, rows = 3 * 30, big = clamp((room - rows - 34) / .8, 60, Math.min(150, W * .33 / 1)), y = L.top + 34 + 18;
  print('<div class="ex" ' + at(L.top) + ">" + e.n + '</div><div class="rest" style="top:' + y + "px;font-size:" + Math.round(big / tz) + 'px"><span class="clk">' + clock() + '</span><small>rest</small></div><div class="sets" ' + at(y + big * .8 + 18) + ">" + e.sets.map((s, i) => "<p" + (fresh && i === e.sets.length - 1 ? ' class="new"' : "") + "><b>" + fmtSet(s) + "</b><span>was " + fmtSet(e.last[i]) + "</span></p>").join("") + "</div>", fresh);
}
function printLines(rows) { // done above the edge of the red, the rest under it
  const h = Math.min(L.rh, (H - L.bar - L.coach) / rows.length), y0 = H - L.bar - rows.length * h - 6, ok = rows.filter((r) => r[2]).length;
  print((page ? '<div class="wk">' + weekday(page) + "</div>" : '<div class="ex" ' + at(L.top) + ">Pull day</div>") + rows.map((r, i) => '<div class="line" style="height:' + h + "px;top:" + Math.round(y0 + i * h) + 'px">' + (r[0] ? "<b>" + r[0] + "</b>" : "") + "<span" + (r[0] ? "" : ' style="margin:0;font-weight:700;flex:1"') + ">" + r[1] + "</span>" + (r[3] ? '<span style="font-variant-numeric:tabular-nums">' + r[3] + "</span>" : "") + "</div>").join(""));
  return ok === rows.length ? 1 : (y0 + ok * h) / H;
}
const clock = () => { const s = Math.max(0, Math.floor((Date.now() - rest0) / 1000)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
setInterval(() => { const t = clock(); document.querySelectorAll(".clk").forEach((e) => (e.textContent = t)); }, 1000);

/* ---------- rows ---------- */
const stageBox = (e) => { const r = e.getBoundingClientRect(), s = $("stage").getBoundingClientRect(); return { x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height }; };
function buildRows() {
  $("rows").innerHTML = "";
  for (const t of left) {
    t.gone = false; const e = (t.el = document.createElement("div")); e.className = "row";
    e.innerHTML = '<button class="open"><b></b><span>' + t.small + "</span></button>" + (t.id === "kcal" ? "" : t.self ? '<i class="box"></i>' : '<button class="box hand" aria-label="' + t.big() + " " + t.small + ', done"></button>');
    t.num = e.querySelector("b"); t.box = e.querySelector(".box"); e.querySelector(".open").onclick = () => open(t);
    if (!t.self) grab(t); $("rows").append(e); fillRow(t);
  }
  placeRows();
}
const fillRow = (t) => { t.num.textContent = t.big(); if (t.self && t.box) t.box.style.setProperty("--p", part(t)); };
function placeRows() { const l = left.filter((t) => !t.gone), y0 = rowsTop(l.length) + 4; l.forEach((t, i) => (t.el.style.transform = "translateY(" + (y0 + i * L.rh) + "px)")); }
function leave(t, f) {
  if (t.gone) return; t.gone = true; t.el.classList.add("leave"); t.el.style.pointerEvents = "none";
  if (t.id === "kcal") return settle();
  if (!f) { const b = stageBox(t.box); f = { x: b.x + b.w / 2 - 17, y: b.y + b.h / 2 - 17, w: 34, h: 34, vx: -60 - rnd() * 160, vy: -900 }; flyers.push(f); }
  t.box.classList.add("gone"); f.done = settle; throwUp(f);
}
function settle() {
  placeRows(); score(); day[TODAY].f.to(scene === "now" ? nowLevel() : day[TODAY].f.t); kick();
  if (!finished && wk.over && left.every((t) => t.gone)) finish();
}
function grab(t) { // press, then let go or throw
  let f = null, px = 0, py = 0, tm = 0, moved = 0;
  t.box.onpointerdown = (e) => {
    if (t.gone || scene !== "now") return; e.preventDefault(); t.box.setPointerCapture(e.pointerId); const b = stageBox(t.box);
    f = { x: b.x + b.w / 2 - 17, y: b.y + b.h / 2 - 17, w: 34, h: 34, vx: 0, vy: 0, held: true }; f.ox = f.x; f.oy = f.y; flyers.push(f); t.box.classList.add("gone"); px = e.clientX; py = e.clientY; tm = e.timeStamp; moved = 0; buzz(6); kick();
  };
  t.box.onpointermove = (e) => {
    if (!f) return; const dx = e.clientX - px, dy = e.clientY - py, dt = Math.max(1, e.timeStamp - tm); f.x += dx; f.y += dy; f.vx = mix(f.vx, dx / dt * 1000, .5); f.vy = mix(f.vy, dy / dt * 1000, .5); moved += Math.abs(dx) + Math.abs(dy); px = e.clientX; py = e.clientY; tm = e.timeStamp;
    if (f.y <= edge() + 4) { const q = f; f = null; handDone(t, q); } kick();
  };
  const up = (e) => {
    if (!f) return; const q = f; f = null; if (e.timeStamp - tm > 90) q.vx = q.vy = 0;
    if (e.type === "pointercancel" || (moved > 10 && q.vy > -160 && q.y > q.oy - 70)) { q.held = false; q.home = [q.ox, q.oy]; q.back = () => t.box.classList.remove("gone"); kick(); return; }
    if (moved <= 10) q.vx = -40 - rnd() * 120; handDone(t, q);
  };
  t.box.onpointerup = up; t.box.onpointercancel = up;
  t.box.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); handDone(t); } };
}
let undoT = 0, undone = null;
function handDone(t, f) {
  now[t.id] = true; leave(t, f); const u = $("undo"); u.firstElementChild.textContent = t.big() + " " + t.small; undone = t;
  clearTimeout(undoT); if (!left.every((x) => x.gone) || !wk.over) { undoT = setTimeout(() => { u.classList.add("on"); kick(); undoT = setTimeout(() => u.classList.remove("on"), 4200); }, 420); }
  setTimeout(() => { if (t.gone) evening(); }, 1500);
}
$("undo").lastElementChild.onclick = () => { const t = undone; $("undo").classList.remove("on"); if (!t || finished) return; undone = null; now[t.id] = false; t.gone = false; t.el.classList.remove("leave"); t.el.style.pointerEvents = ""; t.box.classList.remove("gone"); settle(); };

/* The rest of the day goes by on its own: the watch and the food fill in. */
let eve = 0;
function evening() {
  if (eve || finished || scene !== "now") return; eve = 1; const s = { kcal: now.kcal, protein: now.protein, steps: now.steps }, to = { kcal: 2380, protein: 184, steps: 10212 }, len = { kcal: 1.5, protein: 2.1, steps: 2.9 }; let t = 0;
  const run1 = (dt) => {
    t += dt; if (scene !== "now" || calm) t = 9;
    for (const k in s) { const r = left.find((x) => x.id === k); if (r.gone) continue; const p = clamp(t / len[k], 0, 1), q = 1 - Math.pow(1 - p, 2.2); now[k] = Math.round(mix(s[k], to[k], q)); fillRow(r); if (p === 1) leave(r); }
    if (scene === "now" && !finished) day[TODAY].f.to(nowLevel()); return t < 3;
  };
  running.add(run1); kick();
}

/* ---------- the band ---------- */
function band() {
  const b = $("band"), put3 = (a, c, d) => { $("b1").textContent = a; $("b2").textContent = c; $("b3").textContent = d; };
  if (scene === "now" && !wk.over) { put3("Pull day", ex().n + ", set " + Math.min(3, ex().sets.length + 1) + " of 3", ""); $("b3").innerHTML = '<small>Rest</small><span class="clk">' + clock() + "</span>"; }
  else if (scene === "set") put3("Set " + Math.min(3, ex().sets.length + 1) + " done", "", "");
  else if (scene === "duel") put3(cheered ? "Cheered" : "Cheer Dad’s squat", cheered ? "" : "145 × 8, his best yet", "");
  const off = !(scene === "duel" || scene === "set" || (scene === "now" && !wk.over)); b.classList.toggle("off", off); b.classList.remove("cut");
}
let cheered = false, guard = 0;
$("band").onclick = () => {
  if (Date.now() < guard) return; guard = Date.now() + 320;
  if (scene === "now") { buzz(8); go("set"); } else if (scene === "set") logSet(); else if (scene === "duel") { cheered = !cheered; band(); if (cheered) { buzz([10, 50, 14]); extra.filter((e) => e.tc === "ink" && e.a.t).forEach((e, i) => setTimeout(() => { e.y.v = -260 - i * 34; kick(); }, i * 38)); } }
};

/* ---------- logging a set ---------- */
class Ruler {
  constructor(el, o) {
    Object.assign(this, o); this.el = el; this.s = new Spring(0, 170, 25, .02); this.nodes = []; this.drag = null; this.shown = -1; const u = document.createElement("i"); u.textContent = o.unit; this.u = u;
    for (let i = 0; i < 9; i++) { const n = document.createElement("span"); el.append(n); this.nodes.push(n); } el.append(u);
    el.onpointerdown = (e) => { el.setPointerCapture(e.pointerId); this.drag = { x: e.clientX, p: this.s.p, t: e.timeStamp, v: 0, m: 0, lx: e.clientX }; this.fling = false; };
    el.onpointermove = (e) => { const d = this.drag; if (!d) return; const dx = e.clientX - d.lx; d.m += Math.abs(dx); if (d.m < 7) return; d.v = mix(d.v, dx / Math.max(1, e.timeStamp - d.t) * 1000, .45); d.t = e.timeStamp; d.lx = e.clientX; this.s.set(clamp(this.s.p - dx / this.gap, -.4, this.count - .6)); kick(); };
    const up = (e) => { const d = this.drag; if (!d) return; this.drag = null; if (e.timeStamp - d.t > 90) d.v = 0; if (d.m < 7) { const r = el.getBoundingClientRect(), q = e.clientX - r.left - r.width / 2; if (Math.abs(q) > 46) this.step(Math.abs(q) > this.gap * 1.5 ? Math.round(q / this.gap) : Math.sign(q)); return; } this.to(Math.round(this.s.p - d.v / this.gap * .16)); };
    el.onpointerup = up; el.onpointercancel = up; el.onkeydown = (e) => { const k = { ArrowLeft: -1, ArrowRight: 1, ArrowDown: -1, ArrowUp: 1 }[e.key]; if (k) { e.preventDefault(); this.step(k); } };
    running.add(this.run = () => { const b = this.s.step(1 / 120); const c = this.s.step(1 / 120); this.draw(); return b || c || this.drag ? true : (this.idle = true, false); });
  }
  to(i, snap) { i = clamp(i, 0, this.count - 1); snap || calm ? this.s.set(i) : this.s.to(i); this.wake(); }
  step(n) { this.to(Math.round(this.s.t) + n); }
  wake() { running.add(this.run); kick(); }
  get v() { return this.min + this.inc * Math.round(this.s.t); }
  set(v, snap) { this.to(Math.round((v - this.min) / this.inc), snap); }
  draw() {
    const p = this.s.p, c = Math.round(p), fs = Math.min(84, W * .2) / tz; if (c !== this.shown) { if (this.shown >= 0 && scene === "set") buzz(4); this.shown = c; versus(); }
    for (let j = 0; j < 9; j++) { const i = c - 4 + j, n = this.nodes[((i % 9) + 9) % 9]; if (i < 0 || i >= this.count) { n.style.opacity = 0; continue; } const d = i - p, q = Math.min(1, Math.abs(d)), t = String(this.min + i * this.inc); if (n.firstChild ? n.firstChild.data !== t : true) n.textContent = t; n.classList.toggle("was", this.min + i * this.inc === this.was); n.style.fontSize = fs + "px"; n.style.opacity = mix(1, .5, q); n.style.transform = "translateX(" + (W / 2 + d * this.gap * (Math.abs(d) > 1 ? .9 + .1 / Math.abs(d) : 1)) + "px) scale(" + mix(1, .42, q) + ")"; }
    g.font = "800 " + fs + "px 'Bodoni Moda'"; this.u.style.transform = "translate(" + (g.measureText(String(this.min + c * this.inc)).width / 2 * .97 * tz + 5) + "px, " + fs * .06 + "px)"; this.u.style.opacity = this.drag && this.drag.m > 7 || Math.abs(p - c) > .1 ? 0 : 1; this.el.setAttribute("aria-valuenow", this.v);
  }
}
let RW, RR;
function versus() {
  if (!RW || !RR || !ex()) return; const e = ex(), l = e.last[Math.min(2, e.sets.length)], a = power([RW.v, RR.v]), b = power(l);
  $("was").textContent = "Last time " + fmtSet(l); $("ahead").textContent = Math.abs(a / b - 1) < .005 ? "Level" : a > b ? "Ahead" : "Behind"; $("ahead").style.opacity = a > b * 1.005 ? 1 : .6;
}
function loadSet(snap) { const e = ex(), k = Math.min(2, e.sets.length); RW.was = e.last[k][0]; RR.was = e.last[k][1]; RW.set(e.plan[k][0], snap); RR.set(e.plan[k][1], snap); versus(); band(); }
let logging = false;
function logSet() {
  if (logging) return; logging = true; const e = ex(), s = [RW.v, RR.v], shot = $("shot"), box = stageBox($("rw")), ty = printedSetsY() + e.sets.length * 30; buzz(14); rest0 = Date.now();
  shot.textContent = fmtSet(s); const w = shot.offsetWidth, x0 = W / 2 - w / 2, y0 = box.y + box.h - 30, k = 19 / 60;
  const landed = () => { shot.getAnimations && shot.getAnimations().forEach((a) => a.cancel()); e.sets.push(s); wk.done++; printSet(true); day[TODAY].f.to(setLevel()); bulgeX = 60; if (!calm) bulge.v = -240; kick(); logging = false; const full = e.sets.length === 3; if (!full) loadSet(); else setTimeout(() => (wk.i + 1 < wk.exs.length ? nextEx() : workoutOver()), 620); if (full) $("band").classList.add("off"); };
  if (calm) return landed();
  shot.style.color = getComputedStyle(document.documentElement).getPropertyValue("--ink");
  shot.animate([{ transform: "translate(" + x0 + "px," + y0 + "px)", opacity: 1 }, { transform: "translate(" + mix(x0, 20, .55) + "px," + mix(y0, ty, .72) + "px) scale(" + mix(1, k, .6) + ")", opacity: 1, offset: .55, color: "#fff" }, { transform: "translate(20px," + ty + "px) scale(" + k + ")", opacity: 1, color: "#fff" }], { duration: 340, easing: "cubic-bezier(.3,.1,.2,1)" }).onfinish = landed;
}
const printedSetsY = () => { const s = document.querySelector("#ink .sets"); return s ? s.offsetTop + 4 : 200; };
function nextEx() { wk.i++; printSet(); loadSet(); band(); }
function workoutOver() {
  buzz([16, 60, 24]); go("now"); const b = $("band"); b.classList.add("cut"); wk.over = true; now.work = 2;
  setTimeout(() => { const f = { x: 0, y: H - L.bar - L.bh, w: W, h: L.bh, vx: 0, vy: -500, done: () => { settle(); setTimeout(evening, 700); } }; flyers.push(f); throwUp(f); }, calm ? 0 : 260);
}

/* ---------- finishing the day ---------- */
function finish() {
  finished = true; clearTimeout(undoT); $("undo").classList.remove("on"); $("band").classList.add("off"); const o = day[TODAY], f0 = o.f; document.querySelectorAll(".txt").forEach((t) => t.classList.add("off")); document.querySelector("nav").classList.add("off");
  if (calm) { f0.set(1); document.querySelector("nav").classList.remove("off"); return go("hist", "days"); }
  let v = 0, p = f0.p; const drop = (dt) => { v += 5.4 * dt; p += v * dt; if (p >= 1) { f0.set(1); shake.v = 460; buzz([40, 50, 18]); setTimeout(back, 620); return false; } f0.set(p); };
  setTimeout(() => { running.add(drop); kick(); }, 260);
  const back = () => { Z.k = 30; Z.d = 10.6; go("hist", "days"); setTimeout(() => { Z.k = 95; Z.d = 19.5; document.querySelector("nav").classList.remove("off"); for (let i = 0; i < 7; i++) setTimeout(() => { day[TODAY - 6 + i].y.v = -330 - (i === 6 ? 150 : 0); buzz(i === 6 ? 22 : 6); kick(); }, i * 85); }, 1250); };
}

/* ---------- going places ---------- */
const PANES = { now: $("now"), set: $("set"), hist: $("hist"), duel: $("duel") }, ALPHA = {}; for (const k in PANES) ALPHA[k] = new Spring(0, 320, 36, .01);
let scene = "", sel = "days", page = 0, from = null;
const near = (s) => s === "now" || s === "set" || s === "list" || s === "page";
function go(to, what) {
  const was = scene, snap = Z.p > .96 && near(was); $("undo").classList.remove("on");
  if (to === "page" && what === TODAY) to = "now";
  if (was === "page" && to !== "page" && near(to) && page !== TODAY) { page = 0; scene = "hist"; show(); day[focus].f.to(dayShare(focus)); Z.to(0); print(""); setTimeout(() => { focus = TODAY; go(to, what); }, calm ? 0 : 330); return; }
  scene = to; if (to !== "page") { if (was === "page") day[focus].f.to(dayShare(focus)); page = 0; }
  if (to === "now") { if (Z.p < .03) focus = TODAY; setNumber(TODAY); Z.to(1); words.to(0); lines.to(0); ring.to(0); put(day[TODAY], { f: nowLevel(), a: 1, c: "cell", tag: "" }); printNow(); placeRows(); }
  if (to === "set") { focus = TODAY; Z.to(1); put(day[TODAY], { f: setLevel(), a: 1, c: "cell", tag: "" }); printSet(); loadSet(was !== "list"); }
  if (to === "list") { put(day[TODAY], { f: printLines(wk.before.map((b) => ["", b[0], 1, b[1]]).concat(wk.exs.map((e) => ["", e.n, e.sets.length === 3 ? 1 : 0, e.sets.length + " of 3 sets"]))) }); }
  if (to === "hist") { const y = $("list").scrollTop; buildList(); $("list").scrollTop = what === "days" ? 0 : y; sel = what || sel; print(""); arrange(sel, snap); Z.to(0); histText(); }
  if (to === "duel") { print(""); arrangeDuel(snap); Z.to(0); }
  if (to === "page") { page = focus = what; setNumber(what); ring.to(0); const x = past[what], L1 = [["sleep", Math.floor(x.sleep / 60) + ":" + String(x.sleep % 60).padStart(2, "0"), "hours of sleep"], ["steps", num(x.steps), x.miss.includes("steps") ? "of 10,000 steps" : "steps"], ["protein", num(x.protein), x.miss.includes("protein") ? "of 180 g of protein" : "g of protein"], ["work", String(x.work), x.work > 1 ? "workouts, " + x.lift.toLowerCase() : "of 2 workouts"], ["water", "3", "L of water"], ["pages", "10", "pages read"]].map((r) => [r[1], r[2] + (x.miss.includes(r[0]) && ["water", "pages"].includes(r[0]) ? ", not done" : ""), !x.miss.includes(r[0])]); L1.sort((a, b) => b[2] - a[2]); day[what].f.to(printLines(L1)); Z.to(1); }
  show(); kick();
}
function show() {
  for (const k in PANES) { ALPHA[k].to(k === scene ? 1 : 0); PANES[k].classList.toggle("on", k === scene); } if (scene !== "now" || !wk.over) band();
  document.querySelectorAll("nav button").forEach((b, i) => { const on = [near(scene) && scene !== "page" && scene !== "set" && scene !== "list", scene === "hist" || scene === "page" || scene === "list", scene === "duel"][i]; b.setAttribute("aria-current", !!on); });
  document.querySelector('[data-go="hist"]').textContent = scene === "set" || scene === "list" ? "Exercises" : "History";
}
const score = () => { $("score").textContent = "You " + you().total + ", Dad " + DAD; };
document.querySelectorAll("nav button").forEach((b) => (b.onclick = () => { const to = b.dataset.go; buzz(5); lab(null); if (to === "hist") { if (scene === "set") return go("list"); if (scene === "list") return go("set"); return go("hist", "days"); } if (to !== scene) go(to); }));

/* A number opens into its own history and brings itself along */
function open(t) { const b = stageBox(t.num); buzz(6); go("hist", t.id); lab(metric(t.id).kind === "grid" ? null : TODAY, { x: b.x + b.w, y: b.y, s: 34 / 26 }); }
const LX = new Spring(0, 130, 21), LY = new Spring(0, 130, 21), LS = new Spring(1, 130, 21, .002), LA = new Spring(0, 260, 30, .01); let labDay = 0;
function lab(d, at0) {
  if (!d) { labDay = 0; LA.to(0); kick(); return; }
  const m = metric(sel), e = $("lab"); labDay = d; e.innerHTML = (d === TODAY ? "" : "<small>Day " + d + "</small>") + (m.id === "power" ? "+" + past[d].power + "%" : m.f(past[d][m.id])); L.lw = e.offsetWidth; if (at0) { LX.set(at0.x); LY.set(at0.y); LS.set(at0.s); LA.set(1); } LA.to(1); LS.to(1); kick();
}
running.add(function labRun() { let b = false; for (const s of [LX, LY, LS, LA]) for (let i = 0; i < 2; i++) b = s.step(1 / 120) || b; return true && (b || labDay > 0) ? undefined : undefined; });
running.clear();

function histText() {
  const m = metric(sel); $("ht").textContent = m.t(); $("hp").textContent = m.p ? m.p() : (m.top ? "In your range on " : (m.g || m.f(m.goal)) + " or more on ") + count((x) => met(m, x[m.id])) + " of " + TODAY + " days";
  document.querySelectorAll("#list button").forEach((b) => { const on = b.dataset.m === sel; b.setAttribute("aria-current", on); if (on && (b.offsetTop < $("list").scrollTop || b.offsetTop + 56 > $("list").scrollTop + $("list").clientHeight)) $("list").scrollTop = b.offsetTop - 56; });
}
$("again").onclick = () => location.reload();
function buildList() { $("again").hidden = !finished; $("list").innerHTML = HIST.map((m) => '<button data-m="' + m.id + '"><span>' + m.n + "</span><b>" + m.v() + "</b></button>").join("") + '<button data-m="settings"><span>Settings</span></button>'; }
$("list").onclick = (e) => { const b = e.target.closest("button"); if (!b || b.dataset.m === "settings") return; buzz(5); sel = b.dataset.m; arrange(sel); histText(); lab(["bar", "line"].includes(metric(sel).kind) ? TODAY : null); };

/* touching the picture: a day in the grid opens, a chart reads out the day under your finger */
const pic = $("pic"); let scrub = false;
const dayAt = (e) => { const b = $("stage").getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; if (metric(sel).kind === "grid") { for (let d = 1; d <= DAYS; d++) { const c = cellAt(d); if (x >= c.x - 2 && x <= c.x + c.w + 2 && y >= c.y - 2 && y <= c.y + c.h + 2) return d; } return 0; } return clamp(Math.round((x - 20) / (W - 40) * (TODAY - 1)) + 1, 1, TODAY); };
pic.onpointerdown = (e) => { const k = metric(sel).kind; if (k !== "bar" && k !== "line") return; pic.setPointerCapture(e.pointerId); scrub = true; read(e); };
pic.onpointermove = (e) => { if (scrub) read(e); };
pic.onpointerup = pic.onpointercancel = (e) => { if (scrub) { scrub = false; LX.k = 130; LX.d = 21; for (let d = 1; d <= TODAY; d++) day[d].a.to(1); lab(TODAY); return; } if (e.type === "pointercancel" || metric(sel).kind !== "grid") return; const d = dayAt(e); if (!d) return; if (d > TODAY) { day[d].y.v = -140; kick(); return; } buzz(8); go("page", d); };
let readAt = 0;
function read(e) { LX.k = 1400; LX.d = 75; const d = dayAt(e); if (d === readAt && labDay === d) return; readAt = d; buzz(3); for (let i = 1; i <= TODAY; i++) day[i].a.to(i === d || metric(sel).kind === "line" ? 1 : .35); lab(d); }

/* pull the screen down to step back */
let pull = null;
$("stage").addEventListener("pointerdown", (e) => { if ((scene === "now" || scene === "page") && !e.target.closest("button, #undo")) pull = { y: e.clientY, x: e.clientX, on: false, t: e.timeStamp, ly: e.clientY, v: 0 }; });
addEventListener("pointermove", (e) => {
  if (!pull) return; const dy = e.clientY - pull.y; if (!pull.on && Math.abs(dy) > 10) { pull.on = true; pull.y = e.clientY; const was = day[focus].f.t; arrange("days", true); day[focus].f.set(was); ring.to(0); }
  if (pull.on) { pull.v = mix(pull.v, (e.clientY - pull.ly) / Math.max(1, e.timeStamp - pull.t) * 1000, .5); pull.ly = e.clientY; pull.t = e.timeStamp; Z.set(1 - clamp(Math.abs(e.clientY - pull.y) / (H * .8), 0, .94)); kick(); }
});
const letGo = (e) => { const p = pull; pull = null; if (!p) return; if (e.timeStamp - p.t > 90) p.v = 0; if (!p.on) { if (scene === "page" && e.type === "pointerup") go("hist", "days"); return; } if (Z.p < .8 || Math.abs(p.v) > 500) { sel = "days"; const f = focus; go("hist", "days"); if (scene === "hist") day[f].f.to(dayShare(f)); } else { Z.to(1); kick(); } };
addEventListener("pointerup", letGo); addEventListener("pointercancel", letGo);

/* ---------- every frame ---------- */
const E = { ink: $("ink"), inv: $("inv"), nums: document.querySelectorAll(".num"), nav: document.querySelector("nav"), lab: $("lab"), undo: $("undo"), stage: $("stage") };
after.push(() => {
  const F = day[focus], x = mapX(F.x.p), y = mapY(F.y.p), w = F.w.p * SX, h = F.h.p * SY, z = Z.p, k = w / W, r = clamp(F.f.p, 0, 1) * h;
  const fs = L.num / 100 * k / tz, dw = L.num * L.dW * k, dh = L.num * L.dH * k, nx = x + mix((w - dw) / 2, 18 * k, clamp(z * 1.4, 0, 1)), ny = y + mix((h - dh) / 2, L.ny * k, clamp(z * 1.4, 0, 1)) - L.num * L.dTop * k + shake.p;
  const grid = metric(sel).kind === "grid" && scene !== "duel", vis = scene === "set" || scene === "list" ? 0 : near(scene) ? 1 : grid && F.f.p > .99 ? 1 : clamp((z - (grid ? .1 : .7)) * 4, 0, 1);
  numA.to(vis); if (!near(scene) && numA.p > vis) numA.p = vis; for (const e of E.nums) { e.style.transform = "translate(" + nx.toFixed(2) + "px," + ny.toFixed(2) + "px) scale(" + fs.toFixed(4) + ")"; e.style.opacity = numA.p; }
  E.inv.style.clipPath = "inset(" + Math.max(0, y) + "px " + Math.max(0, W - x - w) + "px " + Math.max(0, H - y - r) + "px " + Math.max(0, x) + "px)";
  const zin = clamp((z - .72) / .26, 0, 1), zout = clamp(1 - z * 2.6, 0, 1);
  for (const n in PANES) PANES[n].style.opacity = ALPHA[n].p * (n === "now" || n === "set" ? zin : zout), PANES[n].style.visibility = ALPHA[n].p > .01 ? "visible" : "hidden";
  E.nav.classList.toggle("white", z > .55 && r + y > H - L.bar * .6);
  E.undo.style.transform = "translateY(" + (edge() - 50) + "px)";
  if (labDay) { const o = day[labDay], cx = o.x.t + o.w.t / 2; LX.to(clamp(cx + L.lw / 2, 16 + L.lw, W - 16)); LY.to(L.pic.y); leader = [o.x.p + o.w.p / 2, L.pic.y + 32, o.y.p, clamp(LA.p * (1 - z * 5), 0, 1)]; } else leader = null;
  E.lab.style.transform = "translate(" + (LX.p - L.lw * LS.p) + "px," + LY.p + "px) scale(" + LS.p + ")"; E.lab.style.opacity = LA.p * (scene === "hist" ? 1 : 0);
});
const numA = new Spring(1, 320, 36, .01); L.lw = 0;
const soft = () => { let b = false; for (let i = 0; i < 4; i++) for (const s of [LX, LY, LS, LA, numA, ...Object.values(ALPHA)]) { if (calm) s.set(s.t); b = s.step(1 / 240) || b; } if (!b) softOn = false; return b; }; let softOn = false;
const kick0 = kick; kick = function () { if (!softOn) { softOn = true; running.add(soft); } kick0(); };

/* ---------- start ---------- */
function start() {
  readColours(); C.ink2 = [20, 20, 20]; measure(); setNumber(TODAY); buildList(); buildRows(); score();
  RW = new Ruler($("rw"), { min: 0, inc: 5, count: 81, unit: "lb", gap: Math.min(126, W * .31), was: 0 }); RR = new Ruler($("rr"), { min: 1, inc: 1, count: 40, unit: "reps", gap: Math.min(126, W * .31), was: 0 });
  Z.set(1); arrange("days", true); for (const o of ALL()) { for (const k of ["x", "y", "w", "h", "f", "a"]) o[k].set(o[k].t); o.c = C[o.tc].slice(); } ring.set(0); day[TODAY].f.set(nowLevel()); scene = ""; loadSet(true); go("now"); ALPHA.now.set(1); kick();
}
document.fonts.load("800 100px 'Bodoni Moda'").then(() => document.fonts.load("600 15px 'Schibsted Grotesk'")).then(start, start);
let rz = 0; addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { measure(); placeRows(); const s = scene; if (s === "now") { printed = ""; day[TODAY].f.set(nowLevel()); printNow(); } else if (s === "hist") arrange(sel); else if (s === "duel") arrangeDuel(); else if (s === "set") { printed = ""; printSet(); } RW.wake(); RR.wake(); kick(); }, 80); });
const recolour = () => { readColours(); C.ink2 = [20, 20, 20]; kick(); }; new MutationObserver(recolour).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] }); matchMedia("(prefers-color-scheme: dark)").addEventListener("change", recolour);
