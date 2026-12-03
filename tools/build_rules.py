#!/usr/bin/env python3
"""Extract Panzer + MBT rules text into data/rules.js.
usage: build_rules.py SRC_DIR OUT_JS
Panzer: Consolidated Rules May 2025 (1-4 Basic, 5-6 Advanced, 7 Optional) + Solitaire Rules (10).
MBT: Basic Game Rules Living 8-8-17 (1-4) + Advanced Game Rules 2nd Ed Living 2024 (5-6 Advanced, 7 Optional).
All books two columns, letter size. Headings = a line in a bold sans font that starts with a case number."""
import sys, re, json, os, glob
import pdfplumber
SRC, OUT = sys.argv[1], sys.argv[2]
def F(pat): return glob.glob(os.path.join(SRC, pat))[0]
HEAD = re.compile(r"^(\d{1,2}(?:\.\d{1,2}){1,5})\s+(.*)$")
def hb(f): return ("Arial-Bold" in f or "Helvetica" in f) and "Bold" in f
def clean(s): return s.replace("ﬁ", "fi").replace("ﬂ", "fl").replace("ﬀ", "ff").replace("ﬃ", "ffi").replace("ﬄ", "ffl").replace("­", "").replace("‑", "-")
def lines_of(page, box, top, bot):
    out = []
    for ln in page.crop(box).extract_text_lines(return_chars=True, x_tolerance=1.5, y_tolerance=2.5):
        t = clean(ln["text"]).strip()
        if not t or ln["top"] < top or ln["top"] > bot: continue
        cs = [c for c in ln["chars"] if c["text"].strip()]
        f = cs[0]["fontname"] if cs else ""
        out.append({"t": t, "x": ln["x0"], "top": ln["top"], "bot": ln["bottom"], "b": hb(f), "sz": round(cs[0]["size"], 1) if cs else 10})
    return out
def cat(n):
    top = int(n.split(".")[0])
    return "B" if top <= 4 else "A" if top <= 6 else "O" if top == 7 else "S" if top == 10 else "B"
def run(path, book, top, bot, skip=(), first=1):
    pdf = pdfplumber.open(path); secs = []; cur = None; seen = set(); buf = ""; last = None; pend_title = False
    for pno, page in enumerate(pdf.pages, 1):
        if pno < first or pno in skip: continue
        W, H = page.width, page.height
        hdr = " ".join((page.extract_text() or "").split("\n")[:2])
        if re.search(r"Glossary|Index|Terrain Key|Credits", hdr): break
        allL = []
        for box in [(0, 0, W / 2, H), (W / 2, 0, W, H)]: allL += lines_of(page, box, top, H - bot)
        for l in allL: l["pg"] = pno
        allL = [l for l in allL if not re.search(r"\.{5,}", l["t"])]
        if pno == first: buf, last, pend_title = "", None, False
        def flush():
            nonlocal buf
            if buf and cur is not None: cur["x"].append(buf.strip())
            buf = ""
        for l in allL:
            t = l["t"]
            if re.match(r"^(\d{1,3}|©.*|.*GMT Games, LLC.*|T Games, LLC)$", t): continue
            m = HEAD.match(t)
            if m and l["b"] and l["sz"] >= 8.4 and m.group(1) not in seen:
                n = m.group(1)
                if n.endswith(".0"): n = n[:-2]
                if n in seen: pass
                else:
                    flush(); seen.add(m.group(1)); seen.add(n)
                    cur = {"n": n, "t": m.group(2).strip(), "b": book, "p": pno, "c": cat(n), "x": []}
                    secs.append(cur); last = l; pend_title = True; continue
            if re.match(r"^Credits\s*[–-]", t): flush(); cur = None; continue
            if cur is None: continue
            if pend_title and l["b"] and last is not None and abs(l["sz"] - last["sz"]) < .2 and 0 <= l["top"] - last["bot"] < 6 and not HEAD.match(t):
                cur["t"] = (cur["t"] + " " + t).strip(); last = l; continue
            pend_title = False
            brk = False
            if last is not None:
                gap = l["top"] - last["bot"]
                if gap < -20 or l.get("pg") != last.get("pg"): brk = not re.search(r"[a-z,;\-–(]$", buf)
                elif gap > 4: brk = True
                elif re.match(r"^(•|▶|[a-z]\)|\d{1,2}\)|Example|EXAMPLE|Design Note|Designer|Player Note|Play Note|Note:|NOTE:|Exception|Important)", t): brk = True
            if brk: flush()
            if buf.endswith("-") and not buf.endswith(" -") and t[:1].islower(): buf = buf[:-1] + t
            else: buf = (buf + " " + t).strip()
            last = l
    flush()
    for s in secs:
        s["t"] = re.sub(r"\s+", " ", s["t"]).strip(" .:")
        if s["t"].isupper(): s["t"] = s["t"].title()
    return secs
PZ = run(F("Panzer_CONSOLIDATED_RULES_*.pdf"), "pz", 38, 48, first=6)
PZ += run(F("Panzer Solitaire Rules.pdf"), "pzs", 38, 48)
MB = run(F("MBTBasicGameRules_*.pdf"), "mbb", 38, 48)
MB += run(F("MBT+AdvGameRules*.pdf"), "mba", 38, 48)
open(OUT, "w").write("window.PM_RULES=" + json.dumps({"PZ": PZ, "MBT": MB}, ensure_ascii=False, separators=(",", ":")) + ";\n")
for k, L in (("PZ", PZ), ("MBT", MB)):
    tops = [s["n"] for s in L if "." not in s["n"]]
    print(k, len(L), "sections", sum(len(" ".join(s["x"])) for s in L) // 1024, "KB; tops:", " ".join(tops), {c: sum(1 for s in L if s["c"] == c) for c in "BAOS"})
