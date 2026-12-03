#!/usr/bin/env python3
"""Chart snips, card keys and page scans. usage: build_images.py SRC_DIR
Crop boxes in tools/charts.json are on renders at the chart's dpi (pc: Panzer Consolidated Charts Feb 2026 @150; ma/mb: MBT Game Cards A/B @100; mce: MBT Combat Effects Summary).
Snips are re-rendered at 1.5x the box dpi for sharpness."""
import json, os, subprocess, sys, tempfile, glob
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
HERE = os.path.dirname(os.path.abspath(__file__)); APP = os.path.join(HERE, ".."); SRC = sys.argv[1]
def F(p): return glob.glob(os.path.join(SRC, p))[0]
tmp = tempfile.mkdtemp()
PDF = {"pc": F("Panzer_Consolidated_Charts_*.pdf"), "ma": F("MBT-Game-Card-A.pdf"), "mb": F("MBT-Game-Card-B.pdf"), "mce": F("MBT-Combats-Effects-Summary.pdf")}
UP = 1.5
cache = {}
def page(k, n, dpi):
    key = (k, n, dpi)
    if key not in cache:
        base = os.path.join(tmp, "%s_%d_%d" % (k, n, dpi))
        subprocess.run(["pdftoppm", "-r", str(dpi), "-f", str(n), "-l", str(n), "-png", "-singlefile", PDF[k], base], check=True)
        cache[key] = Image.open(base + ".png").convert("RGB")
    return cache[key]
for d in ("charts", "pages", "data"): os.makedirs(os.path.join(APP, d), exist_ok=True)
out = []
for c in json.load(open(os.path.join(HERE, "charts.json"))):
    dpi = round(c["dpi"] * UP); im = page(c["f"], c["p"], dpi)
    if c["b"]: im = im.crop(tuple(round(v * UP) for v in c["b"]))
    if im.width > 2400: im = im.resize((2400, round(im.height * 2400 / im.width)), Image.LANCZOS)
    im.save(os.path.join(APP, "charts", c["id"] + ".webp"), quality=84)
    out.append({"id": c["id"], "s": c["sys"], "t": c["t"], "r": c["r"], "w": im.width, "h": im.height})
# card keys: whole pages
KEYS = [("PZ", F("Vehicle_Leg_Data_Card_Key.pdf"), "Vehicle & Leg Data Card Key"), ] + [("MBT", F("MBT Data Card Keys_%d.pdf" % i), "Data Card Key %d" % i) for i in (1, 2, 3, 4)]
for sysk, f, t in KEYS:
    d = tempfile.mkdtemp(); subprocess.run(["pdftoppm", "-r", "200", "-png", f, os.path.join(d, "k")], check=True)
    fs = sorted(glob.glob(os.path.join(d, "k-*.png")))
    for j, g in enumerate(fs, 1):
        im = Image.open(g).convert("RGB")
        tt = t + (" (page %d)" % j if len(fs) > 1 else "")
        cid = ("pz" if sysk == "PZ" else "mbt") + "-key-" + tt.lower().replace("&", "").replace("(", "").replace(")", "").replace("  ", " ").replace(" ", "-")
        im.save(os.path.join(APP, "charts", cid + ".webp"), quality=84)
        out.append({"id": cid, "s": sysk, "t": tt, "r": ["1.5", "1.6"], "w": im.width, "h": im.height, "key": 1})
open(os.path.join(APP, "data", "charts.js"), "w").write("window.PM_CHARTS=" + json.dumps(out, separators=(",", ":")) + ";\n")
print(len(out), "charts/keys")
if "--nopages" in sys.argv: sys.exit()
BOOKS = [("pz", F("Panzer_CONSOLIDATED_RULES_*.pdf"), 110), ("pzs", F("Panzer Solitaire Rules.pdf"), 120), ("mbb", F("MBTBasicGameRules_*.pdf"), 120), ("mba", F("MBT+AdvGameRules*.pdf"), 120), ("pct", PDF["pc"], 130)]
meta = {}
for key, f, dpi in BOOKS:
    d = tempfile.mkdtemp()
    subprocess.run(["pdftoppm", "-r", str(dpi), "-png", f, os.path.join(d, key)], check=True)
    files = sorted(glob.glob(os.path.join(d, key + "-*.png")), key=lambda x: int(x.rsplit("-", 1)[1].split(".")[0]))
    W = 1100
    for i, g in enumerate(files, 1):
        im = Image.open(g).convert("RGB"); im = im.resize((W, round(im.height * W / im.width)), Image.LANCZOS)
        im.save(os.path.join(APP, "pages", "%s-%03d.webp" % (key, i)), quality=64); os.remove(g)
    meta[key] = {"n": len(files), "w": W, "h": im.height}
    print(key, len(files), im.size)
open(os.path.join(APP, "data", "books.js"), "w").write("window.PM_BOOKS=" + json.dumps(meta, separators=(",", ":")) + ";\n")
