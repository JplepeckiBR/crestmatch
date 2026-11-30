"""Run: python tests/e2e/flow.py  -> screenshots in /tmp/shots"""
import pathlib, sys
from playwright.sync_api import sync_playwright
page_url = (pathlib.Path(__file__).resolve().parents[2] / "index.html").as_uri()
out = pathlib.Path("/tmp/shots"); out.mkdir(exist_ok=True)
errs = []
with sync_playwright() as p:
    b = p.chromium.launch()
    for name, vp in [("desk", {"width": 1366, "height": 860}), ("phone", {"width": 390, "height": 844})]:
        pg = b.new_page(viewport=vp)
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.on("console", lambda m: m.type == "error" and errs.append(m.text))
        pg.goto(page_url); pg.evaluate("localStorage.clear()"); pg.reload()
        pg.screenshot(path=out / f"{name}-1-deck.png")
        # set a goal + filter
        if name == "desk":
            pg.select_option("select[data-k=cs]", "S+")
            pg.click("button[data-act=trait][data-k=Tricolor]")
            pg.screenshot(path=out / f"{name}-2-goal.png")
            pg.click("button[data-act=trait][data-k=Tricolor]"); pg.click("button[data-act=trait][data-k=Tricolor]")
        # drag-swipe right
        box = pg.locator("#deck .card").last.bounding_box()
        pg.mouse.move(box["x"] + box["width"]/2, box["y"] + 200); pg.mouse.down()
        pg.mouse.move(box["x"] + box["width"]/2 + 220, box["y"] + 210, steps=8); pg.mouse.up()
        pg.wait_for_timeout(400)
        for _ in range(4):
            pg.keyboard.press("ArrowRight"); pg.wait_for_timeout(350)
        pg.keyboard.press("ArrowLeft"); pg.wait_for_timeout(350)
        pg.keyboard.press("ArrowUp"); pg.wait_for_timeout(300)
        pg.screenshot(path=out / f"{name}-3-modal.png")
        pg.keyboard.press("Escape")
        pg.wait_for_timeout(9000)
        pg.screenshot(path=out / f"{name}-4-after.png")
        pg.click("button[data-act=view][data-k=browse]"); pg.screenshot(path=out / f"{name}-5-browse.png", full_page=False)
        pg.click("button[data-act=view][data-k=requests]"); pg.screenshot(path=out / f"{name}-6-requests.png")
        pg.click("button[data-act=view][data-k=shortlist]"); pg.screenshot(path=out / f"{name}-7-short.png")
        pg.locator("button[data-act=choose]").first.click(); pg.screenshot(path=out / f"{name}-8-choose.png")
        pg.click(".scrim [data-act=confirm]"); pg.screenshot(path=out / f"{name}-9-chosen.png")
        pg.click("button[data-act=view][data-k=mine]"); pg.screenshot(path=out / f"{name}-10-mine.png")
        if name == "phone":
            pg.click("button[data-act=view][data-k=swipe]"); pg.click("button[data-act=openf]"); pg.wait_for_timeout(400)
            pg.screenshot(path=out / f"{name}-11-filters.png")
    b.close()
print("errors:", errs or "none"); sys.exit(1 if errs else 0)
