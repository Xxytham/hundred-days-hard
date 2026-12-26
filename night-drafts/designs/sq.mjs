import { createRequire } from "module"; const { chromium } = createRequire(import.meta.url)("playwright");
import http from "http"; import fs from "fs"; import path from "path";
export const dir = "/tmp/claude-0/s/281947574795/scratchpad/designs/square/";
export const srv = http.createServer((q, r) => { const f = path.join(dir, q.url.split("?")[0] === "/" ? "index.html" : q.url.split("?")[0]); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2" }[path.extname(f)] || "application/octet-stream" }); r.end(fs.readFileSync(f)); });
await new Promise((ok) => srv.listen(0, "127.0.0.1", ok)); export const url = "http://127.0.0.1:" + srv.address().port + "/";
export const b = await chromium.launch();
export async function open({ w = 412, h = 892, scale = 1, theme = "light", calm = false, css = "" } = {}) { const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: scale, isMobile: true, hasTouch: true, colorScheme: theme, reducedMotion: calm ? "reduce" : "no-preference" }); const p = await c.newPage(); p.setDefaultTimeout(3000); p.errs = []; p.on("pageerror", (e) => p.errs.push(String(e.stack).slice(0, 400))); p.on("console", (m) => m.type() === "error" && p.errs.push(m.text())); await p.goto(url); if (css) await p.addStyleTag({ content: css }); await p.waitForTimeout(900); return p; }
export const done = async () => { await b.close(); srv.close(); };
