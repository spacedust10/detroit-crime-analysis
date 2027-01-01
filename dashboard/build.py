"""Puts the page into one file. Usage: python3 build.py  (reads the files next to it, writes docs/index.html)"""
from pathlib import Path
here = Path(__file__).parent; read = lambda f: (here / f).read_text(encoding="utf8")
page = read("page.html")
for mark, text in (("DATA", "const D = " + read("data.json").replace("</", "<\\/") + ";"), ("CHARTS", read("charts.js")), ("STAGE", read("stage.js")), ("SOLIDS", read("solids.js")), ("LIGHTS", read("lights.js")), ("NOTES", read("notes.js")), ("FIGURES", read("figures.js")), ("APP", read("app.js"))):
    assert page.count(f"/*{mark}*/") == 1; page = page.replace(f"/*{mark}*/", text)
(here.parent / "docs/index.html").write_text(page, encoding="utf8"); print("docs/index.html", len(page) // 1000, "kB")
