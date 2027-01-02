  // Both weeks side by side, as every screen here reads them. Theirs is what was in their last box.
  function duoData() {
    const W = lbWeek(), T = duo.them || {}, M = duo.mine, last = addDays(W.week, -7), before = addDays(W.week, -14), my = myWeek(), none = [0, 0, 0, 0, 0, 0, 0].map(() => [0, 0, 0, 0]);
    const tc = T.cheers || {}, theirs = (week) => (T.week === week ? { d: T.days, w: T.wins || [], c: T.contest } : (T.past || {})[week]);
    const list = (week, mine, them) => mine.map((w) => ({ ...w, id: winId(week, w), p: "me", c: tc[winId(week, w)] ? 1 : 0 })).concat(them.map((w) => ({ ...w, id: winId(week, w), p: "them", c: M.cheers[winId(week, w)] ? 1 : 0, mine: !!M.cheers[winId(week, w)] }))).sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : a.p === b.p ? 0 : a.p === "them" ? -1 : 1)); // the newest first, theirs before yours: those can be cheered
    const now = theirs(W.week), ml = M.past[last], tl = theirs(last), race = (m, t, k) => ({ k, rows: [m && m.k === k ? { p: "me", v: m.v, a: m.a } : 0, t && t.k === k ? { p: "them", v: t.v, a: t.a } : 0].filter(Boolean).sort((a, b) => b.v - a.v) });
    const pts = (x) => (x ? lbPoints(x.d) : 0), rows = [{ p: "me", d: ml && ml.d, s: pts(ml) }, { p: "them", d: tl && tl.d, s: pts(tl) }].filter((x) => x.d).sort((a, b) => b.s - a.s);
    const sc = (x, w) => ((x || {})[w] != null ? x[w] : null), was = {}; if (sc(M.sc, before) != null) was.me = M.sc[before]; if (sc(T.sc, before) != null) was.them = T.sc[before];
    const won = { me: 0, them: 0 }; Object.keys(M.sc).forEach((w) => { const a = M.sc[w], b = w === last && tl ? pts(tl) : sc(T.sc, w); if (b != null && a !== b) won[a > b ? "me" : "them"]++; });
    return {
      week: W.week, rows: [{ p: "me", d: my.days }, { p: "them", d: (now && now.d) || none }], wins: list(W.week, shared(my.wins), (now && now.w) || []), contest: race(my.contest, now && now.c, contestKey(W.no)), won,
      last: rows.length === 2 && rows[0].s > 0 ? { week: last, no: W.no - 1, rows: rows.map((x) => ({ ...x, place: x.s === rows[0].s ? 1 : 2 })), was, wins: list(last, ml.w, tl.w), contest: race(ml.c, tl.c, contestKey(W.no - 1)),
        cheer: { mine: !!M.cheers[last + "|week"], got: !!tc[last + "|week"] }, done: T.week !== last || T.at >= W.ends - 7 * 86400000 } : null,
    };
  }
  const nameOf = (p) => (p === "me" ? "You" : themName());
  function lbRows() {
    const W = lbWeek(), rows = duoData().rows.map((x) => ({ ...x, you: x.p === "me", s: lbPoints(x.d), y: lbPoints(x.d, W.today) })).sort((a, b) => b.s - a.s || (a.you ? -1 : 1));
    rows.forEach((x) => { const o = rows.find((y) => y !== x), now = Math.sign(x.s - o.s), was = Math.sign(x.y - o.y); x.move = W.today > 0 && now > 0 && was < 0 ? 1 : 0; }); // ahead now, behind yesterday
    return rows;
  }

  // ---------- sending and getting ----------
  async function boardAsk(path, method, body) {
    const stop = new AbortController(), t = setTimeout(() => stop.abort(), 12000);
    try {
      const res = await fetch(BOARD_URL + path, { method: method || "GET", cache: "no-store", signal: stop.signal, ...(body ? { body: JSON.stringify(body) } : {}) });
      return await res.json();
    } catch (e) { return { error: "offline" }; } finally { clearTimeout(t); }
  }
  let lbSent = "", lbT = null;
  const lbSoon = () => { if (!lbOn() || practice) return; clearTimeout(lbT); lbT = setTimeout(() => lbSend(), 4000); };
  // Leaves our box and brings theirs back. Quiet without a connection: the next open tries again.
  async function lbSend(force) {
    if (!lbOn()) return { ok: true };
    if (lb.busy) { lb.again = true; return { error: "busy" }; }
    closeWeeks();
    const D = duo, m = myWeek(), out = { v: 1, s: D.s, name: D.me, week: m.week, days: m.days, wins: shared(m.wins), contest: m.contest, past: D.mine.past, sc: D.mine.sc, cheers: D.mine.cheers }, sig = JSON.stringify(out);
    if (!force && sig === lbSent && Date.now() - lb.at < 55000) return { ok: true };
    const box = force || sig !== lbSent || Date.now() - (D.wrote || 0) > 6 * 3600000 ? seal(from64(D.key), { ...out, n: D.n + 1, at: lbNow() }) : null;
    lb.busy = true; const r = await boardAsk("/two", "POST", { ...duoDoor(D), s: D.s, ...(box ? { box } : {}) }); lb.busy = false;
    if (duo !== D) return r; // left meanwhile
    lb.fail = !r.ok;
    if (r.gone) { duoOver(themName() + " left the head to head"); return r; }
    if (r.ok) {
      lb.at = Date.now(); lb.skew = Math.abs(r.now - Date.now()) > 20000 ? r.now - Date.now() : 0; lbWk = null;
      if (box) { D.n++; D.wrote = Date.now(); lbSent = sig; }
      const T = r.box ? unseal(from64(D.key), r.box) : null;
      if (T && T.v === 1 && T.s === 1 - D.s && T.n >= ((D.them || {}).n || 0)) { D.them = T; D.name = String(T.name || "").slice(0, 20); delete D.wait; } // an older box handed over again is ignored
      duoKeep();
    }
    drawStrip(); lbDraw(true);
    if (r.ok) setTimeout(lbMaybe, 50);
    if (lb.again) { lb.again = false; lbSoon(); }
    return r;
  }
  setInterval(() => { if (lb.page === "board" && !document.hidden) lbSend(); }, 20000); // while you're looking at it
  function duoOver(say) {
    duo = null; duoKeep(); lbSent = ""; lb.stack = []; if (sheetMode === "board") closeSheet();
    drawStrip(); if (view === "settings") render(); if (say) toast(say);
  }
  // Leaving deletes both boxes and tells the other phone. Without a connection it's sent the next time the app opens.
  const LEFT_KEY = "hundred-days-hard.duoLeft";
  async function sendLeft() {
    let l = []; try { l = JSON.parse(localStorage.getItem(LEFT_KEY) || "[]"); } catch (e) { /* none */ }
    for (const d of l) { const r = await boardAsk("/two", "POST", { ...d, s: 0, leave: true }); if (r.error === "offline") return; try { const k = JSON.parse(localStorage.getItem(LEFT_KEY) || "[]").filter((x) => x.id !== d.id); if (k.length) localStorage.setItem(LEFT_KEY, JSON.stringify(k)); else localStorage.removeItem(LEFT_KEY); } catch (e) { /* ignore */ } }
  }
  function duoLeave() {
    if (!duo) return;
    if (!lb.leaving) { lb.leaving = true; render(true); return; }
    lb.leaving = false;
    try { localStorage.setItem(LEFT_KEY, JSON.stringify(JSON.parse(localStorage.getItem(LEFT_KEY) || "[]").concat(duoDoor(duo)))); } catch (e) { /* ignore */ }
    sendLeft(); duoOver("You left. Everything you shared is deleted");
  }
  // The public board (v1.9-beta.4 and 5) is gone. Someone who was on it: their entry there is deleted, once, by itself.
  async function publicOff() {
    const b = S().board; if (!b || !b.id) return;
    const r = await boardAsk("/me", "DELETE", { id: b.id, key: b.key }); if (!r.ok) return; // no connection: the next open
    S().duoName = S().duoName || b.name; delete S().board; delete S().boardNotes; save("settings");
    try { ["week", "board", "boardSent", "cheersSeen"].forEach((k) => localStorage.removeItem("hundred-days-hard." + k)); } catch (e) { /* ignore */ }
  }

  // ---------- pairing: two phones in the same room ----------
  // Both ask the server at the same moment from the same Wi-Fi, and it introduces them. Each first sends a promise (a hash)
  // of its key, and shows the key only once it has the other's promise, so nobody in between, the server included, can
  // pick a key that makes the numbers agree. The number is worked out from both keys: the same on both phones means it's
  // really those two phones, and the lock made from the keys is theirs alone.
  let pr = null;
  function pairStart(name) {
    const kp = nacl.box.keyPair(), r = nacl.randomBytes(32), show = bytesOf(kp.publicKey, r);
    S().duoName = name; save("settings");
    pr = { ph: "look", at: Date.now(), name, id: toHex(nacl.randomBytes(16)), sk: kp.secretKey, show, c: toHex(hashOf(show)).slice(0, 64) };
    lbDraw(); if (bridge && bridge.keepAwake) try { bridge.keepAwake(true); } catch (e) { /* ignore */ }
    pairAsk();
  }
  function pairEnd(say) {
    const p = pr; pr = null; if (!p) return;
    if (bridge && bridge.keepAwake) try { bridge.keepAwake(false); } catch (e) { /* ignore */ }
    if (p.ph !== "done") boardAsk("/pair", "POST", { id: p.id, c: p.c, no: true });
    if (duo && duo.wait && p.ph !== "done") { duo = null; duoKeep(); }
    lb.pairSay = say || ""; if (lb.page === "pair") lbDraw();
  }
  async function pairAsk() {
    const p = pr; if (!p) return;
    const r = await boardAsk("/pair", "POST", { id: p.id, c: p.c, ...(p.theirC ? { show: toHex(p.show) } : {}), ...(p.yes ? { ok: p.yes } : {}) });
    if (pr !== p) return;
    if (r.error === "gone") { pairEnd("That didn't match. Tap Pair on both phones again."); return; }
    if (r.error && r.error !== "offline") { pairEnd("That didn't work. Try again in a minute."); return; }
    p.off = r.error === "offline";
    const o = r.peer; let quick = false;
    if (o) {
      if (!p.theirC) { p.theirC = o.c; quick = true; }
      if (o.c !== p.theirC) { pairEnd("That didn't match. Tap Pair on both phones again."); return; }
      if (o.show && !p.key) {
        const them = fromHex(o.show); if (toHex(hashOf(them)).slice(0, 64) !== p.theirC) { pairEnd("That didn't match. Tap Pair on both phones again."); return; }
        const first = toHex(p.show) < o.show, two = first ? [p.show, them] : [them, p.show];
        p.s = first ? 0 : 1; p.key = hashOf(nacl.box.before(them.slice(0, 32), p.sk), ...two, "pair").slice(0, 32);
        p.num = String([...hashOf(...two, "number").slice(0, 6)].reduce((a, x) => (a * 256 + x) % 1000000, 0)).padStart(6, "0");
        p.ph = "number"; buzz("confirm");
      }
      if (o.ok && p.key && !p.their) { const x = unseal(p.key, o.ok); if (!x || x.s !== 1 - p.s) { pairEnd("That didn't match. Tap Pair on both phones again."); return; } p.their = String(x.name || "").slice(0, 20); }
    }
    if (p.yes && p.their) { pairDone(p); return; }
    if (lb.page === "pair") lbDraw(true);
    if (Date.now() - p.at > 4 * 60000) { pairEnd("Nobody there yet. Tap Pair on both phones."); return; }
    setTimeout(pairAsk, quick ? 60 : 1000);
  }
  // "It's the same": kept right away, so nothing is lost if this phone goes to sleep before the other one is tapped
  function pairYes() {
    const p = pr; if (!p || !p.key || p.yes) return;
    p.yes = seal(p.key, { s: p.s, name: p.name }, 128); p.ph = "wait"; buzz("confirm");
    duo = { key: to64(p.key), s: p.s, n: 0, me: p.name, name: p.their || "", weight: !(lb.draft && lb.draft.weight === false), since: todayISO(), wait: true, mine: { past: {}, sc: {}, cheers: {} }, them: null }; lbSent = "";
    delete S().boardNo; duoKeep(); save("settings"); lbDraw();
  }
  function pairDone(p) {
    boardAsk("/pair", "POST", { id: p.id, c: p.c, show: toHex(p.show), ok: p.yes }); // the other phone may still be asking
    p.ph = "done"; duo.name = p.their; delete duo.wait; duoKeep(); pairEnd(); buzz("confirm");
    lb.stack = []; lb.page = ""; lb.draft = null; drawStrip(); render(true); lbGo("board"); lbSend(true);
  }
  const PAIR_LOOK = '<div class="pr-two" aria-hidden="true"><i></i><i></i></div>';
  function lbPair() {
    const d = lb.draft || (lb.draft = { name: S().duoName || (S().board || {}).name || "", weight: true }), p = pr;
    if (p && p.ph === "look") {
      const long = Date.now() - p.at > 12000;
      return '<div class="lbp pr">' + lbHead("Pair") + '<div class="pr-mid">' + PAIR_LOOK + "<p><b>Now tap Pair on the other phone.</b></p>" + (p.off ? '<p class="lb-note">No connection.</p>' : long ? '<p class="lb-note">Both on the same Wi&#8209;Fi? Turn off mobile data, any VPN, and Private Relay on an iPhone.</p>' : "") + "</div>" +
        '<div class="lb-foot"><button class="btn secondary wide" data-action="pr-stop">Cancel</button></div></div>';
    }
    if (p && p.ph === "number") return '<div class="lbp pr">' + lbHead("Same number?") + '<div class="pr-mid"><p class="pr-num num" aria-label="' + p.num.split("").join(" ") + '">' + p.num.slice(0, 3) + "<span></span>" + p.num.slice(3) + '</p><p>Look at the other phone. It has to show this too.</p></div>' +
      '<div class="lb-foot"><button class="btn wide" data-action="pr-yes">It\'s the same</button><button class="btn secondary wide" data-action="pr-no">It\'s different</button></div></div>';
    if (p && p.ph === "wait") return '<div class="lbp pr">' + lbHead("Pair") + '<div class="pr-mid">' + PAIR_LOOK + '<p class="pr-num sm num">' + p.num.slice(0, 3) + "<span></span>" + p.num.slice(3) + "</p><p><b>Now tap It's the same on the other phone.</b></p></div>" + '<div class="lb-foot"><button class="btn secondary wide" data-action="pr-stop">Cancel</button></div></div>';
    const n = activeTasks().length;
    if (n < 3) return '<div class="lbp">' + lbHead("Pair") + '<p class="lb-note">You need at least 3 daily tasks, so both weeks are fair. You have ' + (n || "none") + '.</p><div class="lb-foot"><button class="btn wide" data-action="lb-tasks">Add tasks</button></div></div>';
    return '<div class="lbp">' + lbHead("Pair") + (lb.pairSay ? '<p class="lb-note pr-say" role="alert">' + lb.pairSay + "</p>" : "") +
      '<form id="pr-form"><label class="lb-f">Your name<input class="field" id="pr-name" type="text" maxlength="20" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" value="' + esc(d.name) + '"></label></form>' +
      '<ol class="pr-steps"><li>Sit together, both phones on the same Wi&#8209;Fi.</li><li>Tap Pair on both.</li><li>Check that both show the same number.</li></ol>' +
      '<ul class="lb-sw"><li><span><b>Share my weight change</b><small>' + weightEg() + '</small></span><button class="switch" role="switch" aria-checked="' + (d.weight !== false) + '" aria-label="Share my weight change" data-action="lb-weight"><i></i></button></li></ul>' +
      '<p class="lb-note dim">They see your points, workouts, new bests and days in a row. It\'s locked so only your two phones can read it.</p>' +
      '<div class="lb-foot"><button class="btn wide" type="submit" form="pr-form">Pair</button></div></div>';
  }
  const weightEg = () => { const w = weightWin(lbWeek().week, todayISO()); return (w ? winFig(w, true) + ", never" : "Never") + " your weight"; };

  // ---------- the score, on top of every tab ----------
  function drawStrip() {
    const el = document.getElementById("score"); if (!el) return;
    const on = boardCan() && S().setupDone && !roundSetup && (duo || !S().boardNo);
    el.hidden = !on; document.body.classList.toggle("has-score", !!on);
    if (!on) { el.innerHTML = ""; return; }
    const clk = '<span class="lb-clk num" data-s="1">' + lbClock(true) + "</span>";
    if (!duo) { el.innerHTML = '<button class="sc-in" data-action="lb-open"><b>Go head to head with someone</b></button><button class="sc-no" data-action="lb-no" aria-label="Put this away">' + LB_X + "</button>"; return; }
    if (!duo.them) { el.innerHTML = '<button class="sc-in" data-action="lb-open"><b>Head to head</b>' + clk + "</button>"; return; }
    if (weekNews()) { el.innerHTML = '<button class="sc-in" data-action="lb-week"><b>Week ' + (lbWeek().no - 1) + " is over</b>" + clk + "</button>"; return; }
    const claps = newCheers(), rows = lbRows(), me = rows.find((x) => x.you), was = +(el.dataset.s || -1);
    el.innerHTML = '<button class="sc-row" data-action="lb-open" aria-label="Head to head">' + rows.map((x) => '<span class="' + (x.you ? "you" : "") + '"><b>' + nameOf(x.p) + "</b>" + (x.you && claps ? tally(claps, true) : "") + '<em class="num' + (x.you && was >= 0 && was !== x.s ? " bump" : "") + '">' + x.s + "</em></span>").join("") + clk + "</button>";
    el.dataset.s = me.s;
  }
  const LB_X = '<svg viewBox="0 0 22 22" aria-hidden="true"><path d="M3 3l16 16M19 3L3 19"/></svg>';
  const lbClose = (l) => '<button class="lb-ib" data-action="lb-back" aria-label="Close">' + LB_X + "</button>";
  const lbHead = (title, extra) => '<header class="lb-h"><h2>' + title + "</h2>" + (extra || "") + lbClose() + "</header>";
  function lbGo(page, arg, keep) {
    if (keep !== false && lb.page) lb.stack.push([lb.page, lb.arg, sheet.scrollTop]); else if (!lb.page) lb.stack = [];
    lb.page = page; lb.arg = arg; lb.fresh = true; lbDraw(); sheet.scrollTop = 0;
  }
  function lbBack() {
    if (lb.page === "pair" && pr) { pairEnd(); return; }
    const p = lb.stack.pop();
    if (!p) { closeSheet(); return; }
    [lb.page, lb.arg] = p; lbDraw(); sheet.scrollTop = p[2] || 0;
  }
  const LB_PAGES = { board: lbBoard, points: lbHow, pair: lbPair, replay: lbReplay, winner: lbWinner, back: lbBackAgain };
  // quiet = new numbers arrived: redraw in place, and leave a form being filled in alone
  function lbDraw(quiet) {
    if (!lb.page || (quiet && (["replay", "winner", "back"].includes(lb.page) || (lb.page === "pair" && !pr)))) return;
    if (quiet && lb.page === "pair") { const k = [pr.ph, pr.off, Date.now() - pr.at > 12000].join(); if (k === lb.pairShown) return; } // it asks every second: only a new step is drawn
    if (pr) lb.pairShown = [pr.ph, pr.off, Date.now() - pr.at > 12000].join();
    const seen = {}, top = sheet.scrollTop;
    if (quiet) sheet.querySelectorAll(".lb-r[data-p]").forEach((e) => (seen[e.dataset.p] = e.getBoundingClientRect().top));
    sheetMode = "board"; sheet.classList.remove("paper"); sheet.classList.add("lbx"); sheet.classList.toggle("lb-in", !!lb.fresh && !reduceMotion); sheet.classList.toggle("lb-red", lb.page === "winner");
    openSheet(LB_PAGES[lb.page](lb.arg));
    lb.fresh = false; sheet.scrollTop = top;
    if (quiet && !reduceMotion) sheet.querySelectorAll(".lb-r[data-p]").forEach((e) => { const dy = seen[e.dataset.p] == null ? 0 : seen[e.dataset.p] - e.getBoundingClientRect().top; if (Math.abs(dy) > 1) e.animate([{ transform: "translateY(" + dy + "px)" }, { transform: "none" }], { duration: 420, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" }); });
    lbTick();
    const who = lb.page === "winner" && sheet.querySelector(".lb-who"); // the name as big as the screen lets it be
    if (who) { const wide = Math.max(...[...who.children].map((e) => e.getBoundingClientRect().width)), room = who.clientWidth; if (wide > room) who.style.fontSize = Math.floor((parseFloat(who.style.fontSize) * room) / wide) + "px"; }
    if (lb.page === "replay" && !quiet) replayRun();
  }
  function lbOpen() {
    fabMenu(false);
    if (lbOn()) { if (weekNews()) { lbGo("replay"); return; } lbGo("board"); lbSend(); } else lbGo("points", { first: true });
  }

  // One bar out of 100: red days (faded when part done), workouts in ink, new bests in yellow. Each as wide as its points.
  function lbBar(d, big) {
    const seg = (w, c) => (w > 0 ? '<i class="' + c + '" style="width:' + w + '%"></i>' : ""), sum = (k) => d.reduce((a, x) => a + x[k], 0);
    const words = d.filter(([n, t]) => t >= 3 && n === t).length + " days crossed off, " + sum(2) + " workouts, " + sum(3) + " new bests";
    return '<span class="lb-bar' + (big ? " big" : "") + '" role="img" aria-label="' + words + '"><span>' + d.map(([n, t]) => { const p = t >= 3 ? Math.floor((10 * n) / t) : 0; return seg(p, p === 10 ? "d" : "p"); }).join("") +
      seg(5, "w").repeat(Math.min(4, sum(2))) + seg(5, "b").repeat(Math.min(2, sum(3))) + "</span></span>";
  }
  const LB_UP = '<svg class="lb-mv up" viewBox="0 0 11 10" role="img" aria-label="Ahead since yesterday"><path d="M5.5 0L11 10H0z"/></svg>';
  const lbRow = (x, i) => '<li class="lb-r' + (x.you ? " you" : "") + '" data-p="' + x.p + '" style="--i:' + i + '"><div><span class="lb-l"><b>' + nameOf(x.p) + "</b>" + (x.move ? LB_UP : "") + '<em class="num">' + x.s + "</em></span>" + lbBar(x.d) + "</div></li>";
  const dayPts = ([n, t]) => (t >= 3 ? Math.floor((10 * n) / t) : 0);
  function lbBoard() {
    const D = duoData(), rows = lbRows(), W = lbWeek(), night = lbLeft() < 6 * 3600000, wins = D.wins, few = activeTasks().length < 3, K = D.contest, won = D.won; // Sunday night: the clock on a line of its own, as wide as the screen
    try { localStorage.setItem("hundred-days-hard.cheersSeen", String(lbNow())); } catch (e) { /* ignore */ }
    const week = '<div class="lb-grid"><span></span>' + "MTWTFSS".split("").map((x, i) => "<small" + (i === W.today ? ' class="on"' : "") + ">" + x + "</small>").join("") + rows.map((x) => "<b>" + nameOf(x.p) + "</b>" + x.d.map((q, i) => { const v = dayPts(q); return '<i class="num ' + (v === 10 ? "d" : v ? "p" : "") + (i > W.today ? " f" : "") + '">' + (v || "") + "</i>"; }).join("")).join("") + "</div>";
    return '<div class="lbp"><header class="lb-h"><h2>You and ' + themName() + '</h2>' + lbClose() + "</header>" +
      (night ? '<div class="lb-night"><span class="lb-clk num"></span></div>' : '<div class="lb-top"><span>Week ' + W.no + '</span><span class="lb-clk num"></span></div>') +
      (duo.them ? "" : '<p class="lb-note first">' + (duo.wait ? "Waiting for the other phone. Open the app on it." : themName() + "'s week shows up once their app is open.") + "</p>") +
      '<ol class="lb-list">' + rows.map(lbRow).join("") + "</ol>" +
      '<button class="lb-key" data-action="lb-how"><span><i class="d"></i>Day done <b>10</b></span><span><i class="w"></i>Workout <b>5</b></span><span><i class="b"></i>New best <b>5</b></span></button>' + week +
      '<h3 class="lb-ct">' + CONTESTS[K.k][0] + "</h3>" + (K.rows.length ? '<ol class="lb-facts">' + K.rows.map((x) => '<li class="' + (x.p === "me" ? "you" : "") + '"><span>' + nameOf(x.p) + (x.a ? LB_AUTO : "") + '</span><em class="num">' + contestTxt(K.k, x.v) + "</em></li>").join("") + "</ol>" : '<p class="lb-note dim">Any set you log this week counts.</p>') +
      (wins.length ? '<h3 class="lb-ct">Wins</h3><ul class="lb-wins">' + wins.map(lbWin).join("") + "</ul>" : "") +
      (won.me + won.them ? '<h3 class="lb-ct">Weeks won</h3><ol class="lb-facts"><li class="you"><span>You</span><em class="num"><b>' + won.me + "</b></em></li><li><span>" + themName() + '</span><em class="num"><b>' + won.them + "</b></em></li></ol>" : "") +
      (few ? '<p class="lb-note">Only days with at least 3 daily tasks count. <button class="linkbtn" data-action="lb-tasks">Add a task</button></p>' : "") +
      (lb.fail ? '<p class="lb-note">No connection. ' + (lb.at || (duo.them || {}).at ? "From " + fmtWhen(lb.at || duo.them.at) + "." : "") + "</p>" : "") +
      '<div class="lb-links"><button data-action="lb-see">Settings</button></div></div>';
  }
  // Cheers as tally marks, five to a bundle; past ten, a number
  function tally(n, mine) {
    if (n > 10) return '<b class="num">' + n + "</b>";
    let x = 2, d = "";
    for (let i = 1; i <= n; i++) { if (i % 5 === 0) { d += '<path d="M' + (x - 21) + " 15L" + (x - 1) + ' 5"/>'; x += 4; } else { d += '<path d="M' + x + ' 2v16"/>'; x += 5; } }
    return '<svg class="lb-ty' + (mine ? " mine" : "") + '" style="width:' + (x + 1) + 'px" viewBox="0 0 ' + (x + 1) + ' 20" role="img" aria-label="' + n + (n === 1 ? " cheer" : " cheers") + '">' + d + "</svg>";
  }
  // Cheers from the other one, for your wins and your week, that you haven't seen yet
  const newCheers = () => { let at = 0; try { at = +localStorage.getItem("hundred-days-hard.cheersSeen") || 0; } catch (e) { /* ignore */ } return Math.min(5, Object.values((duo && duo.them && duo.them.cheers) || {}).filter((x) => x > at).length); };
  const winWhat = (w) => (w.k === "best" ? esc(w.n) : w.k === "row" ? fmt(+w.n) + " m" : w.k === "run" ? "In a row" : "Weight");
  const CHEERED = '<svg class="lb-hand" viewBox="0 0 22 22" aria-hidden="true"><path d="M11 2v5M4 5l3.4 3.4M18 5l-3.4 3.4M5 20l6-9 6 9"/></svg>';
  function cheerBtn(id, mine, label) { return '<button class="lb-ch' + (mine ? " on" : "") + (lb.clap === id ? " pop" : "") + '" data-action="lb-cheer" data-w="' + esc(id) + '" aria-pressed="' + !!mine + '" aria-label="' + label + '">' + (mine ? CHEERED : "Cheer") + "</button>"; }
  function lbWin(w) {
    return '<li><span class="lb-wn"><b>' + nameOf(w.p) + "</b><small>" + winWhat(w) + '</small></span><span class="lb-fig' + (w.k === "best" || w.k === "row" ? " hl" : "") + ' num">' + winFig(w) + "</span>" + (w.p === "me" ? '<span class="lb-ch own">' + (w.c ? '<span role="img" aria-label="' + themName() + ' cheered">' + CHEERED + "</span>" : "") + "</span>" : cheerBtn(w.id, w.mine, "Cheer")) + "</li>";
  }
  function lbCheer(el) {
    const id = el.dataset.w, on = el.getAttribute("aria-pressed") !== "true"; if (!duo) return;
    if (on) duo.mine.cheers[id] = lbNow(); else delete duo.mine.cheers[id];
    duoKeep(); buzz(on ? "confirm" : "tick"); lb.clap = on ? id : ""; lbDraw(); lb.clap = ""; lbSend(true);
  }
  const LB_AUTO = '<svg class="lb-auto" viewBox="0 0 16 16" role="img" aria-label="Counted by the app"><path d="M2 14V9M6 14V6M10 14V3"/><path class="t" d="M14 14V1"/></svg>'; // the counter's own bands, on their side

  // ---------- Monday: last week again, day by day, then who won. Once, on the first open. ----------
  // It waits for the other phone's last numbers, but not past Monday noon.
  function weekNews() {
    if (!lbOn() || !duo.them) return false;
    try { if (localStorage.getItem("hundred-days-hard.weekSeen") === addDays(lbWeek().week, -7)) return false; } catch (e) { return false; }
    const L = duoData().last, W = lbWeek(); return !!L && (L.done || W.today > 0 || nyAt(lbNow()).h >= 12);
  }
  const weekSeen = () => { try { localStorage.setItem("hundred-days-hard.weekSeen", addDays(lbWeek().week, -7)); } catch (e) { /* ignore */ } drawStrip(); };
  // Only with nothing else going on. If something is, the strip says the week is over until it's been seen.
  function lbMaybe() { if (weekNews() && sheet.hidden && view === "today" && !np && !document.hidden && !redHold) lbGo("replay"); }
  let replayT = [];
  function lbReplay() {
    const L = duoData().last; if (!L) return "";
    return '<div class="lbp">' + lbHead("Week " + L.no) + '<div class="lb-wd">' + "MTWTFSS".split("").map((x) => "<span>" + x + "</span>").join("") + '</div><ol class="lb-race" style="--n:2">' +
      L.rows.map((x) => '<li class="lb-r' + (x.p === "me" ? " you" : "") + '" data-r="' + x.p + '"><span class="lb-l"><b>' + nameOf(x.p) + '</b><em class="num">0</em></span>' + '<span class="lb-hold"></span></li>').join("") + "</ol>" +
      '<div class="lb-foot two"><button class="btn secondary" data-action="lb-again">Replay</button><button class="btn" data-action="lb-winner">Next</button></div></div>';
  }
  function replayRun() {
    replayT.forEach(clearTimeout); replayT = []; weekSeen();
    const l = duoData().last.rows, was = {}, at = (day, quick) => {
      if (lb.page !== "replay") return;
      sheet.querySelectorAll(".lb-wd span").forEach((e, i) => { e.classList.toggle("on", i === day); e.classList.toggle("gone", i < day); });
      const sc = l.map((x) => ({ x, s: lbPoints(x.d, day + 1) })), order = sc.slice().sort((a, b) => b.s - a.s || l.indexOf(a.x) - l.indexOf(b.x));
      sc.forEach(({ x, s }) => {
        const e = sheet.querySelector('[data-r="' + x.p + '"]'), b = e.querySelector(".lb-hold"), n = e.querySelector("em"), from = was[x.p] || 0;
        e.style.transform = "translateY(calc(var(--rh) * " + order.findIndex((o) => o.x === x) + "))";
        b.innerHTML = lbBar(x.d.map((q, i) => (i <= day ? q : [0, 0, 0, 0]))); was[x.p] = s;
        if (quick || s === from) { n.textContent = s; return; }
        b.querySelector("span > span").animate([{ clipPath: "inset(0 " + (100 - from) + "% 0 0)" }, { clipPath: "inset(0 " + (100 - s) + "% 0 0)" }], { duration: 560, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" });
        const t0 = performance.now(), step = (t) => { const k = Math.min(1, (t - t0) / 560); n.textContent = Math.round(from + (s - from) * (1 - (1 - k) ** 3)); if (k < 1 && n.isConnected) requestAnimationFrame(step); }; requestAnimationFrame(step);
      });
      if (!quick) buzz("tick");
    };
    if (reduceMotion) { at(6, true); return; }
    l.forEach((x) => (was[x.p] = 0));
    [0, 1, 2, 3, 4, 5, 6].forEach((d) => replayT.push(setTimeout(() => at(d), 350 + d * 850)));
  }
  // One true thing about a week, the most worth saying first
  const NUMW = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven"];
  function weekLine(x, L) {
    const jump = L.was[x.p] != null ? x.s - L.was[x.p] : 0, sum = (k) => x.d.reduce((a, q) => a + q[k], 0), full = x.d.filter(([n, t]) => t >= 3 && n === t).length, w = L.wins.filter((v) => v.p === x.p), of = (n, one, many) => NUMW[Math.min(7, n)] + " " + (n === 1 ? one : many);
    if (full === 7) return "Every day crossed off";
    if (jump >= 5) return "Up " + jump + " on the week before";
    if (sum(3) >= 2) return of(sum(3), "new best", "new bests");
    const b = w.find((v) => v.k === "best") || w.find((v) => v.k === "row"); if (b) return b.k === "row" ? "Fastest " + fmt(+b.n) + " m yet" : esc(b.n) + ", new best";
    if (full) return of(full, "day", "days") + " crossed off";
    if (sum(2)) return of(sum(2), "workout", "workouts");
    const some = x.d.filter(([n]) => n > 0).length; return some ? "Kept at it " + (some === 1 ? "one day" : some + " days") : "A quiet week";
  }
  function lbWinner() {
    const L = duoData().last; if (!L) return "";
    const top = L.rows.filter((x) => x.place === 1), draw = top.length > 1, big = draw ? ["Even"] : [top[0].p === "me" ? "You" : duo.name || "Them"], size = Math.min(150, Math.floor((innerWidth - 32) / ([...big[0]].length * 0.56))), C = L.contest.rows;
    return '<div class="lbp lb-win"><header class="lb-h"><h2>Week ' + L.no + (draw ? "" : ", won by") + '</h2></header><div class="lb-who" style="font-size:' + size + 'px">' + big.map((y) => "<b>" + esc(y) + "</b>").join("") + "</div>" +
      '<ol class="lb-lines">' + L.rows.map((x, i) => '<li style="--i:' + i + '"><span><b>' + nameOf(x.p) + "</b><small>" + weekLine(x, L) + '</small></span><em class="num">' + x.s + "</em></li>").join("") +
      (C.length ? '<li style="--i:2"><span><b>' + (C.length > 1 && C[0].v === C[1].v ? "You both" : nameOf(C[0].p)) + "</b><small>" + CONTESTS[L.contest.k][0] + '</small></span><em class="num">' + contestTxt(L.contest.k, C[0].v) + "</em></li>" : "") + "</ol>" +
      '<div class="lb-foot two">' + (draw || top[0].p === "me" ? "" : cheerBtn(L.week + "|week", L.cheer.mine, "Cheer their week")) + '<button class="btn" data-action="lb-start">Start week ' + (L.no + 1) + "</button></div></div>";
  }

  // ---------- back after two days or more away: the hundred, and nothing about what was missed ----------
  function backAgain() {
    const t = todayISO(); let was = ""; try { was = localStorage.getItem("hundred-days-hard.lastOpen") || ""; localStorage.setItem("hundred-days-hard.lastOpen", t); } catch (e) { return; }
    if (S().setupDone && !roundSetup && was && diffDays(was, t) >= 3 && dayNum(t) <= TOTAL() && sheet.hidden && view === "today") lbGo("back");
  }
  function lbBackAgain() {
    const N = TOTAL(), t = todayISO(), cells = [];
    for (let i = 0; i < Math.min(N, 200); i++) { const d = addDays(S().startDate, i), f = d > t ? 0 : fracOn(d); cells.push('<i class="' + (f === 1 ? "d" : f > 0 ? "p" : "") + (d === t ? " t" : "") + '"></i>'); }
    return '<div class="lbp"><header class="lb-h"><h2>Welcome back</h2></header><div class="lb-hund' + (N > 100 ? " many" : "") + '" role="img" aria-label="' + crossedOff() + ' days crossed off">' + cells.join("") + '</div><div class="lb-foot"><button class="btn wide" data-action="lb-today">Open today</button></div></div>';
  }
  const crossedOff = () => { let n = 0; const t = todayISO(); for (let d = S().startDate, i = 0; d <= t && i < TOTAL(); d = addDays(d, 1), i++) if (fullOn(d)) n++; return n; };
  function lbHow(o) {
    const full = [[1, 1], [1, 1], [1, 1], [1, 1], [1, 0], [1, 0], [1, 0]].map(([, w], i) => [3, 3, w, i < 2 ? 1 : 0]), row = (c, t, s, n) => '<li><i class="' + c + '"></i><span><b>' + t + "</b><small>" + s + '</small></span><em class="num">' + n + "</em></li>";
    const first = o && o.first;
    return '<div class="lbp">' + lbHead(first ? "Head to head" : "Points") + (first ? '<p class="lb-note first">You and one other person. The most points by Sunday night wins the week.</p>' : "") + lbBar(full, true) + '<div class="lb-ends num"><span>0</span><span>100</span></div>' +
      '<ul class="lb-how">' + row("d", "All your tasks done", "A day. Half of them is 5.", 10) + row("w", "Workout", "Up to 4 a week", 5) + row("b", "New best", "Up to 2 a week", 5) + "</ul>" +
      '<p class="lb-note">Back to 0 every Monday.</p><div class="lb-foot"><button class="btn wide" data-action="' + (first ? "lb-pair" : "lb-back") + '">' + (first ? "Pair up" : "Back") + "</button></div></div>";
  }
  // A win's figure in the reader's own unit: 205 × 6, 26 reps, 1:10, −12 lb, 10 days, 7:48
  function winFig(w, plain) {
    const u = S().unit, big = (n, t) => (plain ? n + (t ? (t[0] === "×" ? " " : " ") + t : "") : "<b>" + n + "</b>" + (t ? "<small>" + t + "</small>" : ""));
    if (w.k === "run") return big(w.v, w.v === 1 ? "day" : "days");
    if (w.k === "row") return big(fmtRow(w.v, 1).replace(/\.0$/, ""));
    const from = /kg$/.test(w.u) ? "kg" : /lb$/.test(w.u) ? "lb" : u, v = toUnit(w.v, from, u);
    if (w.k === "weight") return big((plain ? "" : "<u>") + (w.v < 0 ? "−" : "+") + (plain ? "" : "</u>") + Math.round(Math.abs(v)), u);
