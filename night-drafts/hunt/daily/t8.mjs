import { boot, at, fmtW, later, X, flat } from "./h.mjs";
const { p, mk, end } = await boot();
const log = (...a) => console.log(...a);
await p.start("push");
// real hit area by probing elementFromPoint around each control
const hit = (sel, i = 0) => p.page.evaluate(([sel, i]) => { const el = document.querySelectorAll(sel)[i]; if (!el) return null; const r = el.getBoundingClientRect(), cx = r.x + r.width / 2, cy = r.y + r.height / 2; const own = (x, y) => { const t = document.elementFromPoint(x, y); return t && t.closest("button, a, [data-action]") === el; }; let l = 0, rr = 0, u = 0, d = 0; while (l < 80 && own(cx - l, cy)) l++; while (rr < 80 && own(cx + rr, cy)) rr++; while (u < 80 && own(cx, cy - u)) u++; while (d < 80 && own(cx, cy + d)) d++; return Math.round(r.width) + "x" + Math.round(r.height) + " hit " + (l + rr) + "x" + (u + d); }, [sel, i]);
for (const s of [".wl5-tick", ".wl5-c", ".wl5-plus", ".wl5-chip", ".wl5-dots", ".wl5-x .wl5-dots", ".wl5-xb", ".wl5-addb", ".wl-ic", ".ws-x", ".wl5-g"]) log(s, await hit(s));
await p.tap('[data-action="wl-cell"]'); for (const s of [".wl5-pm", ".wl5-tok", ".wl5-toks > div:last-child .wl5-tok", ".wl5-key", ".wl5-key.log", ".wl5-key.sw", ".wl5-key.hide"]) log(s, await hit(s));
await end();
