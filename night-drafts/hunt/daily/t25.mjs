import { boot, at, fmtW, later, X, flat, seed, finishAll, skip } from "./h.mjs";
const T = "2026-12-30", log = (...a) => console.log(...a);
const { p, mk, end } = await boot();
await p.w(5500); await p.start("pull"); await p.w(1500);
const n = async () => (await p.day(T)).workout.exercises[0].setList.length;
await p.page.evaluate(() => { const s = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (/v1/.test(k)) console.log("WRITE " + k + " " + new Error().stack.split("\n").slice(2, 6).join(" < ")); return s.call(this, k, v); }; }); p.page.on("console", (m) => log("  " + m.text().replace(/http:\/\/[^)]*index.html|http:\/\/127[^:]*:\d+/g, "")));
await p.tap('[data-action="set-more"]', 100); log("0.1s", await n());  await p.kill(); await p.tap('[data-action="open-workout"]', 400); log("rows after kill", await p.page.locator(".wl5-row").count());
await end();
