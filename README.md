# Panzer & MBT Rules Assistant

Unofficial table-side helper for GMT Games' **Panzer** (Consolidated Rules May 2025, Charts Feb 2026, Solitaire) and **MBT** (Basic Living 2017, Advanced 2nd Ed Living 2024).
System switch, Basic / Advanced / Optional / Solitaire rule filters (search and Ask skip what's off), sequence of play tracker, AP hit roller,
chart snips, data card keys, searchable rules with continuous page scans, and Ask. Works offline once installed.

Site files live at the repo root (GitHub Pages: main, /). Rebuild: `tools/build_rules.py SRC data/rules.js`, `tools/build_images.py SRC`, then `tools/assemble.py` (concatenates tools/src/p*.js into app.js and regenerates sw.js).
