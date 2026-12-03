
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
    "<details class='card' id='optBox'><summary><b>Individual optional rules</b> <span class='small muted' id='optN'></span></summary><p class='small muted'>With Optional ticked at the top, every 7.x rule is in play unless you untick it here. Unticked ones are greyed out and Ask ignores them.</p><div class='row' style='margin-bottom:6px'><button class='btn sm' id='optAll'>All on</button><button class='btn sm' id='optNone'>All off</button></div><div class='optgrid' id='optG'></div></details>" +
    "<div class='card' id='rtree'></div>";
  function drawTree(){
    var bk = GAME === "PZ" ? "<a class='cref' data-page='pz-6'>Rulebook scans</a> <a class='cref' data-page='pzs-1'>Solitaire scans</a>" : "<a class='cref' data-page='mbb-1'>Basic book scans</a> <a class='cref' data-page='mba-1'>Advanced book scans</a>";
    $("rtree").innerHTML = "<h2>" + esc(GB[GAME][2]) + " " + bk + "</h2><p class='small muted'>" + (GAME === "PZ" ? "Basic Game = 1-4, Advanced Game = 5-6, Optional Rules = 7, Solitaire = 10. The May 2025 consolidated book covers Panzer, the Expansions and Panzer North Africa." : "Basic Game = 1-4 (Basic book), Advanced Game = 5-6 and Optional Rules = 7 (Advanced book, 2nd edition 2024). No MBT solitaire rules in the source folder.") + " Greyed-out rules are switched off at the top: search and Ask skip them.</p>" +
      treeHtml(R.filter(function(s){ return s.n.indexOf(".") < 0; }));
    $("rWhich").textContent = "Searching: " + gameText() + " · " + lvText();
    drawOpt();
  }
  function drawOpt(){
    var L = R.filter(function(s){ return /^7\.\d+$/.test(s.n); }), off = OFFOPT[GAME];
    $("optG").innerHTML = L.map(function(s){ return "<label class='chk small" + (LV.O ? "" : " dis") + "'><input type='checkbox' data-opt='" + s.n + "'" + (off[s.n] ? "" : " checked") + (LV.O ? "" : " disabled") + "> " + s.n + " " + esc(s.t) + "</label>"; }).join("");
    $("optN").textContent = LV.O ? L.filter(function(s){ return !off[s.n]; }).length + " of " + L.length + " on" : "Optional is switched off at the top";
  }
  $("optG").addEventListener("change", function(e){ var k = e.target.dataset.opt; if(k){ if(e.target.checked) delete OFFOPT[GAME][k]; else OFFOPT[GAME][k] = 1; modeChanged(); } });
  $("optAll").onclick = function(){ OFFOPT[GAME] = {}; modeChanged(); };
  $("optNone").onclick = function(){ R.forEach(function(s){ if(/^7\.\d+$/.test(s.n)) OFFOPT[GAME][s.n] = 1; }); modeChanged(); };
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
