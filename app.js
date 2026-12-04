/* Panzer & MBT Rules Assistant. Plain JS, no build step.
   Data: data/rules.js (PM_RULES.PZ = Panzer Consolidated Rules May 2025 + Solitaire 10.x, PM_RULES.MBT = MBT Basic 2017 + Advanced 2nd Ed 2024),
   data/charts.js (PM_CHARTS: chart snips + card keys), data/books.js (page-scan books), data/sop.js (PM_SOP). app.js is assembled from tools/src/p*.js. */
(function(){
"use strict";
var VERSION = "1.6.1";
var D = document, ALL = window.PM_RULES || {PZ: [], MBT: []}, CH = window.PM_CHARTS || [], SOP = window.PM_SOP || {}, BK = window.PM_BOOKS || {};
function $(id){ return D.getElementById(id); }
function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]; }); }
var store = {
  get: function(k, d){ try{ var v = localStorage.getItem("pmra:" + k); return v == null ? d : JSON.parse(v); }catch(e){ return d; } },
  set: function(k, v){ try{ localStorage.setItem("pmra:" + k, JSON.stringify(v)); }catch(e){} }
};
function d100(){ return (d10() - 1) * 10 + d10() - 1 || 100; }
function d10(){ var a = new Uint32Array(1); try{ crypto.getRandomValues(a); }catch(e){ a[0] = Math.floor(Math.random() * 4294967296); } return a[0] % 10 + 1; }
function num(v, d){ var n = parseFloat(v); return isFinite(n) ? n : (d || 0); }
function sgn(n){ return n > 0 ? "+" + n : String(n); }
function fr(n){ n = +(+n).toFixed(3); var w = Math.floor(n), f = +(n - w).toFixed(3); var s = {0.25: "¼", 0.5: "½", 0.75: "¾"}[f]; return s ? (w ? w : "") + s : String(n); }
$("ver").textContent = "v" + VERSION;
var CHB = {}; CH.forEach(function(c){ CHB[c.id] = c; });

/* ---------- which system, which rule levels ---------- */
var SYSS = [["PZ", "Panzer", "Panzer Consolidated Rules (May 2025) + Solitaire Rules"], ["MBT", "MBT", "MBT Basic Game Rules (Living, Aug 2017) + Advanced Game Rules (2nd Ed., Living 2024)"]];
var GB = {}; SYSS.forEach(function(g){ GB[g[0]] = g; });
var GAME = store.get("sys", "PZ"); if(!GB[GAME]) GAME = "PZ";
var LV = store.get("lv", {B: true, A: true, O: false, S: false});
var LVN = {B: "Basic", A: "Advanced", O: "Optional", S: "Solitaire"};
var OFFOPT = store.get("offopt", {PZ: {}, MBT: {}});
var R = [], BYN = {};
function setRules(){ R = ALL[GAME] || []; BYN = {}; R.forEach(function(s, i){ s.i = i; BYN[s.n] = s; }); RIDX = null; }
var RIDX = null;
function top1(n){ return n.split(".")[0]; }
function catOf(n){ var s = BYN[n]; if(s) return s.c; var t = +top1(n); return t <= 4 ? "B" : t <= 6 ? "A" : t === 7 ? "O" : t === 10 ? "S" : "B"; }
function optRoot(n){ var p = n.split("."); return p[0] === "7" && p.length > 1 ? "7." + p[1] : null; }
function solOK(){ return GAME === "PZ"; }
function inPlay(n){ var c = catOf(n); if(c === "S" && !solOK()) return false; if(!LV[c]) return false; var r = optRoot(n); if(r && OFFOPT[GAME][r]) return false; return true; }
function whyNot(n){ var c = catOf(n); if(c === "S" && !solOK()) return "there are no MBT solitaire rules"; if(!LV[c]) return LVN[c] + " rules are switched off"; var r = optRoot(n); if(r && OFFOPT[GAME][r]) return "optional rule " + r + " is switched off"; return ""; }
function tagHtml(n){ var c = catOf(n); return "<span class='tag " + {B: "bas", A: "adv", O: "opt", S: "sol"}[c] + "'>" + LVN[c] + "</span>"; }
function lvText(){ return ["B", "A", "O", "S"].filter(function(k){ return LV[k] && (k !== "S" || solOK()); }).map(function(k){ return LVN[k]; }).join(" + ") || "nothing"; }
function gameText(){ return GB[GAME][1]; }
var MODEW = [];
function drawModebar(){ ["B", "A", "O", "S"].forEach(function(k){ var c = $("lv" + k); c.checked = !!LV[k]; c.disabled = k === "S" && !solOK(); c.parentNode.classList.toggle("dis", c.disabled); c.parentNode.title = c.disabled ? "No MBT solitaire rules in the source folder; the Panzer solitaire rules cite Panzer case numbers." : ""; }); }
var SCENS = window.PM_SCEN || {};
function drawOpt(){
  var L = R.filter(function(s){ return /^7\.\d+$/.test(s.n); }), off = OFFOPT[GAME], on = L.filter(function(s){ return !off[s.n]; }).length;
  $("mOpt").textContent = LV.O ? "Optional rules: " + on + " of " + L.length + " on" : "Optional rules: off";
  $("optG").innerHTML = "<div class='oh'>" + (LV.O ? "With Optional ticked, every 7.x rule is in play unless you untick it here. Unticked ones are greyed out and Ask ignores them." : "Optional is switched off (tick Optional in the Rules row first).") + "</div><div class='orow'><button class='btn sm' id='optAll'>All on</button><button class='btn sm' id='optNone'>All off</button></div>" +
    L.map(function(s){ return "<label" + (LV.O ? "" : " class='dis'") + "><input type='checkbox' data-opt='" + s.n + "'" + (off[s.n] ? "" : " checked") + (LV.O ? "" : " disabled") + "> <span>" + s.n + " " + esc(s.t) + "</span></label>"; }).join("");
}
$("optG").addEventListener("change", function(e){ var k = e.target.dataset.opt; if(k){ if(e.target.checked) delete OFFOPT[GAME][k]; else OFFOPT[GAME][k] = 1; modeChanged(); } });
$("optG").addEventListener("click", function(e){ if(e.target.id === "optAll"){ OFFOPT[GAME] = {}; modeChanged(); } else if(e.target.id === "optNone"){ R.forEach(function(s){ if(/^7\.\d+$/.test(s.n)) OFFOPT[GAME][s.n] = 1; }); modeChanged(); } });
D.addEventListener("click", function(e){ if(!e.target.closest("#optDD")) $("optDD").open = false; });
$("optDD").addEventListener("toggle", function(){ if(this.open){ var p = $("optG"); p.classList.remove("r"); if(this.getBoundingClientRect().left + Math.min(340, innerWidth * .86) > innerWidth - 8) p.classList.add("r"); } });
function drawScSel(){ var l = SCENS[GAME] || [], cur = store.get("scen_" + GAME, "");
  $("scSel").innerHTML = l.length ? "<option value=''>None picked</option>" + l.map(function(x){ return "<option value='" + esc(x.id) + "'>" + esc(x.t) + "</option>"; }).join("") : "<option value=''>No scenarios loaded</option>";
  $("scSel").disabled = !l.length; $("scSel").value = l.some(function(x){ return x.id === cur; }) ? cur : ""; scInfo(); }
function scInfo(){ var x = (SCENS[GAME] || []).filter(function(y){ return y.id === $("scSel").value; })[0]; $("scInfo").textContent = x ? x.b + " · " + x.w + (x.k ? " · " + x.k : "") : ""; $("scCard").hidden = !x; }
$("scCard").onclick = function(){ var x = (SCENS[GAME] || []).filter(function(y){ return y.id === $("scSel").value; })[0]; if(x) vOpen("scen/" + GAME.toLowerCase() + "-" + x.id.slice(1) + ".webp", x.t + " — briefing card", x.b); };
$("scSel").onchange = function(){ store.set("scen_" + GAME, this.value); scInfo(); var x = (SCENS[GAME] || []).filter(function(y){ return y.id === this.value; }, this)[0]; if(x && x.lv){ LV = {B: !!x.lv.B, A: !!x.lv.A, O: !!x.lv.O, S: !!x.lv.S}; modeChanged(); } };
function modeChanged(){ store.set("sys", GAME); store.set("lv", LV); store.set("offopt", OFFOPT); setRules(); drawModebar(); drawOpt(); drawScSel(); MODEW.forEach(function(f){ try{ f(); }catch(e){} }); }
setRules();
$("mGame").innerHTML = SYSS.map(function(g){ return "<option value='" + g[0] + "'" + (g[0] === GAME ? " selected" : "") + ">" + esc(g[1]) + "</option>"; }).join("");
$("mGame").onchange = function(){ GAME = this.value; $("drawer").hidden = true; modeChanged(); };
["B", "A", "O", "S"].forEach(function(k){ $("lv" + k).onchange = function(){ LV[k] = this.checked; modeChanged(); }; });
drawModebar(); drawOpt(); drawScSel();

/* ---------- rule refs ---------- */
function refA(n, label){ var ok = !!BYN[n]; return "<a class='ref" + (ok ? "" : " dead") + "' data-r='" + esc(n) + "'>" + esc(label || n) + "</a>"; }
function chartA(id, label){ var c = CHB[id]; if(!c) return ""; return "<a class='cref' data-c='" + esc(id) + "'>&#9638; " + esc(label || c.t) + "</a>"; }
function refs(list){ return (list || []).map(function(n){ return refA(n); }).join(" "); }
function linkText(t){
  var h = esc(t);
  /* "rule 6.3.4.1", "see 11.3", "(9.5.2.1, 9.6.1)", "[15.8]", "rules 9.7 and 9.8" */
  h = h.replace(/(\b(?:[Rr]ules?|[Ss]ee|[Cc]ases?|per|under|in|of)\s+|[(\[]\s?|,\s|\band\s|\bor\s)(\d{1,3}(?:\.\d{1,2}){1,5}|\d{1,3}(?=\s?[)\]]))(?![\d:]|\.\d)/g, function(m, pre, n){ var k = n.replace(/\.0$/, ""); return BYN[k] && (n.indexOf(".") > 0 || /rule|case|\(|\[/i.test(pre)) ? pre + refA(k, n) : m; });
  return h;
}
var BOOKN = {pz: "Panzer Consolidated Rules", pzs: "Panzer Solitaire Rules", mbb: "MBT Basic Game Rules", mba: "MBT Advanced Game Rules", pct: "Panzer Consolidated Charts"};
function pageKey(s){ return s.b + "-" + s.p; }
function pageLab(s){ return BOOKN[s.b] + ", PDF p." + s.p; }
D.addEventListener("click", function(e){
  var a = e.target.closest("a.ref"); if(a && a.dataset.r){ e.preventDefault(); openRule(a.dataset.r); return; }
  var c = e.target.closest("a.cref,[data-c]"); if(c && c.dataset.c){ e.preventDefault(); openChart(c.dataset.c); return; }
  var pg = e.target.closest("[data-page]"); if(pg){ e.preventDefault(); openPage(pg.dataset.page); return; }
});

/* ---------- tabs ---------- */
var TABS = {}, built = {};
function show(tab){
  if(!$("p-" + tab)) tab = "rules";
  Array.prototype.forEach.call(D.querySelectorAll("#tabs button"), function(b){ b.setAttribute("aria-selected", b.dataset.tab === tab ? "true" : "false"); });
  Array.prototype.forEach.call(D.querySelectorAll(".panel"), function(p){ p.hidden = p.id !== "p-" + tab; });
  if(!built[tab] && TABS[tab]){ built[tab] = 1; TABS[tab]($("p-" + tab)); }
  store.set("tab", tab); window.scrollTo(0, 0);
}
$("tabs").addEventListener("click", function(e){ var b = e.target.closest("button"); if(b) show(b.dataset.tab); });

/* ---------- header die + dice log ---------- */
var LOG = [];
function logRoll(what, val){ LOG.unshift({t: new Date().toLocaleTimeString([], {hour: "2-digit", minute: "2-digit", second: "2-digit"}), w: what, v: val}); LOG = LOG.slice(0, 80); var l = $("diceLog"); if(l) l.innerHTML = logHtml(); }
function logHtml(){ return LOG.length ? LOG.map(function(x){ return "<div><span class='muted'>" + x.t + "</span> &nbsp;" + esc(x.w) + ": <b>" + esc(x.v) + "</b></div>"; }).join("") : "<span class='muted'>No rolls yet.</span>"; }
function spin(el, v){ el.textContent = v; el.classList.remove("roll"); void el.offsetWidth; el.classList.add("roll"); }
$("hdrDie").addEventListener("click", function(){ var v = d10(); spin($("hdrDieVal"), v); logRoll("1d10", v); });

/* ---------- drawer: rule text ---------- */
var HIST = [];
function kids(n){ var out = [], s = BYN[n]; if(!s) return out; for(var i = s.i + 1; i < R.length; i++){ var k = R[i]; if(k.n.indexOf(n + ".") !== 0) break; out.push(k); } return out; }
function paraHtml(p, i, s){ var c = []; if(/^(Example|EXAMPLE|Design Note|Designer'?s [Nn]ote|Player Note|Note:|NOTE|Play [Nn]ote|Picture #)/.test(p)) c.push("ex"); if(s && s.chg && s.chg.indexOf(i) >= 0) c.push("chg"); return "<p" + (c.length ? " class='" + c.join(" ") + "'" : "") + ">" + linkText(p) + "</p>"; }
function sectionHtml(s, deep){
  var h = "<div class='rt'>" + s.x.map(function(p, i){ return paraHtml(p, i, s); }).join("");
  var ks = kids(s.n);
  if(ks.length){
    if(deep) ks.forEach(function(k){ h += "<div class='sub'><h4>" + refA(k.n) + " " + esc(k.t) + (inPlay(k.n) ? "" : " <span class='tag'>not in play</span>") + "</h4>" + k.x.map(function(p, i){ return paraHtml(p, i, k); }).join("") + "</div>"; });
    else h += "<h4>Sections</h4><ul>" + ks.filter(function(k){ return k.n.split(".").length === s.n.split(".").length + 1; }).map(function(k){ return "<li>" + refA(k.n) + " " + esc(k.t) + "</li>"; }).join("") + "</ul>";
  }
  return h + "</div>";
}
function chartsFor(n){ return CH.filter(function(c){ return c.s === GAME && !c.key && c.r.some(function(r){ return r === n || n.indexOf(r + ".") === 0; }); }); }
function openRule(n, noHist){
  var s = BYN[n]; if(!s) return;
  var cur = $("drawer").dataset.n; if(!noHist && cur && cur !== n && !$("drawer").hidden) HIST.push(cur);
  $("drawer").dataset.n = n; $("drTitle").textContent = s.n + " " + s.t + " · " + gameText();
  var parent = /^\d/.test(s.n) && s.n.indexOf(".") > 0 ? s.n.replace(/\.\d+$/, "") : null, deep = kids(n).length <= 14;
  $("drBody").innerHTML = "<div class='row small' style='margin-bottom:6px'>" + (parent ? "Up: " + refA(parent, parent + " " + (BYN[parent] ? BYN[parent].t : "")) : "") +
    " <a class='cref' data-page='" + pageKey(s) + "'>" + pageLab(s) + "</a>" + chartsFor(n).map(function(c){ return chartA(c.id); }).join("") + tagHtml(n) + "</div>" +
    (inPlay(n) ? "" : "<div class='banner'>Not in play: " + esc(whyNot(n)) + ".</div>") +
    sectionHtml(s, deep);
  $("drBack").hidden = !HIST.length; $("drawer").hidden = false; $("drBody").scrollTop = 0;
}
$("drClose").addEventListener("click", function(){ $("drawer").hidden = true; HIST = []; });
$("drBack").addEventListener("click", function(){ var n = HIST.pop(); if(n) openRule(n, true); });

/* ---------- floating image viewer (charts and page scans): drag, resize, zoom; scrolls vertically ---------- */
var V = {s: 1, list: null, idx: 0, fit: true, built: null};
var PGMAX = {}, PGNAME = {}, PGSZ = {};
Object.keys(BK).forEach(function(k){ PGMAX[k] = BK[k].n; PGNAME[k] = BOOKN[k] + ", page "; PGSZ[k] = [BK[k].w, BK[k].h]; });
function pad3(n){ return n < 10 ? "00" + n : n < 100 ? "0" + n : "" + n; }
function pad2(n){ return n < 10 ? "0" + n : "" + n; }
function vImgs(){ return V.list ? Array.prototype.slice.call($("vPages").children) : [$("vImg")]; }
function vNat(){ if(V.list) return PGSZ[V.list]; var im = $("vImg"); return im.naturalWidth ? [im.naturalWidth, im.naturalHeight] : null; }
function vApply(){ var n = vNat(); if(!n) return; var w = Math.round(n[0] * V.s);
  vImgs().forEach(function(im){ im.style.width = w + "px"; if(V.list) im.style.height = Math.round(w * PGSZ[V.list][1] / PGSZ[V.list][0]) + "px"; else im.style.height = "auto"; }); }
/* fit to WIDTH, never the whole image: tall charts scroll vertically */
function vFitZ(){ var b = $("vBody"), n = vNat(); return Math.min(V.list ? 2 : 1.5, (b.clientWidth - (V.list ? 12 : 4)) / n[0]); }
function vFit(){ if(!vNat()) return; var b = $("vBody"), top = V.list ? curPageFrac() : null; V.s = vFitZ(); V.fit = true; vApply(); if(top) b.scrollTop = pageTop(top[0]) + top[1] * pageH(); }
function vZoom(f, cx, cy){ var b = $("vBody"); if(!vNat()) return; V.fit = false;
  var px = cx == null ? b.clientWidth / 2 : cx, py = cy == null ? b.clientHeight / 2 : cy;
  var ux = (b.scrollLeft + px) / V.s, uy = (b.scrollTop + py) / V.s, ns = Math.max(.1, Math.min(8, V.s * f));
  V.s = ns; vApply(); b.scrollLeft = ux * ns - px; b.scrollTop = uy * ns - py; }
function vPlace(){ var w = $("viewer"); if(w.dataset.placed) return; var ww = Math.min(900, innerWidth - 16), hh = Math.min(Math.round(innerHeight * .76), innerHeight - 16);
  w.style.width = ww + "px"; w.style.height = hh + "px"; w.style.left = Math.max(8, (innerWidth - ww) / 2) + "px"; w.style.top = Math.max(8, (innerHeight - hh) / 4) + "px"; w.dataset.placed = 1; }
function vMode(pages){ $("vImg").hidden = pages; $("vPages").hidden = !pages; $("vBody").classList.toggle("pages", pages); $("vPrev").hidden = $("vNext").hidden = !pages; }
function vOpen(src, title, foot){ vPlace(); V.fit = true; V.list = null; vMode(false); var im = $("vImg"); im.onload = function(){ vFit(); $("vBody").scrollTop = 0; $("vBody").scrollLeft = 0; }; im.src = src; $("vTitle").textContent = title; $("vFoot").innerHTML = foot || ""; $("viewer").hidden = false; if(im.complete && im.naturalWidth) vFit(); }
function openChart(id){ var c = CHB[id]; if(!c) return; vOpen("charts/" + id + ".webp", c.t, (c.r.length ? "Rules: " + refs(c.r) : "") + " <span class='muted small'>Scroll for more. Ctrl+wheel or pinch to zoom.</span>"); }
function pageH(){ return Math.round(PGSZ[V.list][0] * V.s * PGSZ[V.list][1] / PGSZ[V.list][0]) + 8; }
function pageTop(i){ var k = $("vPages").children[i - 1]; return k ? k.offsetTop : 0; }
function curPageFrac(){ var b = $("vBody"), h = pageH(), t = b.scrollTop + 1, i = Math.min(PGMAX[V.list], Math.floor(t / h) + 1); return [i, (t - pageTop(i)) / h]; }
function pageTitle(){ $("vTitle").textContent = PGNAME[V.list] + V.idx + " of " + PGMAX[V.list]; }
function openPage(key){ var m = /^([a-z0-9]+)-(\d+)$/.exec(key); if(!m || !PGMAX[m[1]]) return;
  vPlace(); var list = m[1], max = PGMAX[list], pg = Math.max(1, Math.min(max, +m[2]));
  if(V.built !== list){ var h = ""; for(var i = 1; i <= max; i++) h += "<img loading='lazy' decoding='async' alt='" + PGNAME[list] + i + "' data-pg='" + i + "' src='pages/" + list + "-" + pad3(i) + ".webp'>"; $("vPages").innerHTML = h; V.built = list; }
  V.list = list; V.idx = pg; vMode(true); $("vFoot").innerHTML = "<span class='muted'>Scroll on through the whole book. Ctrl+wheel or pinch to zoom.</span>"; $("viewer").hidden = false;
  V.s = vFitZ(); V.fit = true; vApply(); pageTitle(); $("vBody").scrollLeft = 0; $("vBody").scrollTop = pageTop(pg); }
function gotoPage(d){ if(!V.list) return; V.idx = Math.max(1, Math.min(PGMAX[V.list], curPageFrac()[0] + d)); $("vBody").scrollTop = pageTop(V.idx); pageTitle(); }
$("vPrev").onclick = function(){ gotoPage(-1); }; $("vNext").onclick = function(){ gotoPage(1); };
$("vBody").addEventListener("scroll", function(){ if(!V.list) return; var i = curPageFrac()[0]; if(i !== V.idx){ V.idx = i; pageTitle(); } }, {passive: true});
$("vClose").onclick = function(){ $("viewer").hidden = true; $("vImg").removeAttribute("src"); };
$("vFit").onclick = vFit; $("vIn").onclick = function(){ vZoom(1.4); }; $("vOut").onclick = function(){ vZoom(1 / 1.4); };
$("vFoot").addEventListener("click", function(e){ if(e.target.closest("a.ref")) $("viewer").hidden = true; });
(function(){
  var b = $("vBody"), pts = {}, pan = null, pinch = null;
  b.addEventListener("wheel", function(e){ if(!(e.ctrlKey || e.metaKey)) return; e.preventDefault(); var r = b.getBoundingClientRect(); vZoom(e.deltaY < 0 ? 1.12 : 1 / 1.12, e.clientX - r.left, e.clientY - r.top); }, {passive: false});
  b.addEventListener("pointerdown", function(e){ pts[e.pointerId] = e; var p = Object.keys(pts).map(function(k){ return pts[k]; });
    if(p.length === 2){ pinch = Math.hypot(p[0].clientX - p[1].clientX, p[0].clientY - p[1].clientY); pan = null; return; }
    if(e.pointerType === "mouse"){ pan = {x: e.clientX, y: e.clientY, l: b.scrollLeft, t: b.scrollTop}; try{ b.setPointerCapture(e.pointerId); }catch(er){} b.style.cursor = "grabbing"; } });
  b.addEventListener("pointermove", function(e){ if(pts[e.pointerId]) pts[e.pointerId] = e; var p = Object.keys(pts).map(function(k){ return pts[k]; });
    if(pinch && p.length === 2){ var d = Math.hypot(p[0].clientX - p[1].clientX, p[0].clientY - p[1].clientY), r = b.getBoundingClientRect(); if(d > 0){ vZoom(d / pinch, (p[0].clientX + p[1].clientX) / 2 - r.left, (p[0].clientY + p[1].clientY) / 2 - r.top); pinch = d; } return; }
    if(pan){ b.scrollLeft = pan.l - (e.clientX - pan.x); b.scrollTop = pan.t - (e.clientY - pan.y); } });
  function up(e){ delete pts[e.pointerId]; if(Object.keys(pts).length < 2) pinch = null; pan = null; b.style.cursor = ""; }
  b.addEventListener("pointerup", up); b.addEventListener("pointercancel", up);
  b.addEventListener("dblclick", function(e){ var r = b.getBoundingClientRect(); vZoom(2, e.clientX - r.left, e.clientY - r.top); });
  window.addEventListener("resize", function(){ if(!$("viewer").hidden && V.fit) vFit(); });
  if(window.ResizeObserver) new ResizeObserver(function(){ if(!$("viewer").hidden && V.fit) vFit(); }).observe(b);
  var w = $("viewer"), hd = w.querySelector(".vh"), dr = null, rs = null;
  hd.addEventListener("pointerdown", function(e){ if(e.target.closest("button,a")) return; dr = {x: e.clientX, y: e.clientY, l: w.offsetLeft, t: w.offsetTop}; try{ hd.setPointerCapture(e.pointerId); }catch(er){} });
  hd.addEventListener("pointermove", function(e){ if(!dr) return; w.style.left = Math.min(innerWidth - 80, Math.max(80 - w.offsetWidth, dr.l + e.clientX - dr.x)) + "px"; w.style.top = Math.min(innerHeight - 40, Math.max(0, dr.t + e.clientY - dr.y)) + "px"; });
  hd.addEventListener("pointerup", function(){ dr = null; }); hd.addEventListener("pointercancel", function(){ dr = null; });
  var g = $("vGrip");
  g.addEventListener("pointerdown", function(e){ e.stopPropagation(); rs = {x: e.clientX, y: e.clientY, w: w.offsetWidth, h: w.offsetHeight}; try{ g.setPointerCapture(e.pointerId); }catch(er){} });
  g.addEventListener("pointermove", function(e){ if(!rs) return; w.style.width = Math.max(240, rs.w + e.clientX - rs.x) + "px"; w.style.height = Math.max(170, rs.h + e.clientY - rs.y) + "px"; });
  g.addEventListener("pointerup", function(){ rs = null; }); g.addEventListener("pointercancel", function(){ rs = null; });
  D.addEventListener("keydown", function(e){ if(e.key === "Escape"){ if(!$("viewer").hidden) $("vClose").click(); else if(!$("drawer").hidden) $("drClose").click(); } });
})();
function confirmBox(msg){ try{ return window.confirm(msg); }catch(e){ return true; } }
function pillOut(ok, txt){ return "<span class='pill' style='font-size:.85rem;" + (ok === true ? "background:var(--good);color:#fff;border-color:var(--good)" : ok === false ? "background:var(--bad);color:#fff;border-color:var(--bad)" : "background:var(--warn);color:#fff;border-color:var(--warn)") + "'>" + txt + "</span>"; }

/* =================== TURN: Sequence of Play (Game Card SoP; Panzer p.9 of the Consolidated Charts, MBT Game Card B) =================== */
/* step: [text, refs, level]  level B = Basic Game step, A = Advanced Game only, O = Optional rule */
var SOPD = {
  PZ: [
    ["Spotting Phase", ["4.1", "6.1"], "B", []],
    ["Command Phase", ["4.2", "6.2"], "B", [["Determine Available Commands Step", ["6.2.1"], "A"], ["Place Commands Step", ["4.2.1", "6.2.1.1.3"], "B"]]],
    ["Initiative Phase", ["4.3", "6.3", "7.42"], "B", [["Winner determines First or Second Player for the turn. Force Grade modifiers (Advanced): Elite +40, Veteran +20, Seasoned 0, Regulars -20, Green -40. Staggered Initiative is optional 7.42.", ["4.3.1", "6.3.1"], "B", "init"]]],
    ["1st Air Phase", ["6.4"], "A", []],
    ["Combat Phase", ["4.4", "6.5"], "B", [["Indirect Fire Combat Step: First Player, then Second Player", ["6.5.1"], "A"], ["Direct Fire Combat Step: First Player, then Second Player", ["4.4.1", "4.4.3", "6.5.2", "6.5.4"], "B"], ["Overwatch Fire", ["4.4.2", "6.5.3"], "B"]]],
    ["Movement Phase", ["4.5", "6.6"], "B", [["Close Assault / Hand-to-Hand Combat Step: First Player, then Second Player", ["6.6.1"], "A"], ["Movement (and Overrun Combat) Step: Second Player, then First Player", ["4.5", "6.6.10"], "B"]]],
    ["2nd Air Phase", ["6.7"], "A", []],
    ["Adjustment Phase", ["4.6", "6.8"], "B", [["Pivot Step", ["6.8.1"], "A"], ["Adjust Turret Step", ["7.8"], "O"], ["Adjust Full Cover Step", ["6.8.2"], "A"], ["Adjust/Remove Suppression Step", ["6.8.3"], "A"], ["Adjust/Remove Morale Counters Step", ["7.1"], "O"], ["Adjust/Remove Counters Step", ["4.6.1", "6.8.4"], "B"], ["End Turn Step", ["4.6.2"], "B"]]]
  ],
  MBT: [
    ["Spotting Phase", ["4.1", "6.1"], "B", []],
    ["Command Phase", ["4.2", "6.2"], "B", [["Disrupted Communications Step", ["7.42"], "O"], ["Determine Available Commands Step", ["6.2.1", "7.43"], "A"], ["Place Commands Step", ["4.2.1", "6.2.1.1.3"], "B"]]],
    ["Initiative Phase", ["4.3", "6.3", "7.5", "7.43"], "B", [["Winner determines First or Second Player for the turn. Force Grade modifiers (Advanced): Elite +40, Veteran +20, Seasoned 0, Regulars -20, Green -40, Raw -60.", ["4.3.1", "6.3.1"], "B", "init"]]],
    ["1st Air Phase", ["6.4"], "A", []],
    ["Combat Phase", ["4.4", "6.5"], "B", [["Indirect Fire Combat Step: First Player, then Second Player", ["6.5.1"], "A"], ["Direct Fire Combat Step: First Player, then Second Player", ["4.4.1", "4.4.3", "6.5.2", "6.5.4"], "B"], ["Overwatch Fire", ["4.4.2", "6.5.3"], "B"]]],
    ["Movement Phase", ["4.5", "6.6"], "B", [["Close Assault / Hand-to-Hand Combat Step: First Player, then Second Player", ["6.6.1"], "A"], ["Movement (and Overrun Combat) Step: Second Player, then First Player", ["4.5", "6.6.10"], "B"]]],
    ["2nd Air Phase", ["6.7"], "A", []],
    ["Adjustment Phase", ["4.6", "6.8"], "B", [["Pivot Step", ["6.8.1"], "A"], ["Adjust Turret & Visualization Step", ["6.8.2", "7.8", "6.7.8.1.1", "7.36.4", "7.46"], "A"], ["Adjust Full Cover Step", ["6.8.3"], "A"], ["Adjust/Remove Suppressions Step", ["6.8.4"], "A"], ["Adjust/Remove Morale Counters Step", ["6.8.5"], "A"], ["Adjust/Remove Counters Step", ["4.6.1", "6.8.6"], "B"], ["End Turn Step", ["4.6.2"], "B"]]]
  ]
};
function lvOK(l){ return !!LV[l]; }
function lvPill(l){ return l === "A" ? "<span class='pill who'>Advanced</span>" : l === "O" ? "<span class='pill opt who'>Optional</span>" : ""; }
/* which chart snips go with which phase / step: by rule number, plus a title match for charts the SoP refs don't reach */
var STEPCH = [
  [/^Spotting Phase$/, /Spotting Ranges|Limited Spotting|Spot Removal|Terrain Effects/],
  [/Commands Step|Disrupted/, /Available Commands|Disrupted Communications/],
  [/Air Phase$/, /AA\/Aircraft|Aircraft Combat/],
  [/Indirect Fire Combat/, /Called Indirect|GP Combat Results|GP Fire Modifiers|Non-Small Arms|GP \(any\)|Unit Grade|Bail Out|Combat Effects/],
  [/Direct Fire Combat/, /^AP |GP Combat Results|GP Fire Modifiers|Weapon Sight|Special Armor|Bail Out|Small Arms|GP \(any\)|Unit Grade|Combat Effects/],
  [/Overwatch/, /AP Hit Modifiers|GP Fire Modifiers/],
  [/Close Assault/, /Close Assault|Hand-to-Hand|Leg Hand/],
  [/Movement .*Step/, /Terrain Effects|Minefield|Building Effects|Rappelling/],
  [/Suppression/, /Suppression Recovery|Unit Grade/],
  [/Morale/, /Break Point|Cohesion/]
];
function rel(r, n){ return r === n || r.indexOf(n + ".") === 0; }
function chartsRel(refsL, text){
  var ex = STEPCH.filter(function(x){ return x[0].test(text || ""); }).map(function(x){ return x[1]; });
  return CH.filter(function(c){ return c.s === GAME && !c.key && (c.r.some(function(r){ return refsL.some(function(n){ return rel(r, n); }); }) || ex.some(function(re){ return re.test(c.t); })); });
}
function chartPills(L){ return L.length ? "<div class='chl'>" + L.map(function(c){ return chartA(c.id); }).join("") + "</div>" : ""; }
function casePill(k){ var on = inPlay(k.n); return "<a class='ref cpill" + (on ? "" : " off") + "' data-r='" + esc(k.n) + "' title='" + esc(k.n + " " + k.t + (on ? "" : " (not in play: " + whyNot(k.n) + ")")) + "'>" + esc(k.n) + " <span>" + esc(k.t) + "</span></a>"; }
function caseTree(root){
  var r = BYN[root]; if(!r) return "";
  var d0 = root.split(".").length, ks = kids(root), h = "<div class='ctree'><div class='ctop'>" + casePill(r) + " " + tagHtml(root) + "</div>"; var own = CH.filter(function(c){ return c.s === GAME && !c.key && c.r.indexOf(root) >= 0; }); if(own.length) h += chartPills(own);
  var groups = [], g = null;
  ks.forEach(function(k){ if(k.n.split(".").length === d0 + 1){ g = {head: k, sub: []}; groups.push(g); } else if(g) g.sub.push(k); });
  groups.forEach(function(G){ var cs = CH.filter(function(c){ return c.s === GAME && !c.key && c.r.some(function(r){ return rel(r, G.head.n); }); });
    h += "<div class='crow'>" + casePill(G.head) + (cs.length ? " " + cs.map(function(c){ return chartA(c.id); }).join("") : "") + (G.sub.length ? "<div class='csub'>" + G.sub.map(casePill).join("") + "</div>" : "") + "</div>"; });
  return h + "</div>";
}
TABS.turn = function(el){
  var st = store.get("turn", {gt: 1, done: {}, init: null}); if(st.ph == null) st.ph = 0;
  function save(){ store.set("turn", st); }
  function draw(){
    var P = SOPD[GAME], dk = GAME + ":" + st.gt, done = st.done[dk] || [], vis = [];
    P.forEach(function(ph, i){ if(lvOK(ph[2])) vis.push(i); });
    if(vis.indexOf(st.ph) < 0) st.ph = vis[0];
    var h = "<div class='card row'><b>Turn</b><button class='btn sm' id='tPrev'>&minus;</button><span class='big' style='min-width:2.2em;text-align:center'>" + st.gt + "</span><button class='btn sm' id='tNext'>+</button>" +
      "<button class='btn sm' id='tClr'>Clear ticks</button><span class='small muted'>" + esc(gameText()) + " · " + esc(lvText()) + ". Phases and steps for rule levels you switched off are hidden.</span>" +
      " " + CH.filter(function(c){ return c.s === GAME && /Sequence of Play/.test(c.t); }).map(function(c){ return chartA(c.id, "SoP card"); }).join("") + "</div>";
    h += "<div class='rail pzrail'>" + vis.map(function(i){ var ph = P[i]; return "<button data-ph='" + i + "' class='" + (i === st.ph ? "on" : "") + (done.indexOf(i + "") >= 0 ? " done" : "") + "'><b>" + (i + 1) + "</b><span>" + esc(ph[0].replace(/ Phase$/, "")) + "</span></button>"; }).join("") + "</div>";
    var pi = st.ph, ph = P[pi], ck = done.indexOf(pi + "") >= 0, pos = vis.indexOf(pi);
    h += "<div class='card'><h2>" + (pi + 1) + ". " + esc(ph[0]) + " " + lvPill(ph[2]) + "</h2>";
    var phC = ph[3].length ? CH.filter(function(c){ return c.s === GAME && !c.key && STEPCH.some(function(x){ return x[0].test(ph[0]) && x[1].test(c.t); }); }) : chartsRel(ph[1], ph[0]);
    if(phC.length) h += "<div class='small muted'>Charts:</div>" + chartPills(phC);
    var steps = ph[3].filter(function(x){ return lvOK(x[2]); });
    if(steps.length){ h += "<ul class='steps'>";
      ph[3].forEach(function(x, si){ if(!lvOK(x[2])) return; var k2 = pi + "." + si, c2 = done.indexOf(k2) >= 0;
        h += "<li class='" + (c2 ? "chk" : "") + "'><input type='checkbox' data-k='" + k2 + "'" + (c2 ? " checked" : "") + " aria-label='done'><div><div class='st'>" + lvPill(x[2]) + esc(x[0]) + "</div><div class='tools'>" + refs(x[1]) + chartPills(chartsRel(x[1], x[0])) +
          (x[3] === "init" ? " <button class='btn sm' data-init='1'>Roll initiative</button> <span>" + (st.init ? esc(st.init) : "") + "</span>" : "") + "</div></div></li>"; });
      h += "</ul>"; }
    h += "<div class='row' style='margin-top:8px'><label class='chk'><input type='checkbox' data-k='" + pi + "'" + (ck ? " checked" : "") + "> Phase done</label><span class='spacer'></span>" +
      (pos > 0 ? "<button class='btn sm' data-go='" + vis[pos - 1] + "'>&larr; " + esc(P[vis[pos - 1]][0]) + "</button>" : "") +
      (pos < vis.length - 1 ? "<button class='btn sm primary' data-go='" + vis[pos + 1] + "'>" + esc(P[vis[pos + 1]][0]) + " &rarr;</button>" : "<button class='btn sm primary' id='tEnd'>End turn &rarr; Turn " + (st.gt + 1) + "</button>") + "</div></div>";
    var roots = ph[1].filter(function(n){ return BYN[n] && (lvOK(catOf(n)) || inPlay(n)); });
    h += "<div class='card'><h3 style='margin-top:0'>Rule cases for this phase</h3><p class='small muted'>Every case under the phase's rules, tap one to read it. Greyed pills are switched off at the top.</p>" +
      (roots.length ? roots.map(caseTree).join("") : "<p class='muted'>No rules in play for this phase.</p>") + "</div>";
    el.innerHTML = h;
  }
  el.addEventListener("change", function(e){ var k = e.target.dataset.k; if(k == null) return; var dk = GAME + ":" + st.gt, d = st.done[dk] = st.done[dk] || [], i = d.indexOf(k); if(e.target.checked && i < 0) d.push(k); if(!e.target.checked && i >= 0) d.splice(i, 1); save(); draw(); });
  el.addEventListener("click", function(e){
    var id = e.target.id, b = e.target.closest("[data-ph],[data-go]");
    if(b){ st.ph = +(b.dataset.ph != null ? b.dataset.ph : b.dataset.go); save(); draw(); return; }
    if(id === "tPrev"){ st.gt = Math.max(1, st.gt - 1); save(); draw(); }
    if(id === "tNext"){ st.gt++; save(); draw(); }
    if(id === "tEnd"){ st.gt++; st.ph = 0; save(); draw(); window.scrollTo(0, 0); }
    if(id === "tClr"){ st.done[GAME + ":" + st.gt] = []; save(); draw(); }
    if(e.target.dataset.init){ var a = d100(), c = d100(); st.init = "Side A " + a + " vs Side B " + c + " (add Force Grade mods" + (LV.A ? "" : ", Advanced only") + "): " + (a === c ? "tie, roll again" : (a > c ? "A" : "B") + " higher"); logRoll("Initiative (100)", a + " / " + c); save(); draw(); }
  });
  draw(); MODEW.push(draw);
};

/* =================== DICE + AP HIT (AP Hit Table, Game Card A; same numbers in Panzer and MBT) =================== */
var APHIT = {"5": [100, 100, 75, 45, 15], "4": [100, 98, 70, 42, 14], "3": [100, 91, 65, 39, 13], "2": [100, 84, 60, 36, 12], "1": [99, 77, 55, 33, 11], "0": [90, 70, 50, 30, 10],
  "-1": [81, 63, 45, 27, 9], "-2": [72, 56, 40, 24, 8], "-3": [63, 49, 35, 21, 7], "-4": [54, 42, 30, 18, 6], "-5": [45, 35, 25, 15, 5], "-6": [36, 28, 20, 12, 4], "-7": [27, 21, 15, 9, 3], "-8": [18, 14, 10, 6, 2], "-9": [9, 7, 5, 3, 1], "-10": [1, 1, 1, 1, 0]};
var RNG = ["P", "S", "M", "L", "E"];
TABS.dice = function(el){
  el.innerHTML = "<div class='grid'><div class='card'><h2>Dice</h2><p class='small muted'>Panzer and MBT roll (100) with two d10s, one coloured (tens) and one white (units): 01-00, where 00 = 100 " + refA("3.2") + ". A single d10 reads 1-10.</p>" +
    "<div class='row'><button class='btn primary' data-d='100'>Roll (100)</button><button class='btn' data-d='10'>1d10</button><button class='btn' data-d='i'>Initiative (100) each side</button></div>" +
    "<div class='dice-big' id='dShow' style='margin-top:14px'></div></div>" +
    "<div class='card'><h2>AP Hit Number " + refA("4.4.3.2.3") + "</h2><p class='small muted'>Cross the AP Range Factor with the Net Modifier (AP Hit Modifiers are cumulative; above +5 use +5, below -10 use -10). Roll (100): equal or under hits.</p>" +
    "<div class='row'><label class='f'>Range factor<select id='hR'>" + RNG.map(function(r){ return "<option>" + r + "</option>"; }).join("") + "</select></label>" +
    "<label class='f'>Net modifier<input type='number' id='hM' value='0' step='1' style='width:6em'></label><button class='btn primary' id='hGo'>Roll to hit</button></div><div id='hOut' class='result' style='margin-top:10px'></div>" +
    "<div class='row small' style='margin-top:6px'><span class='cref-holder' id='hCh'></span></div></div>" +
    "<div class='card'><h2>Roll log</h2><div class='log' id='diceLog'>" + logHtml() + "</div></div></div>";
  function hitNo(){ var m = Math.max(-10, Math.min(5, Math.round(num($("hM").value)))), r = RNG.indexOf($("hR").value); return {m: m, n: APHIT[String(m)][r]}; }
  function show(){ var h = hitNo(); $("hOut").innerHTML = "AP Hit Number: <b class='big'>" + (h.n === 100 ? "00 (100)" : h.n === 0 ? "none (can't hit)" : h.n) + "</b> <span class='small muted'>row " + sgn(h.m) + ", column " + $("hR").value + "</span>"; }
  $("hR").onchange = show; $("hM").oninput = show; show();
  $("hCh").innerHTML = CH.filter(function(c){ return c.s === GAME && /AP Hit (Table|Modifiers)/.test(c.t); }).map(function(c){ return chartA(c.id); }).join(" ");
  MODEW.push(function(){ var o = $("hCh"); if(o) o.innerHTML = CH.filter(function(c){ return c.s === GAME && /AP Hit (Table|Modifiers)/.test(c.t); }).map(function(c){ return chartA(c.id); }).join(" "); });
  $("hGo").onclick = function(){ var h = hitNo(), r = d100(), hit = h.n > 0 && r <= h.n; $("hOut").innerHTML = "AP Hit Number <b>" + (h.n === 100 ? "00" : h.n) + "</b>, rolled <span class='die roll'>" + (r === 100 ? "00" : r) + "</span> " + pillOut(hit, hit ? "HIT" : "MISS") +
    (hit ? " <span class='small muted'>Keep the dice: next roll (100) for hit location " + refA(LV.A ? "6.5.2.2" : "4.4.3.2.4") + ".</span>" : ""); logRoll("AP to hit (" + $("hR").value + " " + sgn(h.m) + ")", r + (hit ? " hit" : " miss")); };
  el.addEventListener("click", function(e){ var b = e.target.closest("[data-d]"); if(!b) return; var k = b.dataset.d, o = $("dShow");
    if(k === "100"){ var t = d10() % 10, u = d10() % 10, v = t * 10 + u || 100; o.innerHTML = "<span class='die' style='background:#b3261e;color:#fff'>" + t + "</span><span class='die' style='background:#fff;color:#111;border:1px solid #999'>" + u + "</span><span class='big'>= " + v + "</span>"; logRoll("(100)", v); }
    if(k === "10"){ var v1 = d10(); o.innerHTML = "<span class='die'>" + v1 + "</span>"; logRoll("1d10", v1); }
    if(k === "i"){ var a = d100(), c = d100(); o.innerHTML = "<span class='die'>" + a + "</span><span class='die'>" + c + "</span><span class='big'>" + (a === c ? "Tie: reroll" : (a > c ? "First" : "Second") + " side higher") + "</span>"; logRoll("Initiative (100)", a + " / " + c); }
    Array.prototype.forEach.call(o.querySelectorAll(".die"), function(d){ d.classList.add("roll"); });
  });
};

/* =================== RULES =================== */
var RIDX = null;
function rankRules(q, filt, list){
  var idx = list ? list.map(function(s){ return {s: s, t: (s.n + " " + s.t).toLowerCase(), x: s.x.join(" ").toLowerCase()}; }) : (RIDX || (RIDX = R.map(function(s){ return {s: s, t: (s.n + " " + s.t).toLowerCase(), x: s.x.join(" ").toLowerCase()}; })));
  q = q.toLowerCase(); var words = q.split(/\s+/).filter(function(w){ return w.length > 1 || /\d/.test(w); }), hits = [];
  if(!words.length) return hits;
  idx.forEach(function(e){
    if(filt && !filt(e.s)) return;
    var sc = 0, miss = 0; words.forEach(function(w){ var inT = e.t.indexOf(w) >= 0, c = e.x.split(w).length - 1; if(inT) sc += 10; sc += Math.min(c, 8); if(c === 0 && !inT) miss++; });
    if(miss > Math.floor(words.length / 3)) return; sc -= miss * 6;
    if(e.t.indexOf(q) >= 0) sc += 25; if(e.s.n === q) sc += 100; if(sc > 0) hits.push({e: e, sc: sc});
  });
  hits.sort(function(a, b){ return b.sc - a.sc || a.e.s.i - b.e.s.i; });
  return hits;
}
function resHtml(hits, words){
  return hits.slice(0, 40).map(function(hh){
    var s = hh.e.s, txt = s.x.join(" "), lo = txt.toLowerCase(), i = lo.indexOf(words[0]), sn = i < 0 ? txt.slice(0, 160) : (i > 60 ? "…" : "") + txt.slice(Math.max(0, i - 60), i + 140);
    sn = esc(sn); words.forEach(function(w){ sn = sn.replace(new RegExp("(" + w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "ig"), "<mark>$1</mark>"); });
    return "<div class='res" + (inPlay(s.n) ? "" : " off") + "' data-n='" + s.n + "'><div class='t'>" + s.n + " " + esc(s.t) + tagHtml(s.n) + " <span class='small muted'>" + BOOKN[s.b] + " p." + s.p + "</span></div><div class='small'>" + sn + "…</div></div>";
  }).join("");
}
function treeHtml(tops, cls){
  return tops.map(function(t){
    return "<details class='ch'" + (cls && cls(t) ? " open" : "") + "><summary class='" + (inPlay(t.n) ? "" : "off") + "'>" + esc(t.n + ". " + t.t) + tagHtml(t.n) + "</summary><ul>" + [t].concat(kids(t.n)).map(function(k){ var d = k.n.split(".").length - 1; return "<li data-r='" + k.n + "' class='" + (inPlay(k.n) ? "" : "off") + "' style='padding-left:" + (d * 14) + "px'><b>" + k.n + "</b> " + esc(k.t) + "" + "</li>"; }).join("") + "</ul></details>";
  }).join("");
}
TABS.rules = function(el){
  el.innerHTML = "<div class='card'><input type='search' id='rq' placeholder='Search the rules, e.g. overwatch, bail out, 6.5.2.2' autocomplete='off'>" +
    "<div class='row small' style='margin-top:6px'><label class='chk'><input type='checkbox' id='rAll'> Include rules not in play</label><span class='muted' id='rWhich'></span></div><div id='rres' style='margin-top:8px'></div></div>" +
    "<div class='card' id='rtree'></div>";
  function drawTree(){
    var bk = GAME === "PZ" ? "<a class='cref' data-page='pz-6'>Rulebook scans</a> <a class='cref' data-page='pzs-1'>Solitaire scans</a>" : "<a class='cref' data-page='mbb-1'>Basic book scans</a> <a class='cref' data-page='mba-1'>Advanced book scans</a>";
    $("rtree").innerHTML = "<h2>" + esc(GB[GAME][2]) + " " + bk + "</h2><p class='small muted'>" + (GAME === "PZ" ? "Basic Game = 1-4, Advanced Game = 5-6, Optional Rules = 7, Solitaire = 10. The May 2025 consolidated book covers Panzer, the Expansions and Panzer North Africa." : "Basic Game = 1-4 (Basic book), Advanced Game = 5-6 and Optional Rules = 7 (Advanced book, 2nd edition 2024). No MBT solitaire rules in the source folder.") + " Greyed-out rules are switched off at the top: search and Ask skip them.</p>" +
      treeHtml(R.filter(function(s){ return s.n.indexOf(".") < 0; }));
    $("rWhich").textContent = "Searching: " + gameText() + " · " + lvText();
  }
  $("rtree").addEventListener("click", function(e){ var li = e.target.closest("li[data-r]"); if(li) openRule(li.dataset.r); });
  var tm = null;
  $("rq").addEventListener("input", function(){ clearTimeout(tm); tm = setTimeout(search, 120); });
  $("rAll").addEventListener("change", search);
  $("rres").addEventListener("click", function(e){ var r = e.target.closest(".res"); if(r) openRule(r.dataset.n); });
  function search(){
    var q = $("rq").value.trim().toLowerCase(), o = $("rres"), all = $("rAll").checked; store.set("rq", q);
    if(q.length < 2){ o.innerHTML = ""; return; }
    var qn = q.replace(/\.$/, "").replace(/\.0$/, ""); if(/^\d{1,2}(\.\d{1,2})*$/.test(qn) && BYN[qn]){ openRule(qn); }
    var hits = rankRules(q, function(s){ return all || inPlay(s.n); }), words = q.split(/\s+/).filter(Boolean);
    o.innerHTML = hits.length ? "<div class='small muted'>" + hits.length + " section" + (hits.length === 1 ? "" : "s") + (all ? "" : " in play") + "</div>" + resHtml(hits, words) : "<p class='muted'>Nothing found" + (all ? "" : " in play") + ". Try fewer words" + (all ? "" : ", or tick Include rules not in play") + ".</p>";
  }
  drawTree(); MODEW.push(drawTree); MODEW.push(search);
  var last = store.get("rq", ""); if(last){ $("rq").value = last; search(); }
};

/* =================== ASK =================== */
var CHAT = [], SAMPLE = null, ABUSY = false;
function apiKey(){ try{ return ["pmra", "aara", "lbra", "twra", "rsra", "nwra", "trlra", "gcacwra", "gtsra", "ocsra", "bcsra", "aslra"].map(function(p){ return localStorage.getItem(p + ":apikey"); }).filter(Boolean)[0] || ""; }catch(e){ return ""; } }
function mdHtml(t){
  var lines = String(t).split(/\n/), out = [], inL = false;
  function fmt(s){ return s.replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>").replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<i>$2</i>"); }
  lines.forEach(function(l){ var m = l.match(/^\s*[-*•]\s+(.*)$/);
    if(m){ if(!inL){ out.push("<ul>"); inL = true; } out.push("<li>" + fmt(m[1]) + "</li>"); return; }
    if(inL){ out.push("</ul>"); inL = false; } if(l.trim()) out.push("<p>" + fmt(l.replace(/^#+\s*/, "")) + "</p>"); });
  if(inL) out.push("</ul>"); return out.join("");
}
function findChart(q){ q = String(q).toLowerCase(); var L = CH.filter(function(c){ return c.s === GAME; }); return L.filter(function(c){ return c.id === q || c.t.toLowerCase() === q; })[0] || L.filter(function(c){ return (c.t + " " + c.id).toLowerCase().indexOf(q) >= 0; })[0]; }
function citeChip(c){
  c = String(c).trim(); var m;
  if(BYN[c]) return refA(c);
  if(BYN[c.replace(/\.0$/, "")]) return refA(c.replace(/\.0$/, ""), c);
  if((m = /^chart\s+(.+)$/i.exec(c))){ var ch = findChart(m[1]); if(ch) return chartA(ch.id, ch.t); }
  return null;
}
function answerHtml(text){
  var keep = [];
  var t = esc(String(text)).replace(/\[([^\]\n]{1,90})\]/g, function(m, inner){
    var parts = inner.replace(/&amp;/g, "&").split(/\s*[;,]\s*/), any = false;
    var out = parts.map(function(p){ var h = citeChip(p); if(h){ any = true; return h; } return esc(p); });
    if(!any) return m; keep.push(out.join(" ")); return "\u0001" + (keep.length - 1) + "\u0001";
  });
  return mdHtml(t).replace(/\u0001(\d+)\u0001/g, function(m, i){ return keep[+i]; });
}
function ruleObj(cite, n){
  cite = String(cite || "").trim().replace(/^\[|\]$/g, "");
  var r = BYN[cite.replace(/\.$/, "").replace(/\.0$/, "")];
  if(!r) return {cite: cite, note: "No such case in the " + gameText() + " rules. Use search_rules."};
  var ks = kids(r.n), body = r.x.join("\n");
  if(ks.length && ks.length <= 14) body += "\n\n" + ks.map(function(k){ return k.n + " " + k.t + ": " + k.x.join("\n"); }).join("\n\n");
  var o = {cite: r.n, title: r.t, level: LVN[r.c], source: pageLab(r), text: body.slice(0, n), subsections: ks.length ? ks.slice(0, 40).map(function(k){ return k.n + " " + k.t + (inPlay(k.n) ? "" : " (not in play)"); }) : undefined,
    charts: chartsFor(r.n).map(function(c){ return c.t; }) };
  if(!inPlay(r.n)) o.note = "NOT IN PLAY: " + whyNot(r.n) + ".";
  return o;
}
function searchAll(q, n){
  var hits = rankRules(q, function(s){ return inPlay(s.n); }).slice(0, n).map(function(h){ return ruleObj(h.e.s.n, 1500); });
  var notInPlay = rankRules(q, function(s){ return !inPlay(s.n); }).slice(0, 3).map(function(h){ return {cite: h.e.s.n, title: h.e.s.t, why: whyNot(h.e.s.n)}; });
  return {rules: hits, not_in_play_matches: notInPlay};
}
function directSample(msgs, opts){
  var key = apiKey(); if(!key) return Promise.reject({code: "no_key", message: "Add your Anthropic API key below first."});
  var model = ($("apiModel") && $("apiModel").value) || "claude-sonnet-5-5";
  var tools = opts.tools.map(function(t){ return {name: t.name, description: t.description, input_schema: t.inputSchema}; });
  var convo = msgs.map(function(m){ return {role: m.role, content: m.content}; }), text = "", rounds = 0;
  function call(){
    return fetch("https://api.anthropic.com/v1/messages", {method: "POST",
      headers: {"content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true"},
      body: JSON.stringify({model: model, max_tokens: 2000, tools: tools, messages: convo})})
    .then(function(r){ return r.json().then(function(j){ if(!r.ok) throw {code: r.status === 429 ? "rate_limited" : "api", message: (j.error && j.error.message) || ("HTTP " + r.status)}; return j; }); })
    .then(function(j){
      var parts = j.content || [], uses = parts.filter(function(c){ return c.type === "tool_use"; });
      text = parts.filter(function(c){ return c.type === "text"; }).map(function(c){ return c.text; }).join("\n").trim() || text;
      if(j.stop_reason !== "tool_use" || !uses.length || ++rounds > 8) return {text: text};
      if(text && opts.onText) opts.onText({text: text});
      convo.push({role: "assistant", content: parts});
      convo.push({role: "user", content: uses.map(function(u){ var t = opts.tools.filter(function(x){ return x.name === u.name; })[0], out;
        try{ out = t ? t.execute(u.input || {}) : {error: "unknown tool"}; }catch(e){ out = {error: String(e && e.message || e)}; }
        return {type: "tool_result", tool_use_id: u.id, content: JSON.stringify(out)}; })});
      return call();
    });
  }
  return call();
}
TABS.ask = function(el){
  el.innerHTML = "<div class='card'><h2>Ask the rules</h2><p class='small muted' id='askInfo'></p><div class='thread' id='askThread'></div>" +
    "<form id='askF'><textarea class='ask' id='askQ' placeholder='Ask a rules question… (Ctrl/Cmd+Enter to send)' aria-label='Your question'></textarea>" +
    "<div class='row' style='margin-top:8px'><button class='btn primary' id='askB'>Ask</button><button type='button' class='btn sm' id='askClr'>New conversation</button>" +
    "<label class='chk'><input type='checkbox' id='askGrump'> Grumpy grognard voice</label></div></form><div class='row' id='askEx' style='margin-top:10px'></div>" +
    "<p class='small muted' id='askNote'></p>" +
    "<details id='apiBox' style='margin-top:8px'><summary class='small' style='cursor:pointer'>Claude API key (needed outside the Claude app)</summary>" +
    "<div class='row' style='margin-top:8px'><label class='f' style='flex:1 1 260px'>Anthropic API key<input type='password' id='apiKey' autocomplete='off' placeholder='sk-ant-...'></label>" +
    "<label class='f'>Model<select id='apiModel'><option value='claude-sonnet-5-5'>Sonnet 5.5 (fast, cheap)</option><option value='claude-opus-5-5'>Opus 5.5 (smartest)</option><option value='claude-haiku-5-5'>Haiku 5.5 (cheapest)</option></select></label>" +
    "<button type='button' class='btn sm' id='apiSave' style='margin-top:14px'>Save</button></div>" +
    "<p class='small muted' id='apiMsg'>Kept only in this browser on this device and sent only to api.anthropic.com. Each question bills your Anthropic account a few cents. A key saved in any of the other rules assistants on this site is reused.</p></details></div>";
  function info(){
    $("askInfo").innerHTML = "Answers come only from the " + esc(gameText()) + " rules you have switched on (" + esc(lvText()) + "). Change the system and rule levels at the top.";
    var ex = GAME === "PZ" ? ["How does overwatch fire work?", "When can a crew bail out after a hit?", "What does a Short Halt cost on the AP Hit roll?", "How does close assault against a vehicle work?", "What do the commands let a vehicle do?"] :
      ["How does an ATGM attack resolve?", "What does Commander Independent Sight do?", "How do helicopters pop up?", "When does a vehicle bail out?", "How does overwatch fire work?"];
    $("askEx").innerHTML = ex.map(function(q){ return "<button class='pillbtn' type='button' data-q='" + esc(q) + "'>" + esc(q) + "</button>"; }).join(" ");
  }
  info(); MODEW.push(info);
  function draw(){
    $("askThread").innerHTML = CHAT.map(function(m){
      if(m.role === "user") return "<div class='qq'>" + esc(m.content) + "</div>";
      return "<div class='aa rt" + (m.err ? " err" : "") + "'>" + (m.content ? answerHtml(m.content) : "<p class='muted'>Checking the rules…</p>") +
        (m.used && m.used.length ? "<p class='small muted'>Looked up: " + m.used.slice(0, 16).map(function(r){ return citeChip(r) || esc(r); }).join(" ") + "</p>" : "") + "</div>";
    }).join("");
  }
  function ask(){
    var q = $("askQ").value.trim(); if(!q || ABUSY) return;
    if(!SAMPLE && !apiKey()){ $("askNote").textContent = "Add your Anthropic API key below to use Ask here. Everything else works without it."; $("apiBox").open = true; return; }
    var run = SAMPLE || directSample; ABUSY = true; $("askB").disabled = true; $("askQ").value = "";
    CHAT.push({role: "user", content: q}); var ans = {role: "assistant", content: "", used: []}; CHAT.push(ans); draw();
    var offo = Object.keys(OFFOPT[GAME]).filter(function(k){ return OFFOPT[GAME][k]; }), tr = store.get("turn", null);
    var brief = "You are the rules referee for GMT Games' " + (GAME === "PZ" ? "Panzer (WWII tactical armor, Jim Day)" : "MBT (modern, Cold War NATO vs Warsaw Pact tactical armor, Jim Day)") + ". Source: the " + GB[GAME][2] + "; cite its cases in square brackets like [6.5.2.2]." +
      " Rule levels in play: " + lvText() + ". Basic Game = sections 1-4, Advanced Game = 5-6 (when Advanced is on, its sections replace the Basic Game versions of the same procedure), Optional = 7.x" + (GAME === "PZ" ? ", Solitaire = 10.x" : "") + "." +
      (LV.O && offo.length ? " These optional rules are switched OFF: " + offo.join(", ") + "." : "") + " Dice: (100) = two d10, 01-00 with 00 = 100; single d10 1-10.\n" +
      (tr ? "Turn tracker: Turn " + tr.gt + ".\n" : "") +
      "Charts and data card keys are images (Charts and Card Keys tabs); you cannot read them. When an answer needs a chart value, name the chart, e.g. [chart AP Hit Modifiers].\n" +
      "Answer ONLY from what your tools return. Search first; search again with other words or case numbers if needed; use get_rule for full text and subsections.\n" +
      "Rules marked NOT IN PLAY don't apply; if the answer needs one, say which level or optional rule to switch on.\n" +
      "Cite each case in square brackets with its exact number. If the rules don't settle it, say so; never invent a ruling.\n" +
      "Text was extracted from the PDFs and may have small glitches (tables, sidebars, examples with pictures); numbers and wording are the book's.\n" +
      "Format: the ruling in one or two sentences, then short bullets with reasoning and citations. No preamble." +
      ($("askGrump").checked ? "\nVoice: a cantankerous, profane, snarky old grognard, but the ruling and citations stay exact." : "");
    var msgs = CHAT.slice(0, -1).filter(function(x){ return x.content; }).map(function(x, i, arr){ return {role: x.role, content: x.role === "user" && i === arr.length - 1 ? brief + "\n\nQuestion: " + x.content : x.content}; });
    function note(r){ if(r && ans.used.indexOf(r) < 0) ans.used.push(r); }
    var tools = [
      {name: "search_rules", description: "Search the " + gameText() + " rules in play by words or case number. Returns up to 8 cases (cite, title, text, subsections, charts, notes) and cases that matched but are not in play.",
        inputSchema: {type: "object", properties: {query: {type: "string"}}, required: ["query"]},
        execute: function(x){ var r = searchAll(String(x.query || ""), 8); r.rules.forEach(function(y){ note(y.cite); }); return r; }},
      {name: "get_rule", description: "Full text of one case by cite (e.g. 6.5.2.2, 7.12). Says if a rule is not in play.",
        inputSchema: {type: "object", properties: {cite: {type: "string"}}, required: ["cite"]},
        execute: function(x){ var r = ruleObj(x.cite, 7000); if(!/^No /.test(r.note || "")) note(r.cite); return r; }},
      {name: "list_charts", description: "List the chart images (title, related rules) so you can point the player at the right one.",
        inputSchema: {type: "object", properties: {}},
        execute: function(){ return CH.filter(function(c){ return c.s === GAME; }).map(function(c){ return {title: c.t, rules: c.r, card_key: !!c.key}; }); }}
    ];
    run(msgs, {tools: tools, cache: false, modelTier: "default", onText: function(x){ ans.content = x.text; draw(); }})
      .then(function(r){ ans.content = (r && r.text) || ans.content || "No answer came back."; })
      .catch(function(err){ ans.err = true; ans.content = err && err.code === "rate_limited" ? "Too many questions too fast. Give it a minute." : err && err.code === "not_granted" ? "Ask needs your OK to use Claude in this page." : err && err.code === "no_key" ? err.message : "That failed: " + ((err && err.message) || "unknown error"); })
      .then(function(){ ABUSY = false; $("askB").disabled = false; draw(); });
  }
  $("askF").addEventListener("submit", function(e){ e.preventDefault(); ask(); });
  $("askQ").addEventListener("keydown", function(e){ if(e.key === "Enter" && (e.metaKey || e.ctrlKey)) ask(); });
  $("askClr").onclick = function(){ CHAT = []; draw(); };
  $("askGrump").checked = store.get("grump", true); $("askGrump").onchange = function(){ store.set("grump", this.checked); };
  $("askEx").addEventListener("click", function(e){ var b = e.target.closest("[data-q]"); if(b){ $("askQ").value = b.getAttribute("data-q"); $("askQ").focus(); } });
  $("apiKey").value = apiKey();
  try{ $("apiModel").value = localStorage.getItem("pmra:apimodel") || "claude-sonnet-5-5"; }catch(e){}
  $("apiSave").onclick = function(){ try{ localStorage.setItem("pmra:apikey", $("apiKey").value.trim()); localStorage.setItem("pmra:apimodel", $("apiModel").value); }catch(e){} $("apiMsg").textContent = $("apiKey").value.trim() ? "Saved on this device." : "Key removed."; $("askNote").textContent = ""; };
  $("askNote").textContent = SAMPLE ? "" : apiKey() ? "Using your saved API key." : "Outside the Claude app, Ask needs your Anthropic API key (below). Everything else works without it.";
  draw();
};
(function hook(tries){
  if(window.claude && typeof window.claude.use === "function"){ window.claude.use("sample").then(function(s){ SAMPLE = s || null; if(s && $("askNote")) $("askNote").textContent = ""; }).catch(function(){}); }
  else if(tries < 40) setTimeout(function(){ hook(tries + 1); }, 250);
})(0);

/* =================== CHARTS + CARD KEYS =================== */
function chartGrid(el, keys){
  el.innerHTML = "<div class='card row'><input type='search' class='cq' placeholder='" + (keys ? "Filter card keys" : "Filter charts, e.g. AP hit, terrain, bail out, 6.5.4") + "' style='flex:1;min-width:200px'><span class='small muted cnote'></span></div><div class='cgw'></div>";
  function card(c){ return "<div class='ccard' data-c='" + c.id + "'><img loading='lazy' src='charts/" + c.id + ".webp' alt='" + esc(c.t) + "'><div>" + esc(c.t) + "<small>" + (c.r.length && !keys ? "[" + c.r.join("] [") + "]" : "") + "</small></div></div>"; }
  function draw(){ var q = el.querySelector(".cq").value.trim().toLowerCase(), f = CH.filter(function(c){ return c.s === GAME && !!c.key === keys && (!q || (c.t + " " + c.id + " " + c.r.join(" ")).toLowerCase().indexOf(q) >= 0); });
    el.querySelector(".cnote").innerHTML = keys ? (GAME === "PZ" ? "Panzer Vehicle &amp; Leg Data Card Key: how to read the data cards " + refA("1.6") : "MBT Data Card Keys 1-4: how to read the data cards " + refA("1.6")) :
      (GAME === "PZ" ? "Panzer Consolidated Charts &amp; Tables, revised February 2026. <a class='cref' data-page='pct-1'>Full page scans</a>" : "MBT Game Cards A and B plus the Combat Effects Summary.");
    el.querySelector(".cgw").innerHTML = f.length ? "<div class='cgrid'>" + f.map(card).join("") + "</div>" : "<p class='muted'>Nothing matches.</p>"; }
  el.querySelector(".cq").addEventListener("input", draw); draw(); MODEW.push(draw);
}
TABS.charts = function(el){ chartGrid(el, false); };
TABS.keys = function(el){ chartGrid(el, true); };

/* =================== ABOUT =================== */
TABS.about = function(el){
  el.innerHTML = "<div class='card'><h2>About</h2><p>A table-side helper for GMT's <b>Panzer</b> (WWII) and <b>MBT</b> (modern) tactical armor games by Jim Day. One desk, one switch at the top: the system picker swaps the rulebook, charts and card keys; the Basic / Advanced / Optional / Solitaire boxes decide which rules are in play. Rules switched off are greyed out in the library, dropped from search and the turn tracker, and Ask ignores them.</p>" +
    "<p><b>Sources (newest editions in the folder):</b> Panzer Consolidated Rules, May 2025; Panzer Consolidated Charts, revised February 2026; Panzer Solitaire Rules; Panzer Vehicle &amp; Leg Data Card Key. MBT Basic Game Rules, Living Document 8 Aug 2017; MBT Advanced Game Rules, 2nd Edition Living 2024; MBT Game Cards A and B; MBT Combat Effects Summary; MBT Data Card Keys 1-4. Playbooks and scenario books (BAOR, FRG, CMBG, MBT Playbook, Plug the Gap) aren't loaded. If the app and the book disagree, the book wins.</p>" +
    "<h3>Install it</h3><ul><li><b>iPad / iPhone:</b> open in Safari, tap Share, then <i>Add to Home Screen</i>.</li><li><b>Android:</b> open in Chrome, menu, <i>Install app</i>.</li><li><b>Windows:</b> open in Edge or Chrome and click the install icon in the address bar.</li></ul>" +
    "<p>Once installed it works offline and picks up new versions by itself. <button class='btn sm' id='offline'>Download every page scan for offline now</button> <span id='offMsg' class='small muted'></span></p>" +
    "<h3>Theme</h3><div class='row'><button class='btn sm' data-theme='auto'>Match device</button><button class='btn sm' data-theme='light'>Light</button><button class='btn sm' data-theme='dark'>Dark</button></div>" +
    "<p class='small muted' style='margin-top:14px'>Rules and charts © GMT Games; Panzer and MBT designed by James M. Day. This is an unofficial player tool. Version " + VERSION + ".</p></div>";
  el.addEventListener("click", function(e){
    var t = e.target.closest("[data-theme]"); if(t){ var v = t.dataset.theme; if(v === "auto") D.documentElement.removeAttribute("data-theme"); else D.documentElement.setAttribute("data-theme", v); store.set("theme", v); }
    if(e.target.id === "offline"){ var files = CH.map(function(c){ return "charts/" + c.id + ".webp"; });
      Object.keys(PGMAX).forEach(function(k){ for(var i = 1; i <= PGMAX[k]; i++) files.push("pages/" + k + "-" + pad3(i) + ".webp"); });
      var n = 0; $("offMsg").textContent = "Fetching " + files.length + " files…";
      Promise.all(files.map(function(f){ return fetch(f).then(function(){ n++; $("offMsg").textContent = n + " of " + files.length; }, function(){}); })).then(function(){ $("offMsg").textContent = "Done: " + n + " of " + files.length + " files saved for offline use."; }); }
  });
};

/* ---------- boot ---------- */
(function(){ var t = store.get("theme", "auto"); if(t === "light" || t === "dark") D.documentElement.setAttribute("data-theme", t); })();
show(store.get("tab", "rules"));
if("serviceWorker" in navigator && location.protocol !== "file:"){ window.addEventListener("load", function(){ navigator.serviceWorker.register("sw.js").then(function(r){ try{ r.update(); }catch(e){} }).catch(function(){}); });
  var hadSW = !!navigator.serviceWorker.controller, reloaded = false;
  navigator.serviceWorker.addEventListener("controllerchange", function(){ if(hadSW && !reloaded){ reloaded = true; location.reload(); } }); }
window.PMApp = {openRule: openRule, openChart: openChart, show: show};
})();
