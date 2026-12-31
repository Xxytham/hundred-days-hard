import { setup, app, ok, sum } from "./h.mjs";
const E = await setup();
// give the last few push days times: 120 s between ticks, sets of 8 -> about 95 s of rest
const timed = (d) => { Object.values(d.days).forEach((x) => { const w = x.workout; if (!w) return; let t = Math.round(w.startedAt / 1000); w.exercises.forEach((e, i) => e.setList.forEach((s) => { t += 60 + s.r * 3 + (i % 3) * 30; s.t = t; })); }); };
const J = [
 async () => { const q = await app(E, { zoom: 130, edit: timed }); await q.start("push"); await q.p.waitForTimeout(400); await q.tap(".wl5-tick", 300); 
  const skip = (s) => q.p.evaluate((s) => { window.__skip = (window.__skip || 0) + s * 1000; }, s);
  const g = await q.p.evaluate(() => { const i = document.querySelector(".wl-gauge i"); return i && i.style.cssText; }); console.log("bench rest", g); ok("60 s", /duration: 60s/.test(g), g);
  await skip(22); await q.tap('.wl5-row.next [data-f="w"]', 1300); await q.shot("rs1"); await skip(28); await q.tap('[data-action="np-key"][data-k="hide"]', 1200); await q.shot("rs2");
  await skip(9); await q.p.waitForTimeout(1000); await q.tap('.wl5-row.next [data-f="w"]', 1300); await q.shot("rs3"); ok("ready", await q.p.$(".wl-rest.ready"));
  await q.tap('[data-action="np-key"][data-k="hide"]', 300); const td = await q.today(); ok("t kept", td.workout.exercises[0].setList[0].t > 1.7e9, td.workout.exercises[0].setList);
  // reload mid-rest: goes on
  await q.p.reload(); await q.p.waitForTimeout(1200); ok("the log's back by itself", await q.p.$("#sheet .ws.wl")); console.log("after reload", await q.p.innerText(".wl-rest").catch(() => "none")); await q.close(); },
 async () => { const q = await app(E, { theme: "light", edit: timed }); await q.start("push"); await q.p.waitForTimeout(400); await q.tap(".wl5-tick", 300); await q.p.evaluate(() => { window.__skip = 30000; }); await q.tap('.wl5-row.next [data-f="w"]', 1300); await q.shot("rs4"); await q.close(); },
 async () => { // the buzz comes by itself, once: a short rest, in real time
  const q = await app(E, { theme: "light", edit: (d) => { Object.values(d.days).forEach((x) => { const w = x.workout; if (!w) return; let t = Math.round(w.startedAt / 1000); w.exercises.forEach((e) => e.setList.forEach((s) => { t += 30 + s.r * 3; s.t = t; })); }); } });
  await q.start("push"); await q.p.waitForTimeout(400); await q.tap(".wl5-tick", 300); await q.p.waitForTimeout(31500); const c = (await q.calls()).filter((x) => x[0] === "feel" && /d96 d96/.test(x[1])); ok("one buzz", c.length === 1, c); await q.shot("rs5"); await q.close(); },
 async () => { const q = await app(E, {}); await q.start("push"); await q.tap(".wl5-tick", 1200); ok("nothing known: only the time", !(await q.p.$(".wl-gauge")) && !!(await q.p.$(".wl-rest"))); await q.shot("rs6"); ok("err", !q.errors.length, q.errors[0]); await q.close(); },
];
await Promise.all(J.map((j) => j().catch((e) => ok("ran", false, String(e).slice(0, 300))))); sum(); await E.end();
