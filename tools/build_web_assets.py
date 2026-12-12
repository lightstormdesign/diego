#!/usr/bin/env python3
"""Build every web file the site serves from the masters.

    python3 tools/build_web_assets.py /path/to/diego-build/assets

Reads the masters (videos, layer PNGs, masks, photos; kept on the
`source-archive` branch) and writes the web copies into frontend/public,
plus frontend/src/data/worldLayers.json with each cropped layer's position.
Re-run it after any change to the masters. Needs Pillow, numpy, OpenCV and
ffmpeg.

What it does, and why (see SCROLL_WORLD_PLAYBOOK.md):
- World layers are cropped to their painted area, top to bottom (full width
  is kept, so x never moves). Ten full 1920x4230 layers would be ~325 MB of
  decoded bitmaps; cropped they're ~125 MB on desktop and ~40 MB at the
  1080-wide phone size.
- The jaguar gets a pre-darkened copy (brightness 0.3) to crossfade from,
  because a CSS brightness filter animated over the world costs every frame.
- Mushroom glows are pre-rendered (soft + bright) from the masks, to be
  breathed by crossfading opacity, never by animating a filter.
- The painted world is muted (GRADE): about half its saturation, a touch
  warmer and darker, so it sits closer to the real forest of the portal. It
  is baked into every painted file (layers, jaguar, landing frames, glow
  tints), never a CSS filter, and the landing frames get the same grade as
  the layers so the swap still matches pixel for pixel.
- The phone transition is re-encoded with bt709 tags and a keyframe every
  second: untagged video renders brighter on iOS (a flash against its
  poster), and the recovery path seeks to the frozen moment.
"""
import json
import os
import shutil
import subprocess
import sys

import cv2
import numpy as np
from PIL import Image, ImageFilter

SRC = sys.argv[1] if len(sys.argv) > 1 else "assets"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PUB = os.path.join(ROOT, "frontend", "public")
DATA = os.path.join(ROOT, "frontend", "src", "data")
os.makedirs(PUB, exist_ok=True)

def P(*a):
    return os.path.join(SRC, *a)

def out(name):
    return os.path.join(PUB, name)

def run(cmd):
    print("$", " ".join(cmd))
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

# the world's colour grade (see the header): saturation, warm tint, gain
GRADE = (0.55, (1.02, 1.0, 0.94), 0.96)

def grade_arr(a):
    s, tint, gain = GRADE
    a = np.asarray(a, np.float32)
    rgb = a[..., :3]
    L = (rgb * np.array([0.2126, 0.7152, 0.0722], np.float32)).sum(-1, keepdims=True)
    rgb = (L + s * (rgb - L)) * np.array(tint, np.float32) * gain
    o = a.copy()
    o[..., :3] = rgb
    return o.clip(0, 255).astype(np.uint8)

def grade(img):
    return Image.fromarray(grade_arr(np.array(img)), img.mode)

def grade_color(c):
    return tuple(int(v) for v in grade_arr(np.array([[c]], np.float32))[0, 0])

BT709 = ["-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709"]

# ---------------------------------------------------------------- videos
def videos():
    v = P("video")
    shutil.copy(os.path.join(v, "diego-portal-loop.mp4"), out("diego-portal-loop.mp4"))
    shutil.copy(os.path.join(v, "diego-portal-loop.webm"), out("diego-portal-loop.webm"))
    # phone transition: H.264 High@4.0, yuv420p, bt709, keyframe every 24
    # frames (1s), faststart, 1080p
    run(["ffmpeg", "-y", "-i", os.path.join(v, "diego-transition.mp4"), "-c:v", "libx264", "-profile:v", "high", "-level", "4.0",
         "-pix_fmt", "yuv420p", "-crf", "20", "-preset", "slow", "-x264-params", "keyint=24:min-keyint=12:scenecut=0",
         "-maxrate", "6000k", "-bufsize", "9000k", *BT709, "-movflags", "+faststart", "-an", out("diego-transition.mp4")])
    # WebM/VP9 fallback, re-encoded the same way (tagged, keyframe each second)
    run(["ffmpeg", "-y", "-i", os.path.join(v, "diego-transition.mp4"), "-c:v", "libvpx-vp9", "-b:v", "0", "-crf", "33",
         "-row-mt", "1", "-g", "24", "-pix_fmt", "yuv420p", *BT709, "-an", out("diego-transition.webm")])
    # posters: the exact first frames (playbook: a poster must be the video's own first frame)
    run(["ffmpeg", "-y", "-i", os.path.join(v, "diego-portal-loop.mp4"), "-frames:v", "1", "-q:v", "2", "/tmp/_loop0.png"])
    Image.open("/tmp/_loop0.png").convert("RGB").save(out("diego-portal-poster.webp"), quality=86)
    Image.open(os.path.join(v, "transition-first-frame.png")).convert("RGB").save(out("diego-transition-first.webp"), quality=86)
    Image.open(os.path.join(v, "transition-last-frame.png")).convert("RGB").save(out("diego-transition-last.webp"), quality=86)

# ---------------------------------------------------------------- portal + landing
def stills():
    Image.open(P("portal", "diego-portal-cutout.png")).save(out("diego-portal-cutout.webp"), quality=92, method=6)
    land = grade(Image.open(P("world", "diego-world-landing-frame.jpg")).convert("RGB"))
    land.save(out("diego-landing.jpg"), quality=90, optimize=True, progressive=True)
    # link previews: the landing painting, 1200x630, centered on the star
    w, h = land.size
    crop_h = int(w * 630 / 1200)
    land.crop((0, 0, w, crop_h)).resize((1200, 630), Image.LANCZOS).save(out("diego-og.jpg"), quality=86)

# ---------------------------------------------------------------- phones (9:16)
# MOBILE_ADDENDUM.md + MOBILE_TRANSITION.md: phones get their own 9:16 stage.
# Masters in assets/mobile/{video,portal,world}.
def mobile():
    m = lambda *a: P("mobile", *a)
    shutil.copy(m("video", "diego-portal-loop-mobile.mp4"), out("diego-portal-loop-mobile.mp4"))
    shutil.copy(m("video", "diego-portal-loop-mobile.webm"), out("diego-portal-loop-mobile.webm"))
    # the clip ships with keyframes at 0 and 1.58s only: re-encode like the
    # desktop phone transition (keyframe each second, bt709, faststart), so
    # the recovery path's seek is cheap
    src = m("video", "diego-transition-mobile.mp4")
    run(["ffmpeg", "-y", "-i", src, "-c:v", "libx264", "-profile:v", "high", "-level", "4.0",
         "-pix_fmt", "yuv420p", "-crf", "20", "-preset", "slow", "-x264-params", "keyint=24:min-keyint=12:scenecut=0",
         "-maxrate", "6000k", "-bufsize", "9000k", *BT709, "-movflags", "+faststart", "-an", out("diego-transition-mobile.mp4")])
    run(["ffmpeg", "-y", "-i", src, "-c:v", "libvpx-vp9", "-b:v", "0", "-crf", "33",
         "-row-mt", "1", "-g", "24", "-pix_fmt", "yuv420p", *BT709, "-an", out("diego-transition-mobile.webm")])
    Image.open(m("portal", "portal-mobile-background-still.png")).convert("RGB").save(out("diego-portal-poster-mobile.webp"), quality=86)
    Image.open(m("video", "transition-mobile-first-frame.png")).convert("RGB").save(out("diego-transition-mobile-first.webp"), quality=86)
    Image.open(m("video", "transition-mobile-last-frame.png")).convert("RGB").save(out("diego-transition-mobile-last.webp"), quality=86)
    mobile_landing()
    # Diego: the desktop cutout's alpha content, cropped to its box and placed
    # at left 193, top 660, 829x1260 on the 1080x1920 stage (feet run off the
    # bottom), so the portal <img>, the GL dissolve and the stardust all work
    # in stage coordinates as on desktop
    c = Image.open(P("portal", "diego-portal-cutout.png")).convert("RGBA")
    bb = c.getchannel("A").point(lambda v: 255 if v > 0 else 0).getbbox()
    d = c.crop(bb).resize((829, 1260), Image.LANCZOS)
    stage = Image.new("RGBA", (1080, 1920), (0, 0, 0, 0))
    stage.paste(d, (193, 660), d)
    stage.save(out("diego-portal-cutout-mobile.webp"), quality=90, method=6)

# the reveal paints this (= the layer stack at the phone landing camera),
# graded like the layers
def mobile_landing():
    im = grade(Image.open(P("mobile", "world", "diego-world-landing-frame-mobile.jpg")).convert("RGB"))
    im.save(out("diego-landing-mobile.jpg"), quality=90, optimize=True, progressive=True)

# the soft copies for the rest after the flight (blurred, at half size: the
# blur hides it): the flight's last frame, and the landing painting the
# reveal paints over it, while the hero is read; the sharp world wakes under
# them on the first scroll. Darkening is a live veil, not baked.
def blurs():
    for src, dst in (("diego-transition-last.webp", "diego-transition-last-soft.jpg"), ("diego-landing.jpg", "diego-landing-soft.jpg"),
                     ("diego-transition-mobile-last.webp", "diego-transition-mobile-last-soft.jpg"), ("diego-landing-mobile.jpg", "diego-landing-mobile-soft.jpg")):
        im = Image.open(out(src)).convert("RGB")
        im = im.resize((im.width // 2, im.height // 2), Image.LANCZOS)
        im.filter(ImageFilter.GaussianBlur(im.width * 0.007)).save(out(dst), quality=84, optimize=True, progressive=True)

# a glow must reach zero inside its box, or its edge shows as a hard line
# (on phones the lake mushrooms' box edge sits on screen)
def edge_feather(shape, f=0.22):
    h, w = shape
    sm = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1))
    fx = sm(np.linspace(0, 1, w) / f) * sm(np.linspace(1, 0, w) / f)
    fy = sm(np.linspace(0, 1, h) / f) * sm(np.linspace(1, 0, h) / f)
    return np.outer(fy, fx).astype(np.float32)

# ---------------------------------------------------------------- world layers
# depths: two planes where the masters need them. The mountains and the
# lake move together (0.8: the waterfall stays on its reflection); the
# shore and the clearing together (1.0: the stream and the Om stone span
# both), rising over the lake as the camera goes down. (Four depths tore
# those apart: the masters are cut-outs with no paint behind them.)
LAYERS = [("00_sky", "sky", 0.45), ("01_clouds", "clouds", 0.55), ("02_mountains", "mountains", 0.8), ("03_lake", "lake", 0.8),
          ("04_shore", "shore", 1.0), ("06_clearing", "clearing", 1.0), ("07_trunk", "trunk", 1.15),
          ("08_foreground", "foreground", 1.35), ("09_frame", "frame", 1.55)]
CANVAS_W, CANVAS_H = 1920, 4230
PHONE_W = 1080

def bbox_rows(alpha, pad=2):
    rows = np.where(alpha.max(1) > 2)[0]
    return max(0, rows.min() - pad), min(alpha.shape[0], rows.max() + 1 + pad)

def save_layer(img, name, quality=80):
    img.save(out(f"diego-world-{name}.webp"), quality=quality, method=6)
    s = PHONE_W / img.width
    img.resize((PHONE_W, max(1, round(img.height * s))), Image.LANCZOS).save(out(f"diego-world-{name}-m.webp"), quality=quality - 2, method=6)

# the Om is painted twice in the masters: on the clearing's stone and again,
# a little higher, on the shore layer behind it, whose top peeked out over
# the stone as a second, broken Om. Paint the shore's copy out (inpaint
# its strokes: browner than the blue rock, inside an ellipse round it).
def remove_shore_om(im):
    a = np.array(im)
    x0, y0, x1, y1 = 1240, 1920, 1390, 2060
    reg = np.ascontiguousarray(a[y0:y1, x0:x1, :3])
    f = reg.astype(np.float32)
    d = (f[..., 0] + f[..., 1]) / 2 - f[..., 2]
    dd = d - cv2.GaussianBlur(d, (0, 0), 12)
    ell = np.zeros(d.shape, np.uint8)
    cv2.ellipse(ell, (77, 68), (52, 50), 0, 0, 360, 1, -1)
    m = ((dd > 2.5) & (ell > 0)).astype(np.uint8) * 255
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((2, 2), np.uint8))
    m = cv2.dilate(m, np.ones((7, 7), np.uint8))
    fixed = cv2.inpaint(reg, m, 7, cv2.INPAINT_TELEA).astype(np.float32)
    noise = np.random.default_rng(1).normal(0, 4, fixed.shape[:2])[..., None]  # the paint's grain
    mm = cv2.GaussianBlur(m.astype(np.float32) / 255, (0, 0), 2)[..., None]
    a[y0:y1, x0:x1, :3] = np.clip(fixed + noise * mm, 0, 255).astype(np.uint8)
    return Image.fromarray(a, im.mode)

def world():
    meta = {"canvas": {"width": CANVAS_W, "height": CANVAS_H}, "layers": [], "sprites": {}, "glows": [], "water": {}}
    for f, key, depth in LAYERS:
        im = Image.open(P("world", "layers-png", f + ".png")).convert("RGBA")
        if key == "shore":
            im = remove_shore_om(im)
        im = grade(im)
        a = np.array(im.getchannel("A"))
        y0, y1 = bbox_rows(a)
        if key == "sky":
            y0, y1 = 0, y1  # the sky is opaque from the top
        save_layer(im.crop((0, y0, CANVAS_W, y1)), key, quality=82 if key in ("sky", "clouds") else 80)
        meta["layers"].append({"key": key, "depth": depth, "y": int(y0), "h": int(y1 - y0)})
        print(key, y0, y1)

    # the jaguar: cropped tight, plus its pre-darkened copy (brightness 0.3)
    jag = grade(Image.open(P("world", "layers-png", "05_jaguar.png")).convert("RGBA"))
    a = np.array(jag.getchannel("A"))
    ys, xs = np.where(a > 2)
    x0, x1, y0, y1 = xs.min() - 2, xs.max() + 3, ys.min() - 2, ys.max() + 3
    j = jag.crop((x0, y0, x1, y1))
    j.save(out("diego-world-jaguar.webp"), quality=86, method=6)
    arr = np.array(j).astype(np.float32)
    arr[..., :3] *= 0.3
    Image.fromarray(arr.clip(0, 255).astype(np.uint8)).save(out("diego-world-jaguar-dark.webp"), quality=86, method=6)
    meta["sprites"]["jaguar"] = {"x": int(x0), "y": int(y0), "w": int(x1 - x0), "h": int(y1 - y0), "layer": "shore"}

    # mushroom glows: soft and bright, from the masks (the lake's purple
    # cluster has no mask: a radial glow on the cluster, verified by eye at
    # x~212, y~1800 in 04_shore)
    def glow_from(mask, color, name, layer, blur=22, pad=60, gain=(0.55, 1.0)):
        m = mask.astype(np.float32) / 255.0
        ys, xs = np.where(m > 0.02)
        bx0, bx1 = max(0, xs.min() - pad), min(CANVAS_W, xs.max() + pad)
        by0, by1 = max(0, ys.min() - pad), min(CANVAS_H, ys.max() + pad)
        crop = m[by0:by1, bx0:bx1]
        g = cv2.GaussianBlur(crop, (0, 0), blur) * 1.6 + cv2.GaussianBlur(crop, (0, 0), blur * 2.6) * 0.9
        g = np.clip(g, 0, 1) * edge_feather(g.shape)
        for tag, k in zip(("soft", "bright"), gain):
            rgba = np.zeros(crop.shape + (4,), np.uint8)
            rgba[..., 0], rgba[..., 1], rgba[..., 2] = grade_color(color)
            rgba[..., 3] = np.clip(g * 255 * k, 0, 255).astype(np.uint8)
            Image.fromarray(rgba).save(out(f"diego-glow-{name}-{tag}.webp"), quality=88, method=6)
        meta["glows"].append({"name": name, "layer": layer, "x": int(bx0), "y": int(by0), "w": int(bx1 - bx0), "h": int(by1 - by0)})

    glow_from(np.array(Image.open(P("world", "masks", "clearing-mushroom-glow-mask.png"))), (255, 214, 170), "clearing", "clearing")
    glow_from(np.array(Image.open(P("world", "masks", "reishi-glow-mask.png"))), (255, 190, 120), "reishi", "trunk", blur=16)
    lake = np.zeros((CANVAS_H, CANVAS_W), np.uint8)
    cv2.ellipse(lake, (212, 1800), (52, 58), 0, 0, 360, 255, -1)
    glow_from(lake, (200, 170, 255), "lakeshrooms", "shore", blur=26, pad=90)

    # water masks for the living water (white = water), cropped, with their place
    for key, layer in (("waterfall", "mountains"), ("stream", "clearing"), ("lake", "lake")):
        m = np.array(Image.open(P("world", "masks", f"{key}-mask.png")))
        if key == "stream":
            # the mask takes in the Om stone's carved holes (pale like water):
            # keep the stream's glints out of them
            m = m.copy()
            m[1950:2120, 1230:1400] = 0
        ys, xs = np.where(m > 2)
        bx0, bx1, by0, by1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
        crop = m[by0:by1, bx0:bx1]
        rgba = np.zeros(crop.shape + (4,), np.uint8)
        rgba[..., :3] = 255
        rgba[..., 3] = crop
        Image.fromarray(rgba).save(out(f"diego-mask-{key}.png"), optimize=True)
        meta["water"][key] = {"layer": layer, "x": int(bx0), "y": int(by0), "w": int(bx1 - bx0), "h": int(by1 - by0)}

    # the bright stars painted in the sky, for the twinkle (screen positions
    # in canvas px): local maxima above a brightness, spaced apart
    sky = cv2.imread(P("world", "layers-png", "00_sky.png"), cv2.IMREAD_UNCHANGED)
    lum = cv2.cvtColor(sky[..., :3], cv2.COLOR_BGR2GRAY).astype(np.float32)
    top = lum[:1300]
    blurred = cv2.GaussianBlur(top, (0, 0), 1.2)
    dil = cv2.dilate(blurred, np.ones((31, 31), np.uint8))
    cand = np.argwhere((blurred == dil) & (blurred > 205))
    cand = sorted(cand.tolist(), key=lambda p: -blurred[p[0], p[1]])
    stars = []
    for y, x in cand:
        if abs(x - 961) < 40 and abs(y - 889) < 40:
            continue  # the North Star itself (it has its own glow)
        if all((x - sx) ** 2 + (y - sy) ** 2 > 90 ** 2 for sx, sy in stars):
            stars.append((int(x), int(y)))
        if len(stars) >= 18:
            break
    meta["stars"] = [{"x": x, "y": y} for x, y in stars]

    with open(os.path.join(DATA, "worldLayers.json"), "w") as f:
        json.dump(meta, f, indent=1)

# ---------------------------------------------------------------- mist + grain
def atmosphere():
    rng = np.random.default_rng(7)
    def wisp(w, h, seed, name):
        r = np.random.default_rng(seed)
        base = np.zeros((h, w), np.float32)
        # a few overlapping soft blobs, stretched sideways, never symmetrical
        for _ in range(9):
            cx, cy = r.uniform(0.1, 0.9) * w, r.uniform(0.35, 0.65) * h
            rx, ry = r.uniform(0.12, 0.3) * w, r.uniform(0.12, 0.3) * h
            yy, xx = np.mgrid[0:h, 0:w]
            base += np.exp(-(((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2)) * r.uniform(0.4, 1.0)
        noise = cv2.GaussianBlur(r.random((h // 8, w // 8)).astype(np.float32), (0, 0), 2)
        noise = cv2.resize(noise, (w, h), interpolation=cv2.INTER_CUBIC)
        a = np.clip(base * (0.55 + 0.9 * noise) * 0.55, 0, 1)
        a = cv2.GaussianBlur(a, (0, 0), 6)
        rgba = np.zeros((h, w, 4), np.uint8)
        rgba[..., 0], rgba[..., 1], rgba[..., 2] = 196, 204, 232
        rgba[..., 3] = (a * 150).astype(np.uint8)
        Image.fromarray(rgba).save(out(f"diego-mist-{name}.webp"), quality=80, method=6)
    wisp(900, 220, 3, "a")
    wisp(760, 180, 11, "b")
    wisp(1100, 240, 19, "c")
    # film grain tile: light and dark specks on transparent
    n = 128
    g = rng.normal(0, 1, (n, n))
    rgba = np.zeros((n, n, 4), np.uint8)
    light = g > 1.6
    dark = g < -1.6
    rgba[light] = (246, 239, 227, 30)
    rgba[dark] = (5, 7, 13, 34)
    Image.fromarray(rgba).save(out("diego-grain.webp"), lossless=True)

# ---------------------------------------------------------------- photos
PHOTOS = {
    "Hero 1 - guitar raised.jpg": "diego-hero-01-guitar-raised",
    "Hero 2 - walking profile.jpg": "diego-hero-02-walking",
    "Hero 3 - kneeling with guitar.jpg": "diego-hero-03-kneeling",
    "Hero 4 - blossom portrait.jpg": "diego-hero-04-blossom",
    "Hero 5 - night on rocks.jpg": "diego-hero-05-night-rocks",
    "About 1 - selfie with studio gear.jpg": "diego-about-01-studio-selfie",
    "About 2 - childhood collage.jpg": "diego-about-02-childhood",
    "About 3 - church steps.jpg": "diego-about-03-church-steps",
    "About 4 - live on stage purple.jpg": "diego-about-04-live-stage",
    "About 5 - community group in forest.jpg": "diego-about-05-community-forest",
    "About 6 - city skyline at night.jpg": "diego-about-06-city-night",
    "About 7 - black and white group.jpg": "diego-about-07-bw-group",
    "About 8 - psychedelic forest collage.jpg": "diego-about-08-forest-collage",
    "About 9 - recording in studio.jpg": "diego-about-09-recording",
}

def photos():
    from PIL import ImageOps
    os.makedirs(out("press"), exist_ok=True)
    for src, name in PHOTOS.items():
        im = ImageOps.exif_transpose(Image.open(P("photos", src))).convert("RGB")
        w = im.copy()
        w.thumbnail((1600, 1600), Image.LANCZOS)
        w.save(out(name + ".webp"), quality=82, method=6)
        # full-size press download (EPK), up to 3000px
        big = im.copy()
        big.thumbnail((3000, 3000), Image.LANCZOS)
        big.save(out(os.path.join("press", name + ".jpg")), quality=88, optimize=True)

if __name__ == "__main__":
    videos()
    stills()
    mobile()
    world()
    blurs()
    atmosphere()
    photos()
    print("done")
