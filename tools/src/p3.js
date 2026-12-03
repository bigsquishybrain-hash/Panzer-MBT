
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
