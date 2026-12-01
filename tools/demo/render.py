"""Compose the demo: intro card -> screencast (time-warped) with caption band -> outro card. One H.264 file, 1080x1920, 30 fps."""
import bisect, json, subprocess
from PIL import Image, ImageDraw, ImageFont

FPS, W, H, BAND = 30, 1080, 1920, 180
t = json.load(open("timeline.json")); fr = t["frames"]; t0 = fr[0]; end = fr[-1] - t0 + 1.6   # hold the last frame
caps = [(ts - t0, txt) for ts, txt in t["captions"]][1:]                                   # intro card covers caption 1
caps[0] = (0.0, caps[0][1])
swipe_a = next(s for s, c in caps if c.startswith("Swipe right")); swipe_b = next(s for s, c in caps if c.startswith("Full profile"))

# time warp: swipe section at 1.8x, any still longer than 2.4 s trimmed to 2.4 s
def rate(s): return 1.8 if swipe_a + 0.6 <= s < swipe_b - 0.3 else 1.0
src_times = [x - t0 for x in fr] + [end]
out_at = [0.0]                                   # output time of each source frame
for i in range(len(src_times) - 1):
    dt = (src_times[i+1] - src_times[i]) / rate(src_times[i])
    out_at.append(out_at[-1] + min(dt, 2.4))
def to_out(s):                                    # map a source time to output time
    i = max(0, bisect.bisect_right(src_times, s) - 1)
    if i >= len(out_at) - 1: return out_at[-1]
    span = src_times[i+1] - src_times[i]
    return out_at[i] + (out_at[i+1] - out_at[i]) * ((s - src_times[i]) / span if span else 0)
main_len = out_at[-1]
cap_out = [(to_out(s), c) for s, c in caps]

font = lambda px: ImageFont.truetype("/usr/share/fonts/opentype/inter/Inter-Bold.otf", px)
def band(text, alpha):
    img = Image.new("RGB", (W, BAND), (28, 26, 22)); d = ImageDraw.Draw(img)
    for px in (52, 46, 40):
        f = font(px); words, lines, cur = text.split(), [], ""
        for w in words:
            trial = (cur + " " + w).strip()
            if d.textlength(trial, font=f) <= W - 110: cur = trial
            else: lines.append(cur); cur = w
        lines.append(cur)
        if len(lines) <= 2: break
    lh = px * 1.18; y = (BAND - lh * len(lines)) / 2 + 4
    col = tuple(int(28 + (v - 28) * alpha) for v in (243, 239, 230))
    for ln in lines:
        d.text(((W - d.textlength(ln, font=f)) / 2, y), ln, font=f, fill=col); y += lh
    d.rectangle([W/2 - 36, BAND - 10, W/2 + 36, BAND - 6], fill=tuple(int(28 + (v - 28) * alpha) for v in (200, 84, 43)))
    return img

intro, outro = Image.open("cards/intro.jpg").convert("RGB"), Image.open("cards/outro.jpg").convert("RGB")
INTRO, FADE, OUTRO = 2.4, 0.35, 4.2
total = INTRO + main_len + OUTRO
ff = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                       "-c:v", "libx264", "-crf", "18", "-preset", "veryfast", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "crestmatch_demo.tmp.mp4"],
                      stdin=subprocess.PIPE)
cache = {}
def frame_at(o):                                  # app frame for output time o (within main)
    i = min(max(0, bisect.bisect_right(out_at, o) - 1), len(fr) - 1)
    if i not in cache: cache.clear(); cache[i] = Image.open(f"frames/{i:05d}.jpg").convert("RGB")
    return cache[i]
band_cache = {}
def main_frame(o):
    k = max(0, bisect.bisect_right([c[0] for c in cap_out], o) - 1); since = o - cap_out[k][0]
    a = min(1.0, since / 0.25); key = (k, round(a, 2))
    if key not in band_cache: band_cache[key] = band(cap_out[k][1], a)
    canvas = Image.new("RGB", (W, H)); canvas.paste(band_cache[key], (0, 0)); canvas.paste(frame_at(o), (0, BAND)); return canvas

n = int(total * FPS)
for k in range(n):
    s = k / FPS
    if s < INTRO:
        img = intro
        if s > INTRO - FADE: img = Image.blend(intro, main_frame(0), (s - (INTRO - FADE)) / FADE)
    elif s < INTRO + main_len:
        img = main_frame(s - INTRO)
    else:
        e = s - INTRO - main_len
        img = Image.blend(main_frame(main_len - 0.01), outro, min(1, e / FADE)) if e < FADE else outro
    ff.stdin.write(img.tobytes())
ff.stdin.close(); ff.wait()
print("exit", ff.returncode, "length", round(total, 1), "s; swipe section", round(swipe_a, 1), "-", round(swipe_b, 1))
for s, c in cap_out: print(f"  {INTRO + s:5.1f}s  {c}")
