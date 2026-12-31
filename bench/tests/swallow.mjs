// Code swallowed by a comment: a // in the middle of a line that the rest of the line's code ended up in. (From v1.26 to v1.31 the scores
// jumped to their places instead of gliding because of one.) node bench/tests/swallow.mjs
import fs from "node:fs"; const s = fs.readFileSync(new URL("../../app.html", import.meta.url), "utf8"), i = s.lastIndexOf("<script>"), js = s.slice(i + 8), n = js.length, bad = []; let line = s.slice(0, i).split("\n").length, k = 0, prev = "";
const CODE = /else \{| if \([^)]*\) \{|; (if|for|while) \(|; (const|let) [\w{[]|; return |=> |\w\.\w+\([^)]*\)[;,]|[a-z]\.\w+ = |, [a-z]\w* = [a-z]\w*\.\w/;
while (k < n) {
  const c = js[k];
  if (c === "\n") { line++; k++; continue; }
  if (c === '"' || c === "'") { let j = k + 1; while (j < n && js[j] !== c) j += js[j] === "\\" ? 2 : 1; k = j + 1; prev = "x"; continue; }
  if (js.startsWith("//", k)) { const j = js.indexOf("\n", k), t = js.slice(k, j); if (js.slice(js.lastIndexOf("\n", k) + 1, k).trim() && CODE.test(t)) bad.push([line, t.slice(0, 200)]); k = j; continue; }
  if (js.startsWith("/*", k)) { const j = js.indexOf("*/", k) + 2; line += js.slice(k, j).split("\n").length - 1; k = j; continue; }
  if (c === "/" && ("(,=:[!&|?{};+".includes(prev) || /return$/.test(js.slice(Math.max(0, k - 8), k).trimEnd()))) { let j = k + 1, cl = false; while (j < n && (js[j] !== "/" || cl)) { if (js[j] === "\\") j++; else if (js[j] === "[") cl = true; else if (js[j] === "]") cl = false; j++; } k = j + 1; prev = "x"; continue; }
  if (c.trim()) prev = c; k++;
}
bad.forEach(([l, t]) => console.log("BAD  line " + l + ": " + t)); console.log(bad.length ? bad.length + " went wrong" : "nothing swallowed, all good"); process.exit(bad.length ? 1 : 0);
