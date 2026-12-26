// The demo: made-up numbers, nothing saved.
"use strict";
const N = 34, num = (n) => Math.round(n).toLocaleString("en-US"), hm = (m) => Math.floor(m / 60) + " h " + String(Math.round(m % 60)).padStart(2, "0"), $$ = (s, e) => [...(e || document).querySelectorAll(s)];
const dateOf = (d) => { const x = new Date(2026, 11, 24 + d - N); return { wd: WD[x.getDay()], date: x.toLocaleDateString("en-US", { month: "long", day: "numeric" }) }; };
/* ---------- 34 days ---------- */
const PART = { 5: ["steps", "water"], 6: ["sleep", "steps", "pages"], 13: ["lift", "protein"], 14: ["sleep"], 22: ["steps", "water", "pages"], 29: ["protein"] }, past = [null], r0 = rand(4242);
for (let d = 1; d <= N; d++) { const no = (k) => (PART[d] || []).includes(k); past.push({ steps: no("steps") ? 4300 + r0() * 4000 : 10040 + r0() * r0() * 6800, sleep: no("sleep") ? 345 + r0() * 80 : 481 + r0() * 50, protein: no("protein") ? 122 + r0() * 38 : 181 + r0() * 22, kcal: 2310 + r0() * 175, weight: 219 - d * .245 + (r0() - .5) * 1.5, power: Math.max(0, d * .23 + (r0() - .45) * 1.1), heart: 60 - d * .2 + (r0() - .5) * 2, burn: 2780 + r0() * 620, row: 482 - d * .55 + (r0() - .5) * 5, miss: PART[d] || [], lift: ["Legs", "Push day", "Pull day"][d % 3] }); }
past[1].power = 0; const today = past[N]; Object.assign(today, { steps: 312, kcal: 0, protein: 0, sleep: 483, weight: 210.7, power: 7.4, heart: 53, row: 462 });
const share = (d) => (d > N ? null : d === N ? st.done / 6 : 1 - past[d].miss.length / 6);
/* ---------- the day as it goes by ---------- */
const st = { time: 0, done: 1, lift: false, over: false, view: N };
const DAYPARTS = [
  { t: "7:10", kcal: 0, protein: 0, steps: 312, say: "You slept 8 h 03, your best this week. A good morning for a heavy push day." },
  { t: "13:20", kcal: 812, protein: 58, steps: 4120, say: "Lunch was light on protein. Chicken or fish at dinner makes up for it." },
  { t: "17:45", kcal: 1640, protein: 131, steps: 8230, say: "A 20 minute walk after dinner finishes your steps." },
  { t: "21:05", kcal: 2380, protein: 184, steps: 10240, say: "Dinner did it. What’s left takes ten minutes." }];
const LIST = [
  { id: "weight", n: "Weigh in", act: () => tray() },
  { id: "kcal", n: "Calories", goal: 2300, max: 2500, u: "of 2,300–2,500" },
  { id: "protein", n: "Protein", goal: 180, u: "of 180 g" },
  { id: "steps", n: "Steps", goal: 10000, u: "of 10,000" },
  { id: "water", n: "Drink 3 L of water", hand: true },
  { id: "pages", n: "Read 10 pages", hand: true }];
const item = (id) => LIST.find((x) => x.id === id);
const score = () => 50 + Math.floor(10 * st.done / 6) + (st.lift ? 5 : 0), DAD = 49, crossed = () => 28 + (st.over ? 1 : 0) - 0, inRow = () => 4 + (st.over ? 1 : 0);

/* ---------- sizes ---------- */
const L = {}; let W = 412, H = 892;
function measure() {
  const s = $("stage"), root = document.documentElement.style; W = s.clientWidth; H = s.clientHeight;
  const p = document.createElement("div"); p.style.cssText = "position:absolute;visibility:hidden;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)"; s.append(p); const c = getComputedStyle(p); L.sat = parseFloat(c.paddingTop) || 0; L.sab = parseFloat(c.paddingBottom) || 0; p.remove();
  const q = document.createElement("span"); q.textContent = "0"; q.style.cssText = "position:absolute;visibility:hidden;font:100px/1 monospace"; s.append(q); const tz = clamp(q.offsetHeight / 100, 1, 2), more = tz > 1.12 ? 17 * 1.4 * (3 * tz - 2) : 0; root.setProperty("--tz", tz); q.remove(); // large text: the coach needs a third line, so the sheet gives up some height
  L.top = L.sat + 34; L.bar = 56 + L.sab; L.gh = H < 780 ? 54 : 62; L.w = W - 48; L.s = L.w / 364; L.calh = Math.round(clamp(228 - (880 - H) * .52 - more * .75, 112, 250)); L.n = Math.min(196, (L.calh - 76 - (tz - 1) * 24) / .71);
  L.hx = 24; L.hy = L.top + 4; L.hh = (15 + L.calh + 13) * L.s; L.mw = Math.floor(L.w / 7 - 9); L.ms = L.mw / 364; L.mh = (24 + 226) * L.ms;
  L.wy = L.hy + L.hh + (H < 780 ? 14 : 24); L.cy = L.wy + L.mh + 30 + (H < 780 ? 6 : 14); L.lb0 = H - L.bar - 10 - L.gh - 8; L.lb1 = H - L.bar - 18; L.lb = L.lb0; L.rh = clamp((L.lb - L.cy - 60 - more) / 6, 36, 54);
  for (const [k, v] of Object.entries({ "--top": L.top + "px", "--safe": L.sat + "px", "--sab": L.sab + "px", "--bar": L.bar + "px", "--gh": L.gh + "px", "--rh": L.rh + "px", "--mw": L.mw + "px", "--mh": L.mh + "px", "--ms": L.ms, "--nsize": L.n + "px", "--key": clamp((H - 560) / 5.4, 44, 58) + "px", "--seth": clamp((H - 560) / 5.8, 42, 54) + "px", "--exy": L.top + 124 + "px" })) root.setProperty(k, v);
  $("week").style.top = L.wy + "px"; $("coach").style.top = L.cy + "px";
}

/* ---------- the day sheet ---------- */
let hero = null;
function sheet(d, small) { const x = dateOf(d), miss = d <= N && past[d].miss.length; return calendar(d, { ...x, small, h: small ? 226 : L.calh, on: d === N ? st.done : d < N ? 6 - past[d].miss.length : 0, done: d < N ? !miss : d === N && st.over }); }
function hang(d, from) { // puts a day's sheet in the big place; from = where it was hanging
  const el = sheet(d); el.style.transformOrigin = "0 0"; $("hero").append(el); const h = { el, d, swing: null, pos: null }; let sw = 0;
  const draw = () => (el.style.transform = "translate(" + h.pos.at.x + "px," + h.pos.at.y + "px) scale(" + h.pos.at.s + ") translate(182px,0) rotateX(" + sw + "deg) translate(-182px,0)");
  h.pos = springs(from || { x: L.hx, y: L.hy, s: L.s }, () => h.pos && draw(), 150, 21); h.swing = springs({ r: 0 }, (a) => { sw = a.r; h.pos && draw(); }, 130, 6.5); draw();
  if (from) h.pos.go({ x: L.hx, y: L.hy, s: L.s }).then(() => h.swing.kick({ r: 26 })); return h;
}
const slot = (d) => { const m = document.querySelector('#week [data-d="' + d + '"] .mini'); if (!m) return null; const b = box(m); return { x: b.x, y: b.y, s: L.ms }; };
function buildWeek() { // Monday to Sunday; the day on show has left its place
  $("week").innerHTML = ""; for (let d = 31; d <= 37; d++) { const b = document.createElement("button"); b.dataset.d = d; b.setAttribute("aria-label", dateOf(d).wd + ", day " + d); const m = document.createElement("div"); m.className = "mini" + (d > N ? " ahead" : "") + (d === st.view ? " gone" : ""); m.append(sheet(d, true)); const s = document.createElement("span"); s.textContent = "SMTWTFS"[new Date(2026, 11, 24 + d - N).getDay()]; b.append(m, s); if (d === N) b.classList.add("sel"); b.onclick = () => d <= N && show(d); $("week").append(b); }
}
async function show(d, from) {
  if (d === st.view || st.busy) return; buzz(8); shut(); const old = hero, back = slot(old.d), was = st.view; st.view = d; const start = from || slot(d) || { x: W / 2, y: -200, s: .4 }; hero = hang(d, start); hero.el.style.zIndex = 3;
  $$("#week .mini").forEach((m) => { const n = +m.parentNode.dataset.d; if (n !== was) m.classList.toggle("gone", n === d); });
  if (back) old.pos.go(back, { k: 170, d: 26 }).then(() => { old.el.remove(); $$("#week .mini").forEach((m) => { if (+m.parentNode.dataset.d === was && st.view !== was) m.classList.remove("gone"); }); }); else { old.el.style.transition = "opacity .2s"; old.el.style.opacity = 0; setTimeout(() => old.el.remove(), 220); }
  say(); rows(); goText();
}

/* ---------- what's left ---------- */
let live = []; // the rows on the screen
function rows() {
  $("list").innerHTML = ""; live = []; if (st.view !== N) return pastRows(); if (st.over) return;
  for (const x of LIST) { if (x.gone) continue; const e = document.createElement("div"); e.className = "row"; e.dataset.id = x.id; e.innerHTML = '<button class="t"><b>' + x.n + "</b>" + (x.hand ? "" : '<span class="fig"></span>') + "</button>" + (x.hand ? '<button class="tick" aria-label="' + x.n + ', done"><span class="sq"></span></button>' : "") + '<p class="rule">' + (x.max ? '<u style="left:' + x.goal / x.max * 100 + '%;right:0"></u>' : "") + "<i></i></p>"; x.el = e; $("list").append(e); live.push(x); fill(x); const t = e.querySelector(".t"); if (x.hand) hold(x, e.querySelector(".tick")); t.onclick = () => (x.act ? x.act() : x.goal ? open(x) : 0); }
  place(true);
}
function pastRows() { L.lb = L.lb0; const x = past[st.view], m = x.miss, l = [["Sleep", hm(x.sleep), m.includes("sleep")], [x.lift, m.includes("lift") ? "Skipped" : "Done", m.includes("lift")], ["Calories", num(x.kcal), false], ["Protein", num(x.protein) + "<small>g</small>", m.includes("protein")], ["Steps", num(x.steps), m.includes("steps")], ["Water and reading", m.includes("water") || m.includes("pages") ? "Not done" : "Done", m.includes("water") || m.includes("pages")]]; $("list").innerHTML = l.map(([a, b, no]) => '<div class="row"><span class="t"><b>' + a + "</b>" + (/^[A-Z]/.test(b) ? '<span style="color:var(--dim)">' + b + "</span>" : '<span class="fig">' + b + "</span>") + '</span><p class="rule"></p></div>').join(""); $$("#list .row").forEach((e, i) => (e.style.transform = "translateY(" + (L.lb - (l.length - i) * L.rh) + "px)")); }
function fill(x) { if (!x.el) return; const f = x.el.querySelector(".fig"); if (x.id === "weight") f.innerHTML = "<small>210.7 lb yesterday</small>"; else if (x.goal) f.innerHTML = num(today[x.id]) + "<small>" + x.u + "</small>"; x.el.style.setProperty("--p", x.goal ? clamp(today[x.id] / (x.max || x.goal), 0, 1) : 0); }
function place(now) { L.lb = st.view === N && st.lift ? L.lb1 : L.lb0; const l = live.filter((x) => !x.gone); l.forEach((x, i) => { if (now) x.el.style.transition = "none"; x.el.style.transform = "translateY(" + (L.lb - (l.length - i) * L.rh) + "px)"; if (now) requestAnimationFrame(() => (x.el.style.transition = "")); }); }

/* a finished thing becomes a red square and travels to its place on the day sheet */
let nextSq = 1;
function land(from, v = {}) { return new Promise((ok) => {
  const i = nextSq++, g = ghost(CHECK, "sq red"), t = $$(".tk i", hero.el)[i], b = box(t); let hit = false, s = null; g.style.transformOrigin = "0 0";
  const end = () => { if (hit) return; hit = true; g.remove(); t.classList.add("on", "hit"); st.done++; hero.swing.kick({ r: -58 }); buzz(14); foot(); ok(); };
  s = springs({ x: from.x, y: from.y, s: from.s || 1, r: 0 }, (a) => { const up = clamp(Math.abs(a.y - b.y) / 260, 0, 1); g.style.transform = "translate(" + a.x + "px," + a.y + "px) scale(" + a.s + ") rotate(" + a.r + "deg)"; g.style.boxShadow = "0 " + (3 + up * 20) + "px " + (6 + up * 24) + "px -4px rgba(60,20,10," + (.25 + up * .2) + ")"; if (s && !hit && Math.abs(a.y - b.y) < 4 && Math.abs(a.x - b.x) < 5) end(); }, 120, 18);
  if (calm) return end(); s.go({ x: b.x, y: b.y, s: b.w / 28, r: 0 }, { v: { x: v.x || 40, y: v.y || -500, r: (v.x || 60) * .4, s: 2.2 } }).then(end);
}); }
async function complete(x, from, v) {
  if (x.gone) return; x.gone = true; x.el.classList.add("full"); x.el.style.setProperty("--p", 1); shut(); const toSheet = x.id !== "kcal" && x.id !== "weight";
  if (!from) { const b = box(x.el); from = { x: b.x + b.w - 28, y: b.y + b.h / 2 - 14 }; if (toSheet) await wait(160); }
  x.el.classList.add("out"); setTimeout(() => place(), 120); if (toSheet) await land(from, v); else await toHistory(x); check();
}
// Numbers that aren't a task go where they'll be found again
async function toHistory(x) { const f = x.el.querySelector(".fig"), b = box(f), t = box($$("nav button")[1]), g = ghost(num(today[x.id] || 0), "fig"); if (x.id === "weight") g.textContent = today.weight.toFixed(1); g.style.transformOrigin = "0 0"; const w = g.offsetWidth; if (calm) return g.remove(); const s = springs({ x: b.x, y: b.y, s: 1, o: 1 }, (a) => { g.style.transform = "translate(" + a.x + "px," + a.y + "px) scale(" + a.s + ")"; g.style.opacity = a.o; }, 130, 21); await s.go({ x: t.x + t.w / 2 - w * .2, y: t.y + 20, s: .4, o: .0 }); g.remove(); }
function check() { if (st.done === 6 && !st.over) finish(); else if (item("water").gone && item("pages").gone && st.time < 3) setTimeout(() => setTime(st.time + 1), 900); }

/* press a box and let go, or throw it at the sheet */
function hold(x, b) {
  let g = null, p = null; const start = (e) => { const q = box(b.firstChild); g = ghost(CHECK, "sq red"); p = { x: q.x, y: q.y, ox: q.x, oy: q.y, px: e.clientX, py: e.clientY, t: e.timeStamp, vx: 0, vy: 0, m: 0 }; b.classList.add("up"); buzz(6); draw(); }, draw = () => { g.style.transform = "translate(" + p.x + "px," + p.y + "px) scale(1.12)"; g.style.boxShadow = "0 12px 22px -6px rgba(60,20,10,.4)"; };
  b.onpointerdown = (e) => { if (x.gone || st.busy) return; e.preventDefault(); b.setPointerCapture(e.pointerId); start(e); };
  b.onpointermove = (e) => { if (!p) return; const dx = e.clientX - p.px, dy = e.clientY - p.py, dt = Math.max(1, e.timeStamp - p.t); p.x += dx; p.y += dy; p.m += Math.abs(dx) + Math.abs(dy); p.vx = mix(p.vx, dx / dt * 1000, .5); p.vy = mix(p.vy, dy / dt * 1000, .5); p.px = e.clientX; p.py = e.clientY; p.t = e.timeStamp; draw(); };
  const up = (e) => { if (!p) return; const q = p, h = g; p = g = null; if (e.timeStamp - q.t > 90) q.vx = q.vy = 0; const go = e.type === "pointerup" && (q.m < 10 || q.vy < -160 || q.y < q.oy - 80); if (go) { h.remove(); return complete(x, { x: q.x, y: q.y, s: 1.12 }, q.m < 10 ? {} : { x: clamp(q.vx, -1400, 1400), y: clamp(q.vy, -2400, -200) }); } const s = springs({ x: q.x, y: q.y }, (a) => (h.style.transform = "translate(" + a.x + "px," + a.y + "px)"), 260, 27); s.go({ x: q.ox, y: q.oy }).then(() => { h.remove(); b.classList.remove("up"); }); };
  b.onpointerup = up; b.onpointercancel = up; b.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); const q = box(b.firstChild); b.classList.add("up"); complete(x, { x: q.x, y: q.y }); } };
}

/* a number opens into its own history, in place */
let opened = null;
const series = (id) => past.slice(1).map((x) => x[id]);
function open(x) {
  if (opened === x) return shut(); if (opened || st.busy) return; opened = x; buzz(6); $("list").classList.add("off"); $("coach").classList.add("off"); x.el.classList.add("open"); x.el.style.transform = "translateY(" + (L.cy - 6) + "px)"; const y = L.cy - 6 + L.rh + 14, p = $("plot"), h = L.lb - y - 34, m = { v: series(x.id), goal: x.goal, bar: true }, met = m.v.filter((q) => q >= x.goal).length; p.style.top = y + "px"; p.classList.add("on"); p.querySelector("p").textContent = (x.id === "kcal" ? "In your range" : x.id === "protein" ? "180 g or more" : "10,000 or more") + " on " + met + " of " + N + " days"; grow(p.firstElementChild, m, L.w, h); finger(p, p.firstElementChild, m, x.el, (i) => num(m.v[i]) + "<small>" + (i === N - 1 ? x.u : "") + "</small>", x.n, h, () => fill(x));
}
function shut() { if (!opened) return; opened.el.classList.remove("open"); opened = null; $("list").classList.remove("off"); $("coach").classList.remove("off"); $("plot").classList.remove("on"); place(); }
function grow(cv, m, w, h) { let t = 0; const f = (dt) => { t += dt / .75; const p = calm ? 1 : 1 - Math.pow(1 - Math.min(1, t), 3); plot(cv, m, w, h, p); return t < 1 && !calm; }; run(f); }
function finger(area, cv, m, row, f, name, h, end) { // slide along a chart: the row's own name and number become that day's
  const nm = row.querySelector("b"), fg = row.querySelector(".fig"), W1 = cv.clientWidth || L.w, was = fg.innerHTML; let on = false, last = -1; const at = (e) => { const b = cv.getBoundingClientRect(), i = clamp(Math.round((e.clientX - b.left) / b.width * (m.v.length - 1)), 0, m.v.length - 1); if (i === last) return; last = i; buzz(3); plot(cv, m, W1, h, 1, i); nm.textContent = i === m.v.length - 1 ? "Today" : "Day " + (i + 1); fg.innerHTML = f(i); };
  area.onpointerdown = (e) => { on = true; last = -1; try { area.setPointerCapture(e.pointerId); } catch (x) { /* fine */ } at(e); }; area.onpointermove = (e) => on && at(e); area.onpointerup = area.onpointercancel = () => { if (!on) return; on = false; nm.textContent = name; fg.innerHTML = was; end && end(); plot(cv, m, W1, h, 1); };
}

/* ---------- the hours ---------- */
let sayT = 0;
function say() { const t = st.view !== N ? (past[st.view].miss.length ? "Most of it done, and you were back the next day." : past[st.view].lift + ", and every task ticked.") : st.over ? "Twenty-nine days, five in a row. Sleep early, tomorrow is a pull day." : st.time === 3 && !st.lift ? "Push day is what’s left. Forty minutes and the day is done." : DAYPARTS[st.time].say, c = $("coach"); if (c.textContent === t) return; clearTimeout(sayT); if (!c.textContent || calm) return void (c.textContent = t); c.classList.add("off"); sayT = setTimeout(() => { c.textContent = t; if (!opened) c.classList.remove("off"); }, 190); }
function setTime(t) {
  if (t > 3 || st.busy || st.over || st.view !== N) return; st.time = t; const q = DAYPARTS[t], from = { kcal: today.kcal, protein: today.protein, steps: today.steps }; $("stage").dataset.time = t; $("clock").textContent = q.t; say(); let p = 0;
  run((dt) => { p = calm ? 1 : Math.min(1, p + dt / 1.3); const e = 1 - Math.pow(1 - p, 3); for (const k in from) { const x = item(k); if (x.gone) continue; today[k] = mix(from[k], q[k], e); fill(x); } if (p < 1) return true; let n = 0; for (const k in from) { const x = item(k); if (!x.gone && today[k] >= x.goal) setTimeout(() => complete(x), 260 + n++ * 420); } if (!n) check(); return false; });
}
$("clock").onclick = () => { if (st.over) return location.reload(); setTime(st.time + 1); };

/* ---------- crossing off the day ---------- */
async function finish() {
  st.busy = st.over = true; buzz(8); await wait(420); $("stage").classList.add("hush"); const h = hero, s = Math.min(1.09, (W - 16) / 364 / 1); $("air").append(h.el); await h.pos.go({ x: (W - 364 * s) / 2, y: H * .4 - L.calh * s / 2, s }, { k: 90, d: 18 }); await wait(140);
  let t = 0; buzz(12); await new Promise((ok) => run((dt) => { t = Math.min(1, t + dt / .34); const e = calm ? 1 : t < .5 ? 2.6 * t * t * .8 + .0 * t : 1 - Math.pow(-2 * t + 2, 2.2) / 2; h.el.ink(clamp(Math.max(e, t * .5), 0, 1), 1); if (t < 1 && !calm) return true; h.el.ink(1, 1); ok(); return false; })); h.swing.kick({ r: -190 }); h.pos.kick({ y: 240 }); buzz([34, 40, 16]);
  let w = 1; run((dt) => { w = Math.max(0, w - dt / .9); h.el.ink(1, w); return w > 0; }); await wait(1150);
  // the page goes to its square on the wall chart
  go("hist", true); const c = chartNow({ i: N - 1, s: 0 }), cv = document.querySelector("#hundred .page canvas"); const [cx, cy] = c.cell(N - 1), b = box(cv), k = c.c / 364; $("stage").classList.remove("hush");
  await h.pos.go({ x: b.x + cx, y: b.y + cy + c.c / 2 - (L.calh + 15) * k / 2, s: k }, { k: 95, d: 19, near: true }); h.el.remove(); const pop = springs({ s: 1.7 }, (a) => chartNow({ i: N - 1, s: a.s }), 420, 24); pop.go({ s: 1 }); chart.swing.kick({ r: -26 }); buzz(22); tally(); foot(); hero = hang(N); rows(); buildWeek(); say(); goText(); $("clock").textContent = "Start over"; st.busy = false;
}

/* ---------- history ---------- */
const chart = {}; function chartNow(pop) { return printChart(document.querySelector("#hundred .page canvas"), Array.from({ length: 100 }, (_, i) => (i + 1 === N && st.over ? 1 : share(i + 1))), L.w - 40, pop); }
const tally = () => ($("tally").innerHTML = "<b>" + crossed() + "</b><span>crossed off</span><b>" + inRow() + "</b><span>in a row</span>");
const mins = (s) => Math.floor(s / 60) + ":" + String(Math.round(s % 60)).padStart(2, "0");
const LINES = [
  { n: "Strength", id: "power", fig: () => "7.4%<small>up</small>", f: (v) => v.toFixed(1) + "%<small>up</small>", say: "Stronger on 21 of 27 lifts since day 1", sub: [["Bench press", "150 × 8"], ["Lat pulldown", "135 × 11"], ["Squat", "205 × 6"]] },
  { n: "Body", id: "weight", fig: () => today.weight.toFixed(1) + "<small>lb</small>", f: (v) => v.toFixed(1) + "<small>lb</small>", say: "Down 8 lb since day 1, a healthy pace", sub: [["Body fat", "21.4%"], ["Resting burn", "1,960 kcal"]] },
  { n: "Heart", id: "heart", fig: () => "53<small>bpm</small>", f: (v) => Math.round(v) + "<small>bpm</small>", say: "Resting, 7 lower than on day 1", sub: [["VO2 max", "41.2"]] },
  { n: "Sleep", id: "sleep", bar: true, goal: 480, fig: () => hm(today.sleep), f: hm, say: "8 hours or more on 32 of 34 nights", sub: [["Deep", "1 h 12"], ["REM", "1 h 48"]] },
  { n: "Food", id: "kcal", bar: true, goal: 2300, fig: () => "2,390<small>kcal</small>", f: (v) => num(v) + "<small>kcal</small>", say: "A day on average, in your range on 33 days", sub: [["Protein", "188 g a day"], ["Fiber", "31 g a day"]] },
  { n: "Energy", id: "burn", bar: true, fig: () => num(today.burn), f: num, say: "Burned a day, workouts included", sub: [["Steps", "10,860 a day"]] },
  { n: "Goals", steps: [["Push-ups in one go", [10, 20, 30, 40, 50], 2], ["Pull-ups", [1, 3, 5, 8, 10], 2], ["Dead hang", ["0:30", "0:45", "1:00", "1:30"], 2]], fig: () => "8<small>of 18</small>" },
  { n: "Rowing", id: "row", fig: () => "7:42", f: mins, say: "Your 2,000 m, 20 seconds faster since day 1", sub: [["500 m", "1:46"], ["5,000 m", "20:31"]] },
  { n: "Settings" }];
let openLine = null;
function buildLines() {
  $("lines").innerHTML = ""; for (const l of LINES) { const e = document.createElement("section"); e.className = "line"; e.innerHTML = '<button aria-expanded="false"><b>' + l.n + "</b>" + (l.id ? spark(series(l.id).slice(-16).map((v, i, a) => (l.id === "kcal" && i === a.length - 1 ? a[i - 1] : v))) : "<span></span>") + '<span class="fig">' + (l.fig ? l.fig() : "") + '</span></button><div class="chart"><div></div></div><p class="rule"></p>'; l.el = e; e.firstElementChild.onclick = () => (l.n === "Settings" ? 0 : unfold(l)); $("lines").append(e); }
}
function unfold(l) {
  buzz(6); const was = openLine; if (was) { was.el.classList.remove("open"); was.el.firstElementChild.setAttribute("aria-expanded", false); was.el.querySelector(".chart").style.height = 0; openLine = null; } if (was === l) return; openLine = l; const c = l.el.querySelector(".chart"), d = c.firstElementChild; l.el.classList.add("open"); l.el.firstElementChild.setAttribute("aria-expanded", true);
  if (l.steps) d.innerHTML = l.steps.map(([n, s, k]) => "<p style='color:var(--ink);font-weight:600'>" + n + '</p><div class="steps">' + s.map((x, i) => '<i class="' + (i < k ? "on red" : i === k ? "next" : "") + '">' + x + "</i>").join("") + "</div>").join("") + '<div style="height:12px"></div>';
  else { d.innerHTML = "<canvas></canvas><p>" + l.say + "</p>" + l.sub.map((s) => '<p class="sub"><b style="color:var(--ink)">' + s[0] + "</b><span>" + s[1] + "</span></p>").join("") + '<div style="height:14px"></div>'; const m = { v: series(l.id), goal: l.goal, bar: l.bar }, cv = d.firstChild; plot(cv, m, L.w, 168, 0); grow(cv, m, L.w, 168); finger(cv, cv, m, l.el, (i) => (i === N - 1 ? l.fig() : l.f(m.v[i])), l.n, 168); }
  const h = d.offsetHeight; c.style.height = h + "px"; const sc = document.querySelector("#hist .scroll"), top = l.el.offsetTop - (was && was.el.offsetTop < l.el.offsetTop ? was.el.querySelector(".chart").firstElementChild.offsetHeight : 0), need = top + 62 + h + 30 - sc.clientHeight; if (sc.scrollTop < need) sc.scrollTo({ top: Math.min(need, top - 20), behavior: calm ? "auto" : "smooth" });
}
function buildHist() { tally(); const h = $("hundred"); chartNow(); edges(h.querySelector(".edges"), 66, 9); chart.swing = chart.swing || springs({ r: 0 }, (a) => (h.style.transform = "perspective(1100px) rotateX(" + a.r + "deg)"), 130, 7); buildLines(); }
document.querySelector("#hundred .page canvas").onclick = (e) => { const cv = e.target, c = chartNow(), b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; for (let i = 0; i < N; i++) { const [cx, cy] = c.cell(i); if (x >= cx - 2 && x <= cx + c.c + 2 && y >= cy - 2 && y <= cy + c.c + 2) { const q = box(cv); go("now"); if (i + 1 !== st.view) show(i + 1, { x: q.x + cx, y: q.y + cy, s: c.c / 364 }); return; } } };

/* ---------- the two of you ---------- */
let cheered = false;
function buildRace() {
  const strip = (l) => '<div class="seven">' + l.map(() => "<div><div class='mini'></div><span></span></div>").join("") + "</div>", d = score() - DAD;
  $("race").innerHTML = '<p style="margin:0 0 30px">You’re ' + d + " ahead, with 3 days to go.</p>" + '<p class="who"><b>You</b><em>' + score() + "</em></p>" + strip([1, 2, 3, 4, 5, 6, 7]) + '<p class="who"><b>Dad</b><em>' + DAD + "</em></p>" + strip([1, 2, 3, 4, 5, 6, 7]) + '<h2>Longest plank this week</h2><div class="pl"><span>Dad</span><span class="fig">1:21</span><p class="rule" style="--p:1"><i></i></p></div><div class="pl"><span>You</span><span class="fig">1:04</span><p class="rule" style="--p:.79"><i></i></p></div><button class="cheer' + (cheered ? " on red" : "") + '">' + (cheered ? "Cheered" : "Cheer Dad’s squat, 145 × 8") + "</button>";
  const pts = [[10, 10, 10, Math.floor(10 * st.done / 6)], [10, 8, 10, 6]]; $$(".seven").forEach((s, w) => [...s.children].forEach((c, i) => { const d1 = 31 + i, m = c.firstChild, x = dateOf(d1); m.className = "mini" + (d1 > N ? " ahead" : ""); m.append(calendar(d1, { ...x, small: true, done: d1 < N ? pts[w][i] === 10 : d1 === N && w === 0 && st.over })); c.lastChild.textContent = i < 4 ? pts[w][i] : " "; }));
  document.querySelector(".cheer").onclick = (e) => { cheered = !cheered; buzz([10, 40, 14]); e.target.classList.toggle("on", cheered); e.target.classList.toggle("red", cheered); e.target.textContent = cheered ? "Cheered" : "Cheer Dad’s squat, 145 × 8"; };
}

/* ---------- places ---------- */
let place1 = "now";
function go(to, quiet) { if (st.busy && !quiet) return; if (!quiet) buzz(5); shut(); if (to === "now" && place1 === "now" && st.view !== N) show(N); place1 = to; for (const v of ["now", "hist", "duel"]) $(v).classList.toggle("on", v === to); if (to === "hist") { buildHist(); if (quiet) document.querySelector("#hist .scroll").scrollTop = 0; } if (to === "duel") buildRace(); goText(); $$("nav button").forEach((b) => b.setAttribute("aria-current", b.dataset.go === to)); }
$$("nav button").forEach((b) => (b.onclick = () => go(b.dataset.go)));
const foot = () => ($("score").innerHTML = score() + "<i>Dad " + DAD + "</i>");
function goText() { const g = $("go"), b = g.firstElementChild, s = g.lastElementChild; g.classList.toggle("off", place1 !== "now" || (st.view === N && (st.lift || st.over))); if (st.view !== N) { b.textContent = "Back to today"; s.textContent = ""; } else { const e = room.x[room.i]; b.textContent = "Push day"; s.textContent = room.started ? e.n + ", set " + Math.min(e.sets.length, e.done.length + 1) : "9 exercises"; } }
$("go").onclick = () => { if (st.busy) return; buzz(8); st.view !== N ? show(N) : openRoom(); };

/* ---------- the workout ---------- */
const room = { i: 0, started: false, f: "w", buf: null, x: [{ n: "Bench press", g: 0, sets: [[150, 8], [150, 7], [150, 5]], done: [], v: [155, 8] }, { n: "Incline dumbbell press", g: 0, sets: [[55, 11], [55, 8]], done: [], v: [55, 12] }], rest: 0 };
const GROUPS = [["Chest", 4], ["Triceps", 2], ["Shoulders", 2], ["Abs", 1]], X = '<svg viewBox="0 0 18 18"><path d="M3 3l12 12M15 3L3 15"/></svg>', DOTS = '<svg viewBox="0 0 18 18"><path d="M2.5 9h.01M9 9h.01M15.5 9h.01" style="stroke-width:3"/></svg>', BACK = '<svg viewBox="0 0 24 18" style="width:26px;stroke:currentColor;fill:none;stroke-width:1.75"><path d="M8 2h14v14H8L1.5 9zM12 6l6 6M18 6l-6 6"/></svg>';
const padHTML = (two, last, label) => '<div class="pad"><div class="two">' + two + '</div><div class="keys">' + [1, 2, 3, "+", 4, 5, 6, "−", 7, 8, 9, "L", ".", 0, "B"].map((k) => (k === "L" ? '<button class="log" data-k="log">' + last + "</button>" : k === "B" ? '<button data-k="back" aria-label="Delete">' + BACK + "</button>" : '<button data-k="' + k + '"' + ("+−".includes(k) ? ' class="st"' : "") + ">" + k + "</button>")).join("") + "</div></div>";
const clockTxt = () => { const s = Math.floor((Date.now() - room.rest) / 1000); return mins(s); };
setInterval(() => $$(".rest").forEach((e) => (e.textContent = clockTxt())), 1000);
function drawRoom(slide) {
  const e = room.x[room.i], k = e.done.length, all = k === e.sets.length, last = room.i === room.x.length - 1; const g = GROUPS.map(([n, c], i) => { const d = i ? 0 : room.x.filter((q) => q.done.length === q.sets.length).length; return '<div class="' + (i === e.g ? "on" : "") + '"><p>' + Array.from({ length: c }, (_, j) => "<u" + (j < d ? ' class="d"' : "") + "></u>").join("") + "</p>" + n + "</div>"; }).join("");
  $("room").innerHTML = '<div class="in"><div class="head"><h1>Push day</h1><div><span class="rest">' + clockTxt() + '</span><button class="ib" data-r="more" aria-label="More">' + DOTS + '</button><button class="ib" data-r="close" aria-label="Close">' + X + '</button></div></div><div class="groups">' + g + '</div><div class="ex"><h2 class="title">' + e.n + '</h2><p class="of2">' + (all ? "Done" : "Set " + (k + 1) + " of " + e.sets.length) + '</p><div class="sets">' + e.sets.map((s, i) => '<div class="set ' + (i < k ? "done" : i === k ? "cur" : "") + '"><i>' + (i + 1) + "</i><span>" + s[0] + " × " + s[1] + '</span><b class="fig">' + by(i < k ? e.done[i] : i === k ? e.v : s) + '</b><span class="sq' + (i < k ? " red" : "") + '">' + (i < k ? CHECK : "") + '</span><p class="rule"></p></div>').join("") + '</div></div><div class="more"><button>Warm-up set</button><button>Reps left, set type</button><button>All 9 exercises</button><button>Add an exercise</button></div>' + (all ? '<button class="wide' + (last ? " fin" : "") + '" data-r="next">' + (last ? "Finish workout" : room.x[room.i + 1].n + "<small>Next</small>") + "</button>" : padHTML('<button data-f="w"></button><button data-f="r"></button>', "<span>" + '<svg viewBox="0 0 24 24" style="display:block;margin:0 auto 4px"><path d="M4.5 12.5l5 5L19.5 7"/></svg>' + "Log set</span>")) + "</div>";
  if (k && !slide) $$("#room .set .sq.red").slice(0, -1).forEach((q) => (q.style.animation = "none")); if (slide && !calm) $$("#room .ex, #room .pad").forEach((q) => q.animate([{ transform: "translateX(" + W * .5 + "px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 340, easing: "cubic-bezier(.2,.9,.25,1)" })); if (!all) figs();
}
function figs() { const e = room.x[room.i], q = $$("#room .two button"); q.forEach((b, i) => { const f = "wr"[i], on = room.f === f, t = on && room.buf !== null ? room.buf || "0" : String(e.v[i]); b.classList.toggle("on", on); b.innerHTML = t + "<small>" + (i ? "reps" : "lb") + "</small>"; }); const c = document.querySelector("#room .set.cur .fig"); if (c) c.innerHTML = by(e.v); const k = e.done.length, a = e.v[0] * (1 + e.v[1] / 30), z = e.sets[k][0] * (1 + e.sets[k][1] / 30); document.querySelector("#room .of2").textContent = "Set " + (k + 1) + " of " + e.sets.length + (Math.abs(a / z - 1) < .005 ? ", level with last time" : a > z ? ", ahead of last time" : ", behind last time"); }
const by = (v) => v[0] + '<span class="x">×</span>' + v[1];
function key(k, o) { // o: {get, set, step, buf}
  if (k === "+" || k === "−") { o.buf(null); o.set(Math.max(0, Math.round((o.get() + (k === "+" ? o.step : -o.step)) * 10) / 10)); } else { let b = o.has(); if (k === "back") b = b === null ? String(o.get()).slice(0, -1) : b.slice(0, -1); else if (b === null) b = k === "." ? "0." : k; else if (b.length < 5 && !(k === "." && b.includes("."))) b += k; o.buf(b); if (b && b !== "0.") o.set(parseFloat(b) || 0); } buzz(4);
}
let guard = 0;
$("room").onclick = (ev) => {
  const b = ev.target.closest("button"), m = document.querySelector("#room .more"); if (m && m.classList.contains("on")) { m.classList.remove("on"); if (!b || !b.dataset.r) return; } if (!b || st.busy) return; const e = room.x[room.i];
  if (b.dataset.r === "more") return m.classList.add("on"); if (b.dataset.r === "close") return closeRoom(); if (b.dataset.r === "next") { buzz(8); if (room.i === room.x.length - 1) return closeRoom(true); room.i++; room.f = "w"; room.buf = null; return drawRoom(true); }
  if (b.dataset.f) { room.f = b.dataset.f; room.buf = null; buzz(4); return figs(); } if (b.dataset.k === "log") return logSet(); if (b.dataset.k) { const i = room.f === "w" ? 0 : 1; key(b.dataset.k, { get: () => e.v[i], set: (v) => (e.v[i] = v), step: i ? 1 : 5, has: () => room.buf, buf: (x) => (room.buf = x) }); figs(); }
};
async function logSet() {
  if (Date.now() < guard) return; guard = Date.now() + 480; const e = room.x[room.i], from = box(document.querySelector("#room .two")), to = document.querySelector("#room .set.cur .fig"), b = box(to), v = e.v.slice(); buzz(16); room.started = true; room.rest = Date.now();
  if (!calm) { const g = ghost(by(v), "fig"); g.style.color = "var(--rink)"; g.style.transformOrigin = "0 0"; const w = g.offsetWidth; to.style.visibility = "hidden"; const s = springs({ x: W / 2 - w * .85, y: from.y + 16, s: 1.7 }, (a) => (g.style.transform = "translate(" + a.x + "px," + a.y + "px) scale(" + a.s + ")"), 240, 26); await Promise.race([s.go({ x: b.x, y: b.y, s: 1 }), wait(330)]); g.remove(); }
  e.done.push(v); const n = e.sets[e.done.length]; if (n) e.v = [n[0] + v[0] - e.sets[e.done.length - 1][0], n[1] + (e.done.length === 1 ? 0 : 0)]; room.f = "w"; room.buf = null; drawRoom(); buzz(10);
}
const clip = springs({ t: 0, r: 0, b: 0, l: 0 }, (a) => ($("room").style.clipPath = "inset(" + Math.max(0, a.t) + "px " + Math.max(0, a.r) + "px " + Math.max(0, a.b) + "px " + Math.max(0, a.l) + "px)"), 190, 25);
const goRect = () => ({ t: H - L.bar - 10 - L.gh, r: 24, b: L.bar + 10, l: 24 });
function openRoom() { room.rest = room.rest || Date.now(); room.f = "w"; room.buf = null; drawRoom(); const r = $("room"); r.classList.add("on"); r.setAttribute("aria-hidden", false); $("clock").classList.add("dark"); clip.set(goRect()); clip.go({ t: 0, r: 0, b: 0, l: 0 }); if (!calm) { const c = document.createElement("div"); c.style.cssText = "position:absolute;inset:0;background:#1b1917;z-index:9;pointer-events:none"; r.append(c); c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: "ease-out" }).onfinish = () => c.remove(); } }
async function closeRoom(done) { goText(); const r = $("room"); if (!calm) { const c = document.createElement("div"); c.style.cssText = "position:absolute;inset:0;background:#1b1917;z-index:9;opacity:0;pointer-events:none"; r.append(c); c.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: "ease-in", fill: "forwards" }); } $("clock").classList.remove("dark"); await Promise.race([clip.go(goRect(), { k: 260, d: 32 }), wait(420)]); r.classList.remove("on"); r.setAttribute("aria-hidden", true); if (!done) return; const b = goRect(); st.lift = true; goText(); if (!opened) place(); await land({ x: W / 2 - 14, y: b.t + L.gh / 2 - 14, s: 1.3 }, { y: -700, x: 120 }); if (st.time < 1) setTimeout(() => setTime(1), 700); else { say(); check(); } }

/* ---------- weighing in ---------- */
const w8 = { v: 210.7, buf: null };
function tray() { const t = $("tray"); w8.buf = null; t.innerHTML = padHTML('<button class="on"></button>', "Save"); t.classList.add("on"); t.setAttribute("aria-hidden", false); paintW(); buzz(6); }
const paintW = () => { document.querySelector("#tray .two button").innerHTML = (w8.buf !== null ? w8.buf || "0" : w8.v.toFixed(1)) + "<small>lb</small>"; }, hideTray = () => { $("tray").classList.remove("on"); $("tray").setAttribute("aria-hidden", true); };
$("tray").onclick = (e) => { const b = e.target.closest("[data-k]"); if (!b) return; if (b.dataset.k === "log") { today.weight = w8.v; buzz(12); hideTray(); const x = item("weight"); x.el.querySelector(".fig").innerHTML = w8.v.toFixed(1) + "<small>lb</small>"; return void setTimeout(() => complete(x), 260); } key(b.dataset.k, { get: () => w8.v, set: (v) => (w8.v = v), step: .1, has: () => w8.buf, buf: (x) => (w8.buf = x) }); paintW(); };
$("stage").addEventListener("pointerdown", (e) => { if ($("tray").classList.contains("on") && !e.target.closest("#tray")) { hideTray(); e.stopPropagation(); } }, true);
$("now").addEventListener("click", (e) => { if (opened && !e.target.closest(".row, #plot")) shut(); });

/* ---------- start ---------- */
function start() { measure(); $("clock").textContent = DAYPARTS[0].t; hero = hang(N); buildWeek(); rows(); say(); foot(); go("now", true); }
Promise.all(["800 100px 'Bodoni Moda'", "700 26px 'Bodoni Moda'", "500 17px 'Schibsted Grotesk'"].map((f) => document.fonts.load(f))).then(start, start);
let rz = 0; addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { if (st.busy) return; measure(); shut(); hero.el.remove(); hero = hang(st.view); buildWeek(); rows(); if (place1 === "hist") buildHist(); if (place1 === "duel") buildRace(); if ($("room").classList.contains("on")) drawRoom(); }, 120); });
