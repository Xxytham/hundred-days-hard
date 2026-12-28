// Finding an exercise with the keyboard up, automatic tasks taken off and put back, and what counts as not shared
import { OUT } from "./out.mjs"; import * as L from "../lib.mjs"; const O = OUT + "find-";
const c = L.checkout("work"), s = await L.serve(c.out), b = await L.chromium.launch(), at = Date.parse("2026-12-24T16:40:00-05:00"), D = "2026-12-24"; let bad = 0, n = 0;
const ok = (t, v, x) => { n++; if (!v) { bad++; console.log("BAD ", t, x === undefined ? "" : JSON.stringify(x)); } };
const st = (p) => p.evaluate(() => { const v = JSON.parse(localStorage["hundred-days-hard.v1"]), j = JSON.parse(localStorage["hundred-days-hard.v1.new"] || "{}"); return { settings: j.settings || v.settings, days: { ...v.days, ...(j.days || {}) } }; });
const go = async (name, x, f) => { const o = await L.open(b, s.url, { days: 34, frozen: at, runs: true, ...x, more: { "hundred-days-hard.seenHistory": "1", "hundred-days-hard.seenTray": "1" } }), p = o.page; p.setDefaultTimeout(4000);
  if (x.init) await o.ctx.addInitScript(x.init);
  if (x.zoom) await o.ctx.addInitScript((z) => addEventListener("DOMContentLoaded", () => { const e = document.createElement("style"); e.textContent = "html{-webkit-text-size-adjust:" + z + "%!important}"; document.head.append(e); dispatchEvent(new Event("resize")); }), x.zoom);
  const click = (q) => p.evaluate((q) => { const e = document.querySelector(q); if (e) e.click(); return !!e; }, q), wait = (ms) => p.waitForTimeout(ms);
  try { await p.goto(s.url); await wait(1500); await f(p, { click, wait, shot: (k) => p.screenshot({ path: O + name + "-" + k + ".png" }) }); } catch (e) { ok(name + " stopped " + e.message.split("\n")[0], false); await p.screenshot({ path: O + name + "-bad.png" }); }
  ok(name + " no errors", !o.errors.length, o.errors[0]); await o.close(); };

// kb: how tall the page is with the keyboard up; 0: the phone never tells the page, and the keyboard just covers the lower half.
// Either way scrolling is taken away, as a phone does when its own scroll to the caret cuts the page's short.
const look = (p, kb, h) => p.evaluate(([edge]) => { const i = document.querySelector("#pl-new, #wl5-add-in"), r = i.getBoundingClientRect(), head = document.querySelector("#sheet .ws-head").getBoundingClientRect().bottom, l = [...document.querySelectorAll("#pl-sugg .wl5-sg, #wl5-sugg .wl5-sg")].map((e) => { const q = e.getBoundingClientRect(), at = document.elementFromPoint(q.left + q.width / 2, Math.min(q.top + 20, edge - 1)); return { t: e.dataset.n, in: q.top >= r.bottom - 1 && q.bottom <= edge + 1 && !!at && e.contains(at) }; }); return { focus: document.activeElement === i, box: r.top >= head - 1 && r.bottom < edge, l }; }, [kb || Math.round(h * 0.55)]);
const search = async (p, g, kb, W, H, name, inp, most) => {
  await p.locator(inp).scrollIntoViewIfNeeded(); const y = await p.evaluate(() => document.getElementById("sheet").scrollTop); await p.tap(inp); if (kb) await p.setViewportSize({ width: W, height: kb }); await g.wait(450);
  let l = await look(p, kb, H); ok(name + ": the box is in view and typed into", l.focus && l.box, l);
  await p.keyboard.type("pre", { delay: 40 }); await g.wait(450); l = await look(p, kb, H); await g.shot(name); ok(name + ": what it finds is above the keyboard", l.focus && l.box && l.l.length > 2 && l.l.slice(0, most).every((x) => x.in), l);
  await g.click(".find-x"); await g.wait(80); l = await look(p, kb, H); ok(name + ": × clears it, keyboard still up", l.focus && !l.l.some((x) => x.t === "pre"), l);
  return y;
};
const phone = (name, W, H, kb, zoom, most) => go(name, { size: { width: W, height: H }, zoom, theme: "onyx", init: () => { window.__noScroll = () => { const s = Element.prototype.scrollTo; Element.prototype.scrollTo = function () {}; return s; }; window.__noScroll(); } }, async (p, g) => {
  await g.click('.tab[data-tab="today"]'); await g.wait(400); await g.click('#tray [data-action="start-workout"], #tray [data-action="open-workout"]'); await g.wait(900);
  const rows = () => p.evaluate(() => document.querySelectorAll(".pl-row").length), n0 = await rows(), y = await search(p, g, kb, W, H, "plan", "#pl-new", most);
  ok("plan: the list is there while the box is empty", await p.evaluate(() => document.querySelector(".pl-list").getBoundingClientRect().height > 100));
  await g.click(".find-x"); if (kb) await p.setViewportSize({ width: W, height: H }); await g.wait(400); ok("plan: × again leaves the search, where it was", await p.evaluate((y) => !document.querySelector(".finding") && Math.abs(document.getElementById("sheet").scrollTop - y) < 3 && document.querySelector(".pl-top").getBoundingClientRect().height > 0, y));
  await p.tap("#pl-new"); await p.keyboard.type("Landmine press"); await g.wait(200); ok("plan: Back leaves the search, not the plan", await p.evaluate(() => window.__appBack() && !document.querySelector(".finding") && !!document.getElementById("pl-new") && !document.getElementById("pl-new").value)); await g.wait(150);
  await p.tap("#pl-new"); await p.keyboard.type("Landmine press"); await g.wait(200); await p.tap("#pl-sugg .new"); await g.wait(400); ok("plan: a new one lands on the list", (await rows()) === n0 + 1 && await p.evaluate(() => /Landmine press/.test(document.querySelector(".pl-list").innerText) && !document.querySelector(".finding")), [n0, await rows()]);
  for (let i = 0; i < 8 && !(await p.$('[data-action="plan-start"]')); i++) { await g.click('[data-action="plan-next"]'); await g.wait(250); }
  await g.click('[data-action="plan-start"]'); await g.wait(1200); await g.click('[data-action="wl-add-open"]'); await g.wait(200); await search(p, g, kb, W, H, "log", "#wl5-add-in", most);
  await g.click(".find-x"); if (kb) await p.setViewportSize({ width: W, height: H }); await g.wait(400); ok("log: × again leaves it", await p.evaluate(() => !document.querySelector(".finding") && !document.getElementById("wl5-add") && !!document.querySelector(".wl5-groups")));
  const list = async () => (await st(p)).days[D].workout.exercises.map((e) => e.name), l0 = await list(); await g.click('[data-action="wl-add-open"]'); await g.wait(200); await p.keyboard.type("leg pr"); await g.wait(250); await p.tap('#wl5-sugg [data-n="Leg press"]'); await g.wait(700);
  ok("log: the one tapped is in the workout and open", !l0.includes("Leg press") && (await list()).includes("Leg press") && await p.evaluate(() => !document.querySelector(".finding") && /Leg press/.test(document.querySelector(".wl5-eh, .wl5-ex").innerText)), await list());
  await g.click('[data-action="w-edit"]'); await g.wait(250); ok("reorder: Add exercise is there", await g.click('#sheet .btn-row [data-action="wl-add-open"]')); await g.wait(250); ok("reorder: it's the same search", await p.evaluate(() => !!document.querySelector(".finding") && document.activeElement.id === "wl5-add-in"));
  await p.keyboard.type("Zercher carry"); await p.keyboard.press("Enter"); await g.wait(500); ok("reorder: Enter adds what's typed", (await list()).includes("Zercher carry"), await list());
});

const names = (p) => p.evaluate(() => { const g = (q) => [...document.querySelectorAll(q)].map((e) => e.querySelector("[data-id]").dataset.id); return { on: g(".st-tasks li:not(.off)"), off: g(".st-tasks li.off") }; });
const page = async (g, k) => { await g.click(".plate"); await g.wait(250); await g.click('[data-action="set-page"][data-p=""]'); await g.wait(250); await g.click('[data-action="set-page"][data-p="' + k + '"]'); await g.wait(300); };
const past = (d) => JSON.stringify(Object.keys(d).filter((x) => x < D).map((x) => [x, d[x].habits]));
await Promise.all([
  phone("told", 412, 915, 545, 130, 7), phone("covered", 412, 915, 0, 130, 7), phone("small", 360, 740, 420, 150, 3),
  go("tasks", { edit: (d) => { const y = d.days[D]; y.health = { ...(y.health || {}), steps: 14000 }; y.protein = 500; y.habits = { ...y.habits, steps: false, protein: false }; } }, async (p, g) => {
    const full = () => p.evaluate(() => document.querySelector(".plate, #main").innerText.slice(0, 40)), d0 = (await st(p)).days, h0 = await full(); await page(g, "tasks"); const n0 = await names(p); ok("nothing waits while they're all on", !n0.off.length && ["workout", "protein", "steps", "sleep"].every((x) => n0.on.includes(x)), n0);
    for (const id of ["workout", "protein", "steps", "sleep"]) { await g.click('[data-action="del-habit"][data-id="' + id + '"]'); await g.wait(120); }
    let l = await names(p); ok("all four wait at the end of the list", l.off.join() === "workout,protein,steps,sleep" && l.on.length === n0.on.length - 4, l); await g.shot("off");
    await g.click('[data-action="food-mode"]'); for (const id of l.off) { await g.click('[data-action="add-auto"][data-id="' + id + '"]'); await g.wait(120); }
    l = await names(p); ok("and each comes back with one tap", !l.off.length && l.on.join() === n0.on.join(), l); const e = await st(p);
    ok("ticked at once when it's already met", e.days[D].habits.steps === true && e.days[D].habits.protein === true, e.days[D].habits); ok("no past day changed", past(d0) === past(e.days)); ok("nor the streak", (await full()) === h0);
    ok("no gap is left behind for the same day", e.settings.habits.every((h) => !h.removedOn && !h.off), e.settings.habits);
    await g.click('[data-action="del-habit"][data-id="steps"]'); await g.wait(150); await p.evaluate(() => { const b = document.querySelector("#toast button"); if (b) b.click(); }); await g.wait(150); ok("Undo still puts it back", !(await names(p)).off.length);
  }),
  go("gap", { edit: (d) => { d.settings.habits.find((h) => h.id === "steps").removedOn = "2026-12-10"; } }, async (p, g) => { await page(g, "tasks"); ok("one taken off weeks ago waits too", (await names(p)).off.join() === "steps", await names(p)); await g.click('[data-action="add-auto"][data-id="steps"]'); await g.wait(200); const h = (await st(p)).settings.habits.find((x) => x.id === "steps"); ok("the weeks without it stay without it", !h.removedOn && JSON.stringify(h.off) === JSON.stringify([["2026-12-10", D]]), h); }),
  go("web", { web: true, edit: (d) => { d.settings.food = false; d.settings.habits = d.settings.habits.filter((h) => h.id === "water"); } }, async (p, g) => { await page(g, "tasks"); ok("no watch and no food: only the workout is offered", (await names(p)).off.join() === "workout", await names(p)); }),
  go("routes", { init: () => { window.__miss = ["exercise routes"]; window.AndroidBridge.healthMissing = () => JSON.stringify(window.__miss); window.AndroidBridge.healthRoutes = () => { window.__asked = true; }; }, edit: (d) => { d.settings.rowing = true; const x = d.days["2026-12-22"]; x.health = { ...(x.health || {}), sessions: [{ name: "Rowing", min: 40, start: Date.parse("2026-12-22T12:00:00Z"), row: true, water: true, sec: 2400 }] }; } }, async (p, g) => {
    const row = () => p.evaluate(() => document.getElementById("st-health").innerText); await page(g, "tracking"); ok("routes missing still says Connected", /Connected/.test(await row()) && !/Partly/.test(await row()), await row());
    await p.evaluate(() => { window.__miss = ["steps", "exercise routes"]; }); await page(g, "tracking"); await g.click('#st-health [data-action="st-open"]'); await g.wait(250); ok("steps missing says so, routes don't", /Partly shared/.test(await row()) && /Not shared: steps\./.test(await row()), await row()); await p.evaluate(() => { window.__miss = ["exercise routes"]; });
    await g.click('.tab[data-tab="history"]'); await g.wait(400); await g.click('[data-action="hist"][data-k="rowing"]'); await g.wait(500); ok("Rowing asks for them", await g.click('[data-action="health-routes"]') && await p.evaluate(() => window.__asked === true));
    await p.evaluate(() => { window.__onResume(); }); await g.wait(500); const a = await p.evaluate(() => window.__b.last.from); await p.evaluate(() => { window.__miss = []; window.__onResume(); }); await g.wait(700); const z = await p.evaluate(() => window.__b.last.from); ok("once they're on, the whole challenge is read again", z < a && z <= "2026-11-25", [a, z]); ok("and Rowing stops asking", !(await p.$('[data-action="health-routes"]')));
  }),
]);
console.log(n - bad + " of " + n + " fine"); await b.close(); s.close(); c.drop();
