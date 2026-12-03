
/* =================== TURN: Sequence of Play (Game Card SoP; Panzer p.9 of the Consolidated Charts, MBT Game Card B) =================== */
/* step: [text, refs, level]  level B = Basic Game step, A = Advanced Game only, O = Optional rule */
var SOPD = {
  PZ: [
    ["Spotting Phase", ["4.1", "6.1"], "B", []],
    ["Command Phase", ["4.2", "6.2"], "B", [["Determine Available Commands Step", ["6.2.1"], "A"], ["Place Commands Step", ["4.2.1", "6.2.1.1.3"], "B"]]],
    ["Initiative Phase", ["4.3", "6.3", "7.42"], "B", [["Winner determines First or Second Player for the turn. Force Grade modifiers (Advanced): Elite +40, Veteran +20, Seasoned 0, Regulars -20, Green -40. Staggered Initiative is optional 7.42.", ["4.3.1", "6.3.1"], "B", "init"]]],
    ["1st Air Phase", ["6.4"], "A", []],
    ["Combat Phase", ["4.4", "6.5"], "B", [["Indirect Fire Combat Step: First Player, then Second Player", ["6.5.1"], "A"], ["Direct Fire Combat Step: First Player, then Second Player", ["4.4.1", "6.5.2", "6.5.4"], "B"], ["Overwatch Fire", ["4.4.2", "6.5.3"], "B"]]],
    ["Movement Phase", ["4.5", "6.6"], "B", [["Close Assault / Hand-to-Hand Combat Step: First Player, then Second Player", ["6.6.1"], "A"], ["Movement (and Overrun Combat) Step: Second Player, then First Player", ["4.5", "6.6.10"], "B"]]],
    ["2nd Air Phase", ["6.7"], "A", []],
    ["Adjustment Phase", ["4.6", "6.8"], "B", [["Pivot Step", ["6.8.1"], "A"], ["Adjust Turret Step", ["7.8"], "O"], ["Adjust Full Cover Step", ["6.8.2"], "A"], ["Adjust/Remove Suppression Step", ["6.8.3"], "A"], ["Adjust/Remove Morale Counters Step", ["7.1"], "O"], ["Adjust/Remove Counters Step", ["4.6.1", "6.8.4"], "B"], ["End Turn Step", ["4.6.2"], "B"]]]
  ],
  MBT: [
    ["Spotting Phase", ["4.1", "6.1"], "B", []],
    ["Command Phase", ["4.2", "6.2"], "B", [["Disrupted Communications Step", ["7.42"], "O"], ["Determine Available Commands Step", ["6.2.1", "7.43"], "A"], ["Place Commands Step", ["4.2.1", "6.2.1.1.3"], "B"]]],
    ["Initiative Phase", ["4.3", "6.3", "7.5", "7.43"], "B", [["Winner determines First or Second Player for the turn. Force Grade modifiers (Advanced): Elite +40, Veteran +20, Seasoned 0, Regulars -20, Green -40, Raw -60.", ["4.3.1", "6.3.1"], "B", "init"]]],
    ["1st Air Phase", ["6.4"], "A", []],
    ["Combat Phase", ["4.4", "6.5"], "B", [["Indirect Fire Combat Step: First Player, then Second Player", ["6.5.1"], "A"], ["Direct Fire Combat Step: First Player, then Second Player", ["4.4.1", "6.5.2", "6.5.4"], "B"], ["Overwatch Fire", ["4.4.2", "6.5.3"], "B"]]],
    ["Movement Phase", ["4.5", "6.6"], "B", [["Close Assault / Hand-to-Hand Combat Step: First Player, then Second Player", ["6.6.1"], "A"], ["Movement (and Overrun Combat) Step: Second Player, then First Player", ["4.5", "6.6.10"], "B"]]],
    ["2nd Air Phase", ["6.7"], "A", []],
    ["Adjustment Phase", ["4.6", "6.8"], "B", [["Pivot Step", ["6.8.1"], "A"], ["Adjust Turret & Visualization Step", ["6.8.2", "7.8", "6.7.8.1.1", "7.36.4", "7.46"], "A"], ["Adjust Full Cover Step", ["6.8.3"], "A"], ["Adjust/Remove Suppressions Step", ["6.8.4"], "A"], ["Adjust/Remove Morale Counters Step", ["6.8.5"], "A"], ["Adjust/Remove Counters Step", ["4.6.1", "6.8.6"], "B"], ["End Turn Step", ["4.6.2"], "B"]]]
  ]
};
function lvOK(l){ return !!LV[l]; }
function lvPill(l){ return l === "A" ? "<span class='pill who'>Advanced</span>" : l === "O" ? "<span class='pill opt who'>Optional</span>" : ""; }
TABS.turn = function(el){
  var st = store.get("turn", {gt: 1, done: {}, init: null});
  function save(){ store.set("turn", st); }
  function draw(){
    var P = SOPD[GAME], dk = GAME + ":" + st.gt, done = st.done[dk] || [];
    var h = "<div class='card row'><b>Turn</b><button class='btn sm' id='tPrev'>&minus;</button><span class='big' style='min-width:2.2em;text-align:center'>" + st.gt + "</span><button class='btn sm' id='tNext'>+</button>" +
      "<button class='btn sm' id='tClr'>Clear ticks</button><span class='small muted'>" + esc(gameText()) + " · " + esc(lvText()) + ". Steps for rule levels you switched off are hidden.</span>" +
      " " + CH.filter(function(c){ return c.s === GAME && /Sequence of Play/.test(c.t); }).map(function(c){ return chartA(c.id, "SoP card"); }).join("") + "</div>";
    P.forEach(function(ph, pi){
      if(!lvOK(ph[2])) return;
      var key = pi + "", ck = done.indexOf(key) >= 0;
      h += "<div class='card'><h2><label class='chk' style='font-size:1rem'><input type='checkbox' data-k='" + key + "'" + (ck ? " checked" : "") + "> " + (pi + 1) + ". " + esc(ph[0]) + "</label> " + lvPill(ph[2]) + " " + refs(ph[1].filter(function(n){ return inPlay(n) || !BYN[n]; })) + "</h2>";
      var steps = ph[3].filter(function(x){ return lvOK(x[2]); });
      if(steps.length){ h += "<ul class='steps'>";
        ph[3].forEach(function(x, si){ if(!lvOK(x[2])) return; var k2 = pi + "." + si, c2 = done.indexOf(k2) >= 0;
          h += "<li class='" + (c2 ? "chk" : "") + "'><input type='checkbox' data-k='" + k2 + "'" + (c2 ? " checked" : "") + " aria-label='done'><div><div class='st'>" + lvPill(x[2]) + esc(x[0]) + "</div><div class='tools'>" + refs(x[1]) +
            (x[3] === "init" ? " <button class='btn sm' data-init='1'>Roll initiative</button> <span>" + (st.init ? esc(st.init) : "") + "</span>" : "") + "</div></div></li>"; });
        h += "</ul>"; }
      h += "</div>";
    });
    el.innerHTML = h;
  }
  el.addEventListener("change", function(e){ var k = e.target.dataset.k; if(k == null) return; var dk = GAME + ":" + st.gt, d = st.done[dk] = st.done[dk] || [], i = d.indexOf(k); if(e.target.checked && i < 0) d.push(k); if(!e.target.checked && i >= 0) d.splice(i, 1); save(); draw(); });
  el.addEventListener("click", function(e){
    var id = e.target.id;
    if(id === "tPrev"){ st.gt = Math.max(1, st.gt - 1); save(); draw(); }
    if(id === "tNext"){ st.gt++; save(); draw(); }
    if(id === "tClr"){ st.done[GAME + ":" + st.gt] = []; save(); draw(); }
    if(e.target.dataset.init){ var a = d100(), b = d100(); st.init = "Side A " + a + " vs Side B " + b + " (add Force Grade mods" + (LV.A ? "" : ", Advanced only") + "): " + (a === b ? "tie, roll again" : (a > b ? "A" : "B") + " higher"); logRoll("Initiative (100)", a + " / " + b); save(); draw(); }
  });
  draw(); MODEW.push(draw);
};
