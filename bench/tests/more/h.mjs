// Film strips of the page being torn off, in made-up time so every frame counts the same
import * as L from "../../lib.mjs"; import fs from "node:fs"; import { execFileSync } from "node:child_process";
export const zoom = (z) => { const f = () => { const e = document.createElement("style"); e.textContent = "html{-webkit-text-size-adjust:" + z + "%!important}"; document.documentElement.appendChild(e); }; document.documentElement ? f() : new MutationObserver((m, x) => { if (document.documentElement) { x.disconnect(); f(); } }).observe(document, { childList: true }); };
export async function start(opt = {}) {
  const b = await L.chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), c = L.checkout("work"), s = await L.serve(c.out); { const f = c.out + "/app.js", x = fs.readFileSync(f, "utf8"); fs.writeFileSync(f, x.replace("let snk = null, snkT = 0;", "let snk = null, snkT = 0; window.__snk = () => snk;")); }
  return { b, s, stop: async () => { await b.close(); s.close(); c.drop(); }, open: async (o = {}) => {
    const q = await L.open(b, s.url, { days: 34, theme: "onyx", scale: 1, more: { "hundred-days-hard.seenHistory": "1", "hundred-days-hard.seenTray": "1", ...(o.more || {}) }, ...o });
    if (o.zoom) await q.ctx.addInitScript(zoom, o.zoom);
    await q.page.goto(s.url); await q.page.waitForTimeout(1700);
    q.touch = (type, x, y) => q.cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
    q.fake = () => q.page.evaluate(() => { let t = 1000, q = []; window.requestAnimationFrame = (f) => q.push(f); window.__tick = (ms) => { const n = q; q = []; t += ms; n.forEach((f) => f(t)); }; });
    q.tick = (ms) => q.page.evaluate((ms) => { for (let i = 0; i < Math.round(ms / 16.667); i++) window.__tick(16.667); }, ms);
    return q;
  } };
}
export function sheet(files, out, cols, w) { execFileSync("python3", ["-c", `
import sys
from PIL import Image
fs=sys.argv[4:]; cols=int(sys.argv[2]); w=int(sys.argv[3]); ims=[Image.open(f).convert('RGB') for f in fs]; ims=[i.resize((w,i.height*w//i.width),Image.LANCZOS) for i in ims]
h=ims[0].height; rows=(len(ims)+cols-1)//cols; o=Image.new('RGB',(cols*(w+6),rows*(h+6)),(90,90,200))
for k,i in enumerate(ims): o.paste(i,((k%cols)*(w+6),(k//cols)*(h+6)))
o.save(sys.argv[1])`, out, String(cols), String(w), ...files]); }
