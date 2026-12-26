// The server on this computer, with SQLite standing in for Cloudflare's database. For test.mjs and the app's own checks.
import { DatabaseSync } from "node:sqlite"; import { readFileSync } from "node:fs"; import worker from "./board.js";
const db = new DatabaseSync(":memory:"); db.exec(readFileSync(new URL("schema.sql", import.meta.url), "utf8"));
const st = (sql, a = []) => { const nums = /\?\d/.test(sql), run = (m) => { const s = db.prepare(sql); return nums ? s[m](Object.fromEntries(a.map((v, i) => ["?" + (i + 1), v]).filter(([k]) => sql.includes(k)))) : s[m](...a); }; return { bind: (...v) => st(sql, v), first: async () => run("get") || null, all: async () => ({ results: run("all") }), run: async () => run("run"), _go: () => (/^\s*SELECT/i.test(sql) ? { results: run("all") } : run("run")) }; };
const env = { DB: { prepare: (s) => st(s), batch: async (l) => { db.exec("BEGIN"); try { const r = l.map((x) => x._go()); db.exec("COMMIT"); return r; } catch (e) { db.exec("ROLLBACK"); throw e; } } } };
export const serve = (method, path, text, ip) => worker.fetch(new Request("https://x" + path, { method, headers: { "cf-connecting-ip": ip }, ...(text ? { body: text } : {}) }), env);
export { db };
