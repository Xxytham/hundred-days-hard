import { boot, at, fmtW, later, X, flat } from "./h.mjs";
const T = "2026-12-30", log = (...a) => console.log(...a);
const { p, mk, end } = await boot();
const seed = async (q, f) => { await q.page.evaluate((src) => { const v = JSON.parse(localStorage.getItem("hundred-days-hard.v1")); (0, eval)("(" + src + ")")(v); localStorage.removeItem("hundred-days-hard.v1.new"); delete v.rev; localStorage.setItem("hundred-days-hard.v1", JSON.stringify(v)); }, String(f)); await q.page.reload(); await q.w(900); };
const kc = p; // Ryans
{ const r = await mk({}); await r.kill0?.(); 
  await r.page.evaluate(() => { for (const t of ["pagehide", "visibilitychange"]) window.addEventListener(t, (e) => e.stopImmediatePropagation(), true); });
  await seed(r, (v) => { v.settings.code = "Ryans"; v.settings.updatedAt = Date.now(); });
  await r.tap("#fab"); log("ryan menu:", flat(await r.txt("#fab-menu"))); await r.shot("t10-rfab"); await r.tap('#fab-menu [data-type="lower"]', 400); log(flat(await r.txt())); await r.shot("t10-rplan");
  for (let i = 0; i < 6 && !(await r.page.$('[data-action="plan-start"]')); i++) await r.tap('[data-action="plan-next"]', 120); await r.tap('[data-action="plan-start"]', 400); await r.shot("t10-rlog"); log(flat(await r.txt()).slice(0, 600));
  await r.tap('.wl5-ex .wl5-dots', 200); await r.tap('.wl5-menu [data-action="wl-movemenu"]', 200); log("move menu:", JSON.stringify(await r.txt(".wl5-menu"))); await r.shot("t10-rmove"); log(r.errors); await r.close(); }
{ // saved workout: move up / down
  await p.start("push"); for (let i = 0; i < 3; i++) await p.tap('[data-action="set-tick"]', 200, i); await p.tap('.wl5-foot, [data-action="focus-ex"]:has-text("Next")', 400).catch(() => {}); 
  await p.tap('[data-action="set-tick"]', 200); log(await p.txt(".wl5-ex h3"));
  await p.tap('[data-action="wl-menu"]'); await p.tap('.wl-menu [data-action="wl-finish"]', 300); log("ask first, back:"); await p.back(); log("sheet hidden after Back on 'Finish now?':", await p.page.evaluate(() => document.getElementById("sheet").hidden));
  await p.tap("#fab", 400); await p.tap('[data-action="wl-menu"]'); await p.tap('.wl-menu [data-action="wl-finish"]', 300); await p.tap('.wl5-ask [data-action="w-save"]', 6500); await p.tap(X, 800);
  await p.tap('[data-action="open-workout"]', 400); const names = () => p.page.evaluate(() => [...document.querySelectorAll(".wl5-ex h3, .wl5-xn")].map((x) => x.innerText)); log("shown:", await names()); log(fmtW((await p.day(T)).workout));
  await p.tap('.wl5-x:has-text("Incline") .wl5-dots', 200).catch(async () => log("incline is open")); await p.shot("t10-savedmenu"); await p.tap('.wl5-menu [data-action="wl-up"]', 300); log("after Move up:", await names()); log(fmtW((await p.day(T)).workout)); }
log(p.errors);
await end();
