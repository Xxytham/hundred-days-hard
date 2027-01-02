// Behaviour: throwing, a drag let go halfway, pulling the screen away, undo, reduced motion
import { open, done } from "./sq.mjs"; const p = await open(); const w = (n) => p.waitForTimeout(n), ok = (n, c) => console.log(c ? "ok  " : "FAIL", n), S = () => p.evaluate(() => ({ scene, sel, z: Z.p, gone: left.filter((t) => t.gone).map((t) => t.id), fly: flyers.length, busy: !!raf, f: day[TODAY].f.p, water: now.water }));
const cdp = await p.context().newCDPSession(p), touch = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
const drag = async (x0, y0, x1, y1, n, hold = 0) => { await touch("touchStart", x0, y0); for (let i = 1; i <= n; i++) { await touch("touchMove", x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n); await w(12); } if (hold) await w(hold); await touch("touchEnd"); };
await w(600); ok("at rest nothing runs", !(await S()).busy);
const box = async (i) => { const r = await p.locator(`.row:nth-child(${i}) .box`).boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };
let [x, y] = await box(4); await drag(x, y, x - 10, y + 40, 8, 250); await w(700); let s = await S(); ok("let go halfway: it goes back", !s.gone.length && !s.fly && !s.water);
await drag(x, y, x - 60, y - 60, 4); await w(900); s = await S(); ok("thrown: done", s.gone.join() === "water"); await w(300); ok("undo shows", await p.locator("#undo.on").count() === 1);
await p.tap("#undo button"); await w(700); s = await S(); ok("undone", !s.gone.length && !s.water);
await drag(200, 120, 200, 190, 6, 300); await w(900); s = await S(); ok("a small pull springs back", s.scene === "now" && s.z === 1);
await drag(200, 120, 200, 420, 12); await w(1200); s = await S(); ok("a long pull steps back to the hundred", s.scene === "hist" && s.sel === "days" && s.z < .01);
const list = await p.locator("#list").boundingBox(); await drag(200, list.y + 250, 200, list.y + 40, 8); await w(500); ok("the list scrolls", await p.evaluate(() => document.getElementById("list").scrollTop > 60));
await p.tap('[data-m="protein"]'); await w(1100); const pc = await p.locator("#pic").boundingBox(); await touch("touchStart", 100, pc.y + 150); await w(200); ok("a finger on the chart reads that day", /Day \d+/.test(await p.locator("#lab").innerText())); await p.screenshot({ path: "/tmp/claude-0/s/281947574795/scratchpad/look/b-scrub.png" }); await touch("touchEnd"); await w(500); ok("and back to today", (await p.locator("#lab").innerText()) === "118 g");
await p.tap("nav button:nth-child(1)"); await w(1100); await p.tap("#band"); await w(600); const rw = await p.locator("#rw").boundingBox(); const v = () => p.evaluate(() => [RW.v, RR.v]);
await p.touchscreen.tap(330, rw.y + 50); await w(500); ok("tap right of the weight: +5", (await v())[0] === 130); await p.touchscreen.tap(80, rw.y + 50); await w(400); ok("tap left: -5", (await v())[0] === 125);
await drag(300, rw.y + 50, 120, rw.y + 50, 5); await w(900); const far = (await v())[0]; ok("a swipe rolls further: " + far, far >= 130 && far <= 175); ok("it stops on a whole step", far % 5 === 0);
await p.evaluate(() => { document.getElementById("band").click(); document.getElementById("band").click(); }); await w(900); ok("a double tap logs one set", (await p.evaluate(() => wk.exs[0].sets.length)) === 2);
console.log(p.errs); 
const q = await open({ calm: true }); await q.tap('.row:nth-child(4) .box'); await q.waitForTimeout(400); ok("reduced motion: done at once", await q.evaluate(() => left[3].gone && !flyers.length)); await q.tap('.row:nth-child(3) .open'); await q.waitForTimeout(300); ok("reduced motion: straight to the chart", await q.evaluate(() => scene === "hist" && Z.p === 0 && day[5].h.p > 2)); console.log(q.errs); await done();
