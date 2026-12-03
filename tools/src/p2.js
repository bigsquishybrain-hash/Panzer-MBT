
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
