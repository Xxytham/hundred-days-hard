(function (r) { // how much bigger the phone makes text
  function set() { var e = document.createElement("i"); e.textContent = "x"; e.style.cssText = "position:absolute;visibility:hidden;font-size:100px;line-height:1;display:block"; (document.body || r).appendChild(e); var z = Math.round(e.offsetHeight) / 100; e.remove(); r.style.setProperty("--tz", z || 1); var b = z > 1.05 ? z * 360 / Math.min(innerWidth, 560) : 1; r.classList.toggle("big", b > 1.2); r.classList.toggle("huge", b >= 1.55); }
  set(); addEventListener("resize", set); document.addEventListener("visibilitychange", set); // the setting can change while the app is in the background
})(document.documentElement);
