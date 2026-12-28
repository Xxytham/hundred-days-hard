import { setup, app, ok, sum, film } from "./h.mjs";
const E = await setup();
const J = [
 async () => { const q = await app(E, { zoom: 130, scale: 2 }); await q.start("push"); await q.p.waitForTimeout(500); await q.tap('.wl5-row [data-f="w"]', 400); for (const k of "155") await q.tap('[data-action="np-key"][data-k="' + k + '"]', 40); await q.p.waitForTimeout(1000);
  await film(q, "w1", () => q.p.click('[data-action="wl-log"]'), 1900, { every: 60, cols: 7, h: 420, crop: [0, 0, 1, 0.56] }); await q.shot("w1-end"); const c = await q.calls(); console.log(JSON.stringify(c.slice(-6))); ok("err", !q.errors.length, q.errors[0]); await q.close(); },
 async () => { const q = await app(E, { theme: "light", scale: 2 }); await q.start("push"); await q.p.waitForTimeout(500); await q.tap('[data-action="focus-ex"]', 500); await q.tap('.wl5-row [data-f="w"]', 300); await q.tap('.wl5-pm[data-d="1"]', 300); await q.tap('[data-action="np-key"][data-k="hide"]', 400);
  await film(q, "w2", () => q.p.click(".wl5-tick"), 1500, { every: 50, cols: 7, h: 420, crop: [0, 0, 1, 0.7] }); await q.shot("w2-end"); const c = await q.calls(); console.log(JSON.stringify(c.slice(-6))); ok("err", !q.errors.length, q.errors[0]); await q.close(); },
];
await Promise.all(J.map((j) => j().catch((e) => ok("ran", false, String(e).slice(0, 300))))); sum(); await E.end();
