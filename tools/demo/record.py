"""Record a phone-sized CrestMatch demo: onboarding with photos -> deck -> profile -> request -> choose.
Frames come from the CDP screencast (JPEG q92); captions are logged with wall-clock times for ffmpeg."""
import base64, json, pathlib, time
from playwright.sync_api import sync_playwright

APP = pathlib.Path("/home/claude/crestmatch/index.html").resolve().as_uri()
OUT = pathlib.Path("/home/claude/demo/frames"); OUT.mkdir(parents=True, exist_ok=True)
for f in OUT.glob("*"): f.unlink()
PHOTOS = ["/home/claude/inat/135049644_1.jpg", "/home/claude/inat/135049644_2.jpg"]   # emilyhul, CC BY-NC, iNaturalist
W, H, DPR = 432, 696, 2.5                       # 1080 x 1740 px app area (+180 px caption band = 1080x1920)

FINGER = """
(() => { const f = document.createElement('div'); f.id = 'fx';
  f.style.cssText = 'position:fixed;left:-60px;top:-60px;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;'+
   'background:rgba(255,255,255,.55);border:2.5px solid rgba(28,26,22,.75);box-shadow:0 2px 10px rgba(0,0,0,.3);'+
   'z-index:2147483647;pointer-events:none;transition:transform .12s, background .12s;';
  const put = e => { f.style.left = e.clientX + 'px'; f.style.top = e.clientY + 'px'; };
  addEventListener('mousemove', put, true);
  addEventListener('mousedown', e => { put(e); f.style.transform = 'scale(.78)'; f.style.background = 'rgba(200,84,43,.55)'; }, true);
  addEventListener('mouseup', () => { f.style.transform = ''; f.style.background = 'rgba(255,255,255,.55)'; }, true);
  const add = () => document.body ? document.body.appendChild(f) : setTimeout(add, 20); add(); })();
"""

frames, captions = [], []
def cap(text): captions.append((time.time(), text))

with sync_playwright() as p:
    b = p.chromium.launch(args=["--force-device-scale-factor=2.5"])
    ctx = b.new_context(viewport={"width": W, "height": H}, device_scale_factor=DPR, is_mobile=True, has_touch=True)
    ctx.add_init_script(FINGER)
    pg = ctx.new_page()
    pg.goto(APP); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(600)

    cdp = ctx.new_cdp_session(pg)
    def on_frame(ev):
        frames.append((ev["metadata"]["timestamp"], ev["data"]))
        try: cdp.send("Page.screencastFrameAck", {"sessionId": ev["sessionId"]})
        except Exception: pass
    cdp.on("Page.screencastFrame", on_frame)
    cdp.send("Page.startScreencast", {"format": "jpeg", "quality": 92, "maxWidth": int(W*DPR), "maxHeight": int(H*DPR), "everyNthFrame": 1})

    pos = [W/2, H*0.8]
    def move(x, y, steps=18):
        pg.mouse.move(x, y, steps=steps); pos[:] = [x, y]
    def center(sel):
        el = pg.locator(sel).first; el.scroll_into_view_if_needed(); bb = el.bounding_box()
        return bb["x"] + bb["width"]/2, bb["y"] + bb["height"]/2
    def tap(sel, wait=450):
        x, y = center(sel); move(x, y); pg.wait_for_timeout(120)
        pg.mouse.down(); pg.wait_for_timeout(90); pg.mouse.up(); pg.wait_for_timeout(wait)
    def type_in(sel, text):
        tap(sel, 150); pg.keyboard.type(text, delay=75); pg.wait_for_timeout(250)
    def pick(sel, value, wait=500):
        tap(sel, 150); pg.select_option(sel, value); pg.wait_for_timeout(wait)
    def smooth_scroll(sel, to):  # scroll a container smoothly so the camera follows
        pg.evaluate(f"document.querySelector('{sel}').scrollTo({{top:{to},behavior:'smooth'}})"); pg.wait_for_timeout(700)
    def swipe(direction):
        card = pg.locator("#deck .card").last.bounding_box()
        x0, y0 = card["x"] + card["width"]*0.5, card["y"] + card["height"]*0.35
        move(x0, y0, 10); pg.mouse.down()
        dx = 260 if direction == "right" else -260
        pg.mouse.move(x0 + dx, y0 + 30, steps=16); pg.mouse.up(); pg.wait_for_timeout(700)
    def top_id(): return pg.evaluate("()=>{const c=[...document.querySelectorAll('#deck .card')].pop();return c&&c.dataset.id}")

    pg.wait_for_timeout(700)
    # ---- 1. onboarding ----
    cap("Tinder for crested gecko breeding pairs")
    pg.wait_for_timeout(1300)
    cap("Add your gecko · 30 seconds")
    type_in("#ob-name", "Mochi")
    pick("#ob-sex", "F", 350)
    type_in("#ob-w", "44")
    cap("Genes in MorphMarket's language")
    pick("[data-ob=lw]", "L+", 450)
    pick("[data-ob=cs]", "S+", 450)
    pick("[data-ob=ph]", "h50", 500)
    smooth_scroll(".scrim", 400)
    cap("Real photos of your gecko")
    x, y = center("label.addph"); move(x, y); pg.wait_for_timeout(150)
    with pg.expect_file_chooser() as fc:
        pg.mouse.down(); pg.mouse.up()
    fc.value.set_files(PHOTOS); pg.wait_for_timeout(1500)
    type_in("#ob-diet", "Pangea Watermelon + dubias")
    pg.wait_for_timeout(400)
    tap("#ob-go", 900)

    # ---- 2. deck ----
    cap("Lilly × Lilly is auto-blocked: 25% of eggs would die")
    pg.wait_for_timeout(2600)
    cap("Every card: odds for YOUR gecko's babies")
    card = pg.locator("#deck .card").last.bounding_box()
    move(card["x"] + card["width"]*0.88, card["y"] + 150); pg.mouse.down(); pg.mouse.up(); pg.wait_for_timeout(900)   # flip photo
    pg.mouse.down(); pg.mouse.up(); pg.wait_for_timeout(1000)
    # make owner replies quick for the video, and like cards whose owner will answer
    liked = 0; declined_shown = False
    cap("Swipe right = pairing request")
    for _ in range(8):
        lid = top_id()
        if not lid: break
        will_accept = pg.evaluate(f"()=>L('{lid}').seed%10<3")
        if will_accept or (not declined_shown and liked >= 1):
            swipe("right"); liked += 1; declined_shown = declined_shown or not will_accept
        else:
            swipe("left")
        pg.evaluate("()=>{for(const r of Object.values(S.requests[S.meId]||{})) if(r.status==='pending') r.decideAt=Math.min(r.decideAt, Date.now()+1300);}")
        if liked >= 3: break
    pg.wait_for_timeout(500)

    # ---- 3. profile ----
    cap("Full profile with a photo gallery")
    tap("#deck .card:last-child [data-act=info]", 900)
    smooth_scroll(".scrim", 420); pg.wait_for_timeout(500)
    cap("Family tree: parents to great-grandparents")
    tap(".prof [data-p=tab][data-t=lineage]", 1300)
    smooth_scroll(".scrim", 260); pg.wait_for_timeout(900)
    tap(".prof .tn[data-node=dd]", 1700)
    smooth_scroll(".scrim", 260); pg.wait_for_timeout(500)
    tap(".prof .tn[data-node=dsd]", 1700)
    cap("Past offspring, with real photos")
    pg.locator('.prof .sect', has_text='Past offspring').scroll_into_view_if_needed(); pg.wait_for_timeout(700)
    if pg.locator('.prof .tn[data-node=o0]').count(): tap(".prof .tn[data-node=o0]", 1500)
    cap("Health & diet before anyone meets")
    tap(".prof [data-p=tab][data-t=health]", 900)
    smooth_scroll(".scrim", 380); pg.wait_for_timeout(1300)
    smooth_scroll(".scrim", 0)
    tap(".prof .x", 600)

    # ---- 4. requests -> shortlist -> choose ----
    cap("Owners accept or decline")
    pg.wait_for_timeout(1500)
    tap("button[data-act=view][data-k=requests]", 1800)
    cap("Pick one partner, after a health checklist")
    tap("button[data-act=view][data-k=shortlist]", 1200)
    tap("button[data-act=choose]", 900)
    for i in range(4):
        tap(f".scrim .cklist label:nth-child({i+1}) input", 280)
    tap(".scrim [data-act=confirm]", 1600)
    pg.wait_for_timeout(1800)

    cdp.send("Page.stopScreencast"); pg.wait_for_timeout(300)
    b.close()

for i, (ts, data) in enumerate(frames):
    (OUT / f"{i:05d}.jpg").write_bytes(base64.b64decode(data))
json.dump({"frames": [ts for ts, _ in frames], "captions": captions}, open("/home/claude/demo/timeline.json", "w"))
print(len(frames), "frames,", round(frames[-1][0] - frames[0][0], 1), "s;", len(captions), "captions; liked", liked)
