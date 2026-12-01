from playwright.sync_api import sync_playwright
CSS = """*{box-sizing:border-box;margin:0}body{width:432px;height:768px;background:#1c1a16;color:#f3efe6;font-family:Inter,system-ui,sans-serif;
display:flex;flex-direction:column;justify-content:center;padding:0 34px;-webkit-font-smoothing:antialiased}
.logo{width:64px;height:64px;border-radius:18px;background:#c8542b;display:grid;place-items:center;font-size:36px;margin-bottom:22px}
h1{font-size:50px;font-weight:850;letter-spacing:-.035em;line-height:1}
.sub{font-size:21px;font-weight:650;margin-top:12px;color:#f3cf86;line-height:1.25}
ul{list-style:none;padding:0;margin-top:26px;display:flex;flex-direction:column;gap:9px}
li{font-size:16px;font-weight:600;color:#d9d1c2;display:flex;gap:10px;align-items:center}
li::before{content:"";width:7px;height:7px;border-radius:50%;background:#c8542b;flex:none}
.url{margin-top:26px;font-size:19px;font-weight:800;background:#f3efe6;color:#1c1a16;border-radius:12px;padding:12px 14px;letter-spacing:-.01em}
.fine{margin-top:22px;font-size:12.5px;line-height:1.5;color:#9a9283}
.by{position:absolute;bottom:34px;left:34px;font-size:14px;font-weight:700;color:#9a9283}"""
INTRO = f"""<style>{CSS}</style><div class="logo">🦎</div><h1>CrestMatch</h1>
<div class="sub">Tinder for crested gecko breeding pairs</div>
<ul><li>Genetic filters first, swipe on looks</li><li>Lethal pairings blocked automatically</li><li>Health records, diet and family trees</li></ul>
<div class="by">Built by @PekiMakes</div>"""
OUTRO = f"""<style>{CSS}</style><div class="logo">🦎</div><h1>Try it</h1>
<div class="url">jplepeckibr.github.io/crestmatch</div>
<div class="sub" style="font-size:18px;margin-top:20px">Works on any phone or laptop. Nothing to install.</div>
<div class="fine">Demo: listings, breeders and health records are fictional. The genetics are real.<br>
Listing and family-tree photos: real captive crested geckos, CC-licensed via iNaturalist (credits in the app). Demo gecko photos: emilyhul, CC BY-NC.</div>
<div class="by">@PekiMakes</div>"""
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={"width":432,"height":768}, device_scale_factor=2.5)
    for name, html in [("intro", INTRO), ("outro", OUTRO)]:
        pg.set_content(html); pg.wait_for_timeout(300); pg.screenshot(path=f"cards/{name}.jpg", type="jpeg", quality=92)
    b.close()
