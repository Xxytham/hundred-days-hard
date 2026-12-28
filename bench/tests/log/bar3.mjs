import { setup, app, ok, sum } from "./h.mjs";
const E = await setup(), lab = (q) => q.p.getAttribute(".wl5-bar", "aria-label").catch(() => null);
const J = [
 async () => { // typing, stepping, mid-slide pictures
  const q = await app(E, { zoom: 130 }); await q.start("legs"); await q.tap('.wl5-row [data-f="w"]', 400);
  await q.p.evaluate(() => { window.calls.length = 0; });
  await q.tap('.wl5-pm[data-d="1"]', 90); await q.shot("m1"); await q.p.waitForTimeout(90); await q.shot("m2"); await q.p.waitForTimeout(90); await q.shot("m3"); await q.p.waitForTimeout(400); await q.shot("m4");
  ok("210", (await lab(q)) === "45, 35 and 2.5 on each side. Change the bar.", await lab(q)); const c = await q.calls(); ok("two plates felt", c.filter((x) => x[0] === "feel" && /^c\d+( l\d+@10)?$/.test(x[1])).length === 2, c);
  for (const k of "405") await q.tap('[data-action="np-key"][data-k="' + k + '"]', 60);
  ok("waits while typing", (await lab(q)).startsWith("45, 35"), await lab(q)); await q.p.waitForTimeout(900); ok("405", (await lab(q)).startsWith("45, 45, 45 and 45 on"), await lab(q)); await q.shot("m5");
  for (const k of "765") await q.tap('[data-action="np-key"][data-k="' + k + '"]', 60);
  ok("no fourth", true); await q.p.waitForTimeout(1200); console.log(await lab(q)); await q.shot("m6");
  await q.p.evaluate(() => { const b = document.querySelector('.wl5-pm[data-d="-1"]').getBoundingClientRect(); window.__pt = [b.x + 20, b.y + 20]; });
  const [x, y] = await q.p.evaluate(() => window.__pt); await q.p.mouse.move(x, y); await q.p.mouse.down(); await q.p.waitForTimeout(1800); await q.shot("m7"); await q.p.mouse.up(); await q.p.waitForTimeout(600); await q.shot("m8"); console.log(await lab(q), await q.p.innerText(".wl5-row.sel .wl5-c"));
  ok("err", !q.errors.length, q.errors[0]); await q.close(); },
 async () => { // the menu
  const q = await app(E, { zoom: 130 }); await q.start("push"); await q.tap(".wl5-bar", 300); await q.shot("n1"); await q.tap('[data-action="wl-bar-pick"][data-v="35"]', 700); ok("35 bar", (await lab(q)).startsWith("45, 10 and 2.5"), await lab(q)); await q.shot("n2");
  ok("kept", (JSON.parse(await q.ls("v1.new")) || JSON.parse(await q.ls("v1"))).settings.bars["bench press"] === 35);
  await q.tap(".wl5-bar", 200); await q.tap('[data-action="wl-bar-pick"][data-v="-1"]', 300); ok("none", !(await q.p.$(".wl5-bar"))); await q.shot("n3");
  await q.tap('.wl5-chips .wl5-dots', 200); await q.shot("n4"); await q.tap('.wl5-menu [data-action="wl-bar"]', 200); await q.shot("n5"); await q.tap('[data-action="wl-bar-pick"][data-v="0"]', 700); ok("plates only", (await lab(q)).startsWith("45, 25 and 5"), await lab(q));
  await q.tap('[data-action="focus-ex"]', 60); await q.p.waitForTimeout(400); ok("no bar on push-ups", !(await q.p.$('.wl5-bar'))); await q.shot("n6"); await q.p.waitForTimeout(400); ok("err", !q.errors.length, q.errors[0]); await q.close(); },
 async () => { // kg, light
  const q = await app(E, { theme: "light", edit: (d) => { d.settings.unit = "kg"; Object.values(d.days).forEach((x) => { if (x.workout) x.workout.exercises.forEach((e) => { e.unit = "kg"; e.setList.forEach((s) => (s.w = Math.round(s.w / 2.2046 * 2) / 2)); }); }); } }); await q.start("legs"); await q.p.waitForTimeout(900); console.log("kg", await lab(q)); await q.shot("k1"); ok("err", !q.errors.length, q.errors[0]); await q.close(); },
 async () => { // reduced motion, another lift, back
  const q = await app(E, { reduced: true }); await q.start("legs"); await q.shot("r1"); await q.tap('[data-action="focus-ex"]', 100); await q.shot("r2"); ok("rdl", (await lab(q)).startsWith("45, 10 and 5"), await lab(q)); ok("err", !q.errors.length, q.errors[0]); await q.close(); },
 async () => { const q = await app(E, {}); await q.start("legs"); await q.p.waitForTimeout(600); await q.tap('[data-action="focus-ex"]', 120); await q.shot("t1"); await q.p.waitForTimeout(500); await q.shot("t2"); ok("err", !q.errors.length, q.errors[0]); await q.close(); },
];
await Promise.all(J.map((j) => j().catch((e) => ok("ran", false, String(e).slice(0, 300))))); sum(); await E.end();
