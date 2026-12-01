"""Run: python tests/e2e/flow.py  -> screenshots in /tmp/shots"""
import pathlib, sys
from playwright.sync_api import sync_playwright
here = pathlib.Path(__file__).resolve().parent
page_url = (here.parents[1] / "index.html").as_uri()
photo = str(here / "test_photo.jpg")
out = pathlib.Path("/tmp/shots"); out.mkdir(exist_ok=True)
errs = []
def shot(pg, n): pg.screenshot(path=out / f"{n}.png")
with sync_playwright() as p:
    b = p.chromium.launch()
    for name, vp in [("desk", {"width": 1366, "height": 860}), ("phone", {"width": 390, "height": 844})]:
        pg = b.new_page(viewport=vp)
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.on("console", lambda m: m.type == "error" and errs.append(m.text))
        pg.goto(page_url); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(200)
        shot(pg, f"{name}-00-onboarding")
        if name == "desk":   # skip path: demo geckos
            pg.click(".onb [data-act=close]")
        else:                # add-your-gecko path
            pg.fill("#ob-name", "Test Female"); pg.select_option("#ob-sex", "F"); pg.fill("#ob-w", "45")
            pg.select_option("[data-ob=lw]", "L+"); pg.select_option("[data-ob=ax]", "h66")
            pg.set_input_files("#ob-ph", photo); pg.wait_for_timeout(500)
            pg.click("#ob-go"); pg.wait_for_timeout(300)
            assert "Test Female" in pg.inner_text("#top"), "new gecko not selected"
            assert pg.locator(".blockbar").count() == 1, "Lilly White female should hide Lilly males"
        # flip photo by tapping right edge of the card
        box = pg.locator("#deck .card").last.bounding_box()
        pg.mouse.click(box["x"] + box["width"] * .9, box["y"] + 150); pg.wait_for_timeout(250)
        shot(pg, f"{name}-01-deck-photo2")
        # open profile by tapping the middle
        pg.mouse.click(box["x"] + box["width"] / 2, box["y"] + 150); pg.wait_for_timeout(300)
        shot(pg, f"{name}-02-profile")
        pg.click(".prof [data-p=tab][data-t=lineage]"); shot(pg, f"{name}-03-lineage")
        pg.click(".prof .tn[data-node=sd]"); pg.wait_for_timeout(150); shot(pg, f"{name}-04-lineage-node")
        pg.click(".prof .tn[data-node=o0]"); pg.wait_for_timeout(150); shot(pg, f"{name}-04b-offspring")
        pg.click(".prof [data-p=tab][data-t=health]"); shot(pg, f"{name}-05-health")
        pg.keyboard.press("Escape")
        for _ in range(6):
            pg.keyboard.press("ArrowRight"); pg.wait_for_timeout(330)
        pg.wait_for_timeout(9000); shot(pg, f"{name}-06-after")
        pg.click("button[data-act=view][data-k=browse]"); shot(pg, f"{name}-07-browse")
        pg.click("button[data-act=view][data-k=requests]"); shot(pg, f"{name}-08-requests")
        pg.click("button[data-act=view][data-k=shortlist]"); shot(pg, f"{name}-09-short")
        if pg.locator("button[data-act=choose]").count():
            pg.locator("button[data-act=choose]").first.click(); shot(pg, f"{name}-10-choose")
            for c in pg.locator(".scrim .ck").all(): c.check()
            pg.click(".scrim [data-act=confirm]"); shot(pg, f"{name}-11-chosen")
            lead = pg.inner_text(".done .lead")
            assert "undefined" not in lead and ("Pick of clutch" in lead or "Loan / lease" in lead), f"chosen terms missing: {lead!r}"
        # my geckos: photos, lineage, health
        pg.click("button[data-act=view][data-k=mine]"); shot(pg, f"{name}-12-mine")
        pg.locator("[data-act=mprof][data-t=overview].chip").first.click()
        pg.set_input_files(".prof input[data-p=upload]", [photo, photo]); pg.wait_for_timeout(600); shot(pg, f"{name}-13-myphotos")
        pg.click(".prof [data-p=tab][data-t=lineage]"); pg.click(".prof .tn[data-node=s]"); pg.wait_for_timeout(100)
        pg.fill(".prof [data-nf=name]", "Obsidian Sr."); pg.press(".prof [data-nf=name]", "Tab"); pg.wait_for_timeout(150)
        pg.set_input_files(".prof input[data-p=nupload]", photo); pg.wait_for_timeout(600); shot(pg, f"{name}-14-mylineage")
        pg.click(".prof [data-p=tab][data-t=health]")
        pg.click(".prof [data-p=addfec]"); pg.wait_for_timeout(150); shot(pg, f"{name}-15-myhealth")
        pg.keyboard.press("Escape")
    b.close()
print("errors:", errs or "none"); sys.exit(1 if errs else 0)
