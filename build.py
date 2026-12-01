"""Inline src/* into one self-contained index.html."""
import re, pathlib
root = pathlib.Path(__file__).parent / "src"
strip = lambda s: re.sub(r"^if\(typeof module.*$", "", s, flags=re.M)
js = "const PHOTO_SET = " + (root / "photos.json").read_text(encoding="utf-8") + ";\nconst LIN_PHOTOS = " + (root / "lineage_photos.json").read_text(encoding="utf-8") + ";\n" + "\n".join(strip((root / f).read_text(encoding="utf-8")) for f in ["engine.js", "data.js", "gecko.js", "match.js", "lineage.js", "profile.js", "app.js"])
ui = (root / "ui.html").read_text(encoding="utf-8")
out = ui.replace("/*CSS*/", (root / "style.css").read_text(encoding="utf-8")).replace("/*JS*/", js)
(root.parent / "index.html").write_text(out, encoding="utf-8")
print("built index.html", len(out)//1024, "KB")
