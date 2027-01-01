import { OUT } from "./out.mjs"; import * as L from "../lib.mjs";
import { duo as other } from "../seed.mjs";
const O = OUT + "quick-";
// Push-ups on the fly: from Now, from the shortcut, typed in on a phone that can't count, its page in History, Undo, the points
const c = L.checkout("work"), s = await L.serve(c.out), b = await L.chromium.launch({ args: ["--disable-3d-apis"] }), at = Date.parse("2026-12-24T16:40:00-05:00"), D = other("2026-12-24");
const more = { "hundred-days-hard.seenHistory": "1", "hundred-days-hard.duo": JSON.stringify(D.mine), "hundred-days-hard.repHow": "1" };
let bad = 0, n = 0;
const ok = (t, v, x) => { n++; if (!v) { bad++; console.log("BAD ", t, x === undefined ? "" : JSON.stringify(x)); } };
const low = (st) => Object.values(st.days).forEach((d) => d.workout && d.workout.exercises.forEach((e) => { if (/push-ups?$/i.test(e.name)) { e.setList.forEach((y) => (y.r = Math.min(y.r, 8))); e.reps = 8; } }));
const J = { light: {}, onyx: { theme: "onyx", zoom: 130 }, web: { web: true }, small: { size: { width: 360, height: 640 }, zoom: 150 }, mon: { frozen: Date.parse("2026-12-21T16:40:00-05:00"), day: "2026-12-21" } };
const which = (process.argv[2] || "light,onyx,web,small,mon").split(",");
const zoomed = (z) => addEventListener("DOMContentLoaded", () => { const e = document.createElement("style"); e.textContent = "html{-webkit-text-size-adjust:" + z + "%!important}"; document.head.append(e); dispatchEvent(new Event("resize")); });
const sensors = () => { const B = window.AndroidBridge; B.repStart = () => { window.__s = { near: 0, lux: 300, flat: 0 }; window.__beat = setInterval(() => window.__rep && window.__rep(__s.near, __s.lux, __s.flat), 100); }; B.repStop = () => clearInterval(window.__beat); B.setShortcuts = (j) => (window.__sc = j); };
await Promise.all(which.map(async (k) => {
  const x = J[k], o = await L.open(b, s.url, { days: 34, frozen: at, runs: true, ai: true, edit: low, more: x.day ? { ...more, "hundred-days-hard.duo": JSON.stringify(other(x.day).mine) } : more, ...x }), p = o.page; p.setDefaultTimeout(3000);
  if (x.zoom) await o.ctx.addInitScript(zoomed, x.zoom);
  if (!x.web) await o.ctx.addInitScript(sensors);
  const shot = (y) => p.screenshot({ path: O + "q-" + k + "-" + y + ".png" }), txt = () => p.evaluate(() => (document.querySelector("#rep") || {}).innerText || "");
  const today = () => p.evaluate((d) => { const a = JSON.parse(localStorage["hundred-days-hard.v1"]), w = JSON.parse(localStorage["hundred-days-hard.v1.new"] || "{}"); return (w.days && w.days[d]) || a.days[d] || {}; }, x.day || "2026-12-24"), quick = async () => (await today()).pushups || [];
  const undo = () => p.evaluate(() => { const l = [...document.querySelectorAll(".toast button")]; if (l.length) l[l.length - 1].click(); });
  const wide = () => p.evaluate(() => [...document.querySelectorAll("#tray *, #rep *, #main *")].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.right > innerWidth + 1 && !e.closest("svg, .xglass, .gstrip, .rep-old, .rep-st") && !e.matches(".rep-glint"); }).map((e) => e.className || e.tagName).slice(0, 4));
  try {
    await p.goto(s.url); await p.waitForTimeout(2600); await shot("now");
    let w = await wide(); ok(k + " nothing past the edge on Now", !w.length, w);
    if (!x.web) ok(k + " the shortcut is sent first", /^\[\{"id":"pushups","name":"Push-ups"/.test(await p.evaluate(() => window.__sc || "")), await p.evaluate(() => window.__sc));
    const score = () => p.evaluate(() => { const e = document.querySelector('[data-sc="me"]'); return e ? e.textContent : ""; }), s0 = await score();
    await p.click('.tab[data-tab="today"]'); await p.waitForTimeout(450); await shot("menu"); w = await wide(); ok(k + " nothing past the edge in the menu", !w.length, w); ok(k + " Push-ups is on top", await p.evaluate(() => (() => { const l = [...document.querySelectorAll("#tray .tr-row")].map((e) => e.innerText); return l.findIndex((y) => y.startsWith("Push-ups")) <= 1 && l.length > 1; })())); await p.click(".fab-pu"); await p.waitForTimeout(700); await shot("open"); ok(k + " the menu is closed", !(await p.$("#tray-wrap.open"))); w = await wide(); ok(k + " nothing past the edge in the counter", !w.length, w);
    if (!x.web) {
      ok(k + " says the best", /Best 8/.test(await txt()), await txt()); await p.evaluate(() => { __s.flat = 1; }); await p.waitForTimeout(5700);
      for (let i = 0; i < 9; i++) { await p.evaluate(() => { __s.near = 1; __rep(1, 40, 1); }); await p.waitForTimeout(120); await p.evaluate(() => { __s.near = 0; __rep(0, 300, 1); }); await p.waitForTimeout(390); }
      await p.waitForTimeout(700); ok(k + " gold past the best", /New best/.test(await txt()) && /\+1/.test(await txt()), await txt()); await shot("gold"); await p.waitForTimeout(500);
      await p.evaluate(() => { __s.flat = 0; }); await p.waitForTimeout(2300); await shot("done"); w = await wide(); ok(k + " nothing past the edge when done", !w.length, w);
      ok(k + " kept as it's picked up, with − and +", (await quick()).length === 1 && /(Set 1|New best)\s+9 reps/.test(await txt()), await txt()); await p.evaluate(() => window.__appBack()); await p.waitForTimeout(600); ok(k + " nothing to save: Back closes it", !(await p.$("#rep")));
    } else {
      ok(k + " touch for each, or type it", /Start[\s\S]*Type it in/.test(await txt()), await txt()); await p.click('[data-action="rep-type"]'); await p.waitForTimeout(250); ok(k + " the number, from the last best", /^Push-ups\s+8\s[\s\S]*Save/.test(await txt()), await txt()); await p.click('[data-action="rep-key"][data-k="9"]'); await p.waitForTimeout(150); await shot("typed"); await p.click('[data-action="rep-save"]'); await p.waitForTimeout(500);
    }
    await shot("saved"); const q = await quick(); ok(k + " one set kept", q.length === 1 && q[0].n === 9 && !!q[0].auto === !x.web, q);
    ok(k + " no workout made", k === "mon" || !(await today()).workout);
    await p.waitForTimeout(400); { await p.click('.tab[data-tab="today"]'); await p.waitForTimeout(450); ok(k + " today's count in the menu", /9\s+today/.test(await p.innerText(".fab-pu")), await p.innerText(".fab-pu")); await shot("menu2"); await p.evaluate(() => window.__appBack ? window.__appBack() : document.querySelector(".tray-scrim").click()); await p.waitForTimeout(250); }
    await p.waitForTimeout(1500); const s1 = await score(); if (k === "mon") ok("a new best on the fly is worth 5", +s1 === +s0 + 5, [s0, s1]); else ok(k + " the week's two bests are used up", s1 === s0, [s0, s1]);
    // a second one, from the shortcut, typed, closed, then Undo
    await p.evaluate(() => window.__shortcut("pushups")); await p.waitForTimeout(400); const ty = await p.$('[data-action="rep-type"]'); if (ty) await ty.click(); await p.waitForTimeout(200);
    ok(k + " starts from the last set", /^Push-ups\s+9\s[\s\S]*Save/.test(await txt()), await txt()); await shot("type");
    for (const x of ["1", "2", "del", "4"]) await p.click('[data-action="rep-key"][data-k="' + x + '"]'); await p.waitForTimeout(150); ok(k + " typed: 14", /\s14\s+New best\s+\+5\s/.test(await txt()), await txt());
    await p.click('[data-action="rep-close"]'); await p.waitForTimeout(500); ok(k + " closed", !(await p.$("#rep")));
    await undo(); await p.waitForTimeout(400); ok(k + " Undo keeps it", (await quick()).length === 2, await quick());
    await p.click('.tab[data-tab="history"]'); await p.waitForTimeout(600); await shot("hist"); await p.click('.hg[data-k="pushups"]'); await p.waitForTimeout(500); await shot("page");
    ok(k + " two sets listed", (await p.$$(".row-t.pu")).length === 2); w = await wide(); ok(k + " nothing past the edge on its page", !w.length, w);
    await p.click('[data-action="push-del"]'); await p.waitForTimeout(400); ok(k + " removed", (await quick()).length === 1); await undo(); await p.waitForTimeout(400); ok(k + " and back", (await quick()).length === 2);
  } catch (e) { bad++; console.log("BAD ", k, "stopped:", e.message.split("\n")[0]); await shot("fail"); }
  ok(k + " no errors", !o.errors.length, o.errors[0]); await o.close();
}));
console.log(n - bad + " of " + n + " fine"); await b.close(); s.close(); c.drop();
