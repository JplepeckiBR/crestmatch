"""Screen-fit check. Run: python tests/e2e/fit.py   (exit 1 on any failure)

For every phone/tablet/desktop size and every view, the page must:
  1. never be wider than the screen (no sideways scrolling, no iOS zoom-out),
  2. use 16px+ text in every visible input/select (iOS Safari zooms in on smaller ones and stays zoomed),
  3. keep the swipe buttons on screen on the Discover tab,
  4. stay readable in dark mode: no form control whose text colour equals its background.
"""
import pathlib, sys
from playwright.sync_api import sync_playwright

URL = (pathlib.Path(__file__).resolve().parents[2] / "index.html").as_uri()
SIZES = [(320, 568), (375, 667), (390, 844), (430, 932), (768, 1024), (1366, 860)]
CHECK = """(W) => ({ wide: Math.max(document.documentElement.scrollWidth, innerWidth) - W,  // phones widen innerWidth itself when content overflows
  small: [...document.querySelectorAll('input,select,textarea')].filter(e => e.offsetParent && parseFloat(getComputedStyle(e).fontSize) < 16).length })"""
fails = []
with sync_playwright() as p:
    b = p.chromium.launch()
    for w, h in SIZES:
        phone = w < 860
        ctx = b.new_context(viewport={"width": w, "height": h}, is_mobile=phone, has_touch=phone, device_scale_factor=2)
        pg = ctx.new_page(); pg.goto(URL); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(300)
        def check(where):
            r = pg.evaluate(CHECK, w)
            if r["wide"] > 0: fails.append(f"{w}x{h} {where}: page is {r['wide']}px wider than the screen")
            if phone and r["small"]: fails.append(f"{w}x{h} {where}: {r['small']} inputs under 16px (iOS auto-zoom)")
        check("first-run setup")
        pg.click(".onb [data-act=close]"); pg.wait_for_timeout(200)
        check("discover")
        btn = pg.evaluate("() => document.querySelector('.actions').getBoundingClientRect().bottom")
        if btn > h: fails.append(f"{w}x{h} discover: swipe buttons {int(btn - h)}px below the screen")
        for v in ["browse", "requests", "shortlist", "mine"]:
            pg.click(f"button[data-act=view][data-k={v}]"); pg.wait_for_timeout(120); check(v)
        pg.click("button[data-act=view][data-k=swipe]")
        if phone:
            pg.click("button[data-act=openf]"); pg.wait_for_timeout(300); check("filters drawer"); pg.mouse.click(4, h - 4); pg.wait_for_timeout(300)
        pg.locator("#deck .card").last.locator("[data-act=info]").click(); pg.wait_for_timeout(250)
        for t in ["overview", "lineage", "health"]:
            pg.click(f".prof [data-p=tab][data-t={t}]"); pg.wait_for_timeout(120); check(f"profile/{t}")
            if t == "lineage" and phone and w <= 600:
                inner = pg.evaluate("()=>{const b=document.querySelector('.prof .pb');return b.scrollWidth-b.clientWidth}")
                if inner > 0: fails.append(f"{w}x{h} family tree: {inner}px of sideways scrolling inside the profile")
        ctx.close()
    b.close()
# 4. dark mode (OS / Claude viewer): native controls must not go white-on-white
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={"width": 1366, "height": 860}, color_scheme="dark")
    pg.goto(URL); pg.evaluate("document.documentElement.setAttribute('data-theme','dark'); document.documentElement.style.colorScheme='dark'")  # what the Claude viewer / OS dark mode does
    same = pg.evaluate("""() => [...document.querySelectorAll('select,input,textarea,option')].filter(e => {
        const c = getComputedStyle(e), bg = c.backgroundColor;
        return bg !== 'rgba(0, 0, 0, 0)' && c.color === bg; }).length""")
    if same: fails.append(f"dark mode: {same} form controls have text the same colour as their background")
    b.close()
print("\n".join(fails) if fails else f"PASS screen fit at {len(SIZES)} sizes + dark-mode readability")
sys.exit(1 if fails else 0)
