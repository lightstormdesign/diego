#!/usr/bin/env python3
"""Diego's phone world v2: key, split, align, grade and export the layers.

    python3 scripts/process_mobile_world_v2.py [--stage key|align|all]

Reads assets/world-mobile-v2/source/ (never modified) and writes:
  assets/world-mobile-v2/layers/      keyed + placed full-res PNGs, debug sheets
  frontend/public/world-m2/           the web WebPs, at 1080 and 750 wide
  frontend/src/data/worldMobileV2.json  each sprite's place, size and depth

Re-runnable: every stage starts from the originals. See docs/MOBILE_WORLD_V2.md
and docs/SCROLL_WORLD_PLAYBOOK.md (phone world v2).

World space: 1080 units wide (the 9:16 phone stage's width), y down, with
y = 0 at the top of the approved master (scaled to 1080 x 1919). The landing
camera's view is the master framing moved up so the North Star sits at
0.2435 of the stage height (MOBILE_TRANSITION.md).
"""
import json
import os
import sys

import cv2
import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "assets", "world-mobile-v2", "source")
OUT = os.path.join(ROOT, "assets", "world-mobile-v2", "layers")
PUB = os.path.join(ROOT, "frontend", "public", "world-m2")
DATA = os.path.join(ROOT, "frontend", "src", "data", "worldMobileV2.json")
os.makedirs(OUT, exist_ok=True)
os.makedirs(PUB, exist_ok=True)

WW = 1080  # world width (units = px at the 1080 export)
STAGE_H = WW * 16 / 9  # 1920
STAR_FRAC = 0.2435


def src(name):
    return os.path.join(SRC, name)


def load_rgb(name):
    return np.array(Image.open(src(name)).convert("RGB")).astype(np.float32)


# ---------------------------------------------------------------- keying
def _fill_from(colors, w, radii=(2, 4, 8, 16, 32, 64)):
    """Normalized convolution: spread the colours where w = 1 into the rest."""
    out = colors.copy()
    filled = w > 0.5
    for r in radii:
        if filled.all():
            break
        k = (0, 0)
        num = cv2.GaussianBlur(colors * w[..., None], k, r)
        den = cv2.GaussianBlur(w, k, r)[..., None]
        est = num / np.maximum(den, 1e-6)
        take = (~filled) & (den[..., 0] > 1e-3)
        out[take] = est[take]
        filled = filled | take
    return out


def key_magenta(rgb, band=7):
    """Chroma-key a magenta background with despill.

    Mixing is linear, so a pixel's magenta "spill" s = min(R, B) - G is
    s = a*s_F + (1 - a)*s_M for a foreground colour F over the background M.
    The background colour is measured (it drifts around #FF00FF). Pixels
    nearly all spill are background; pixels with little (greens, golds, the
    lupines' purple) are paint; for the rest, F is estimated from the solid
    paint nearby, alpha solved from the spill, and the colour set to F (so no
    magenta is left in any edge, pocket between leaves, glow or mist).
    """
    R, G, B = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    cand = (G < 60) & (R > 180) & (B > 180)
    M = np.median(rgb[cand], axis=0)
    sM = min(M[0], M[2]) - M[1]
    spill = np.minimum(R, B) - G
    ratio = spill / sM
    bg = ratio > 0.9
    near = cv2.dilate(bg.astype(np.uint8), np.ones((2 * band + 1, 2 * band + 1), np.uint8)) > 0
    violet = B > R + 40  # true blue-violets (lupines, water, reflections)
    unk = (~bg) & ((near & (ratio > 0.12)) | ((ratio > 0.3) & ~violet))
    fg = ~bg & ~unk
    clean = despill(rgb)
    F = _fill_from(clean, fg.astype(np.float32))
    sF = np.minimum(np.minimum(F[..., 0], F[..., 2]) - F[..., 1], sM * 0.5)
    a = np.clip((sM - spill) / np.maximum(sM - sF, 1.0), 0, 1)
    alpha = np.where(fg, 1.0, np.where(bg, 0.0, a))
    col = np.where(fg[..., None], clean, F)
    return np.dstack([col, alpha * 255]).clip(0, 255).astype(np.uint8), M


def despill(col, t=8):
    """The generator let the magenta bleed into the paint (pink rims on the
    fronds, lilac between the trees). Pull R and B down by how far both sit
    above G, except for true blue-violets (B well above R: the lupines, the
    water, the lake's reflections), which keep their colour."""
    R, G, B = col[..., 0], col[..., 1], col[..., 2]
    m = np.minimum(R, B) - G
    w = np.clip(1 - (B - R - 10) / 40, 0, 1)
    k = w * np.maximum(0, m - t)
    out = col.copy()
    out[..., 0] = R - k
    out[..., 2] = B - k
    return out


def key_black_luma(rgb):
    """Aurora on black: luminance to alpha, unpremultiplied (blends as light)."""
    a = rgb.max(-1) / 255.0
    a = np.clip((a - 0.03) / 0.97, 0, 1)
    col = np.where(a[..., None] > 1e-3, rgb / np.maximum(a[..., None], 1e-3), 0)
    return np.dstack([col.clip(0, 255), a * 255]).astype(np.uint8)


def clean_rgba(name):
    """Clouds arrive with alpha; strip any white halo from the edge pixels."""
    a = np.array(Image.open(src(name)).convert("RGBA")).astype(np.float32)
    al = a[..., 3] / 255
    solid = al > 0.98
    F = _fill_from(a[..., :3], solid.astype(np.float32))
    edge = (al > 0) & ~solid
    a[..., :3] = np.where(edge[..., None], F, a[..., :3])
    a[..., :3] *= (al > 0)[..., None]
    return a.clip(0, 255).astype(np.uint8)


MAGENTA = {
    "ridges": "M03 far ridges.png",
    "mountain": "M04 hero mountain.png",
    "hills": "M05 mid hills.png",
    "lake": "M06 waterfall hills and lake.png",
    "stream": "M07 stream and rocks.png",
    "jaguar": "M08 jaguar.png",
    "plants": "M09 bottom plants.png",
    "palms": "M10 frame palms.png",
}


def stage_key():
    for key, f in MAGENTA.items():
        rgba, M = key_magenta(load_rgb(f))
        Image.fromarray(rgba).save(os.path.join(OUT, f"keyed-{key}.png"))
        print("keyed", key, "bg", M.round(1).tolist())
    Image.fromarray(key_black_luma(load_rgb("M02b aurora.png"))).save(os.path.join(OUT, "keyed-aurora.png"))
    key_clouds()
    key_clouds_soft()
    key_clouds_burnell()


CLOUD_KEYS = ["cloud-a", "cloud-b", "cloud-c", "cloud-d", "cloud-e", "cloud-f"]
SOFT_KEYS = ["cloud-tower", "cloud-puff-l", "cloud-puff-r", "cloud-bank-1", "cloud-bank-2",
             "cloud-wisp-1", "cloud-wisp-2", "cloud-wisp-3"]


BURNELL_KEYS = ["cloud-large", "cloud-medium", "cloud-small"]


def key_clouds_burnell():
    """The parting clouds (M02f, with alpha): Burnell's three shapes - large,
    medium, small - painted for the night, with sacred geometry inside."""
    rgba = clean_rgba("M02f clouds burnell shape.png")
    al = cv2.morphologyEx((rgba[..., 3] > 8).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(al, 8)
    comps = sorted([i for i in range(1, n) if st[i, cv2.CC_STAT_AREA] > 3000], key=lambda i: -st[i, cv2.CC_STAT_AREA])[:3]
    pad = 16
    for name, i in zip(BURNELL_KEYS, comps):
        x, y, w, h = st[i, :4]
        x0, y0 = max(0, x - pad), max(0, y - pad)
        x1, y1 = min(rgba.shape[1], x + w + pad), min(rgba.shape[0], y + h + pad)
        part = rgba[y0:y1, x0:x1].copy()
        mine = cv2.dilate((lab[y0:y1, x0:x1] == i).astype(np.uint8), np.ones((15, 15), np.uint8)) > 0
        part[..., 3] = np.where(mine, part[..., 3], 0)
        Image.fromarray(part).save(os.path.join(OUT, f"keyed-{name}.png"))
        print(" ", name, (int(x), int(y), int(w), int(h)))


def key_clouds_soft():
    """The soft cloud set (M02e, delivered with alpha): a tower with one
    ornament, two puff clusters, two long low banks and three wisps, told
    apart by shape."""
    rgba = clean_rgba("M02e clouds soft set transparent.png")
    al = cv2.morphologyEx((rgba[..., 3] > 8).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(al, 8)
    comps = [i for i in range(1, n) if st[i, cv2.CC_STAT_AREA] > 1500]
    wisps = sorted([i for i in comps if st[i, 4] < 40000], key=lambda i: st[i, 1])
    banks = sorted([i for i in comps if st[i, 2] > 1300], key=lambda i: st[i, 1])
    rest = [i for i in comps if i not in wisps and i not in banks]
    tower = max(rest, key=lambda i: st[i, 3])
    puffs = sorted([i for i in rest if i != tower], key=lambda i: st[i, 0])
    pad = 16
    for name, i in zip(SOFT_KEYS, [tower] + puffs + banks + wisps):
        x, y, w, h = st[i, :4]
        x0, y0 = max(0, x - pad), max(0, y - pad)
        x1, y1 = min(rgba.shape[1], x + w + pad), min(rgba.shape[0], y + h + pad)
        part = rgba[y0:y1, x0:x1].copy()
        mine = cv2.dilate((lab[y0:y1, x0:x1] == i).astype(np.uint8), np.ones((15, 15), np.uint8)) > 0
        part[..., 3] = np.where(mine, part[..., 3], 0)
        Image.fromarray(part).save(os.path.join(OUT, f"keyed-{name}.png"))
        print(" ", name, (int(x), int(y), int(w), int(h)))


def key_clouds():
    """The ornate cloud set (M02c, on magenta; styled after the ENTREE clouds):
    keyed, then split into its six clouds by connected components, largest
    first (the big bank, the two medium ones, the three small ones). Solid
    paint keeps its own colour (the despill would grey the lavender-pink
    bodies); only the soft edges take the keyed colour."""
    rgb = load_rgb("M02c clouds ornate set.png")
    rgba, M = key_magenta(rgb)
    solid = rgba[..., 3] == 255
    rgba[..., :3] = np.where(solid[..., None], rgb.clip(0, 255).astype(np.uint8), rgba[..., :3])
    al = cv2.morphologyEx((rgba[..., 3] > 8).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(al, 8)
    big = sorted([i for i in range(1, n) if st[i, cv2.CC_STAT_AREA] > 3000], key=lambda i: -st[i, cv2.CC_STAT_AREA])
    # medium ones left then right, small ones left to right
    order = big[:1] + sorted(big[1:3], key=lambda i: st[i, 0]) + sorted(big[3:6], key=lambda i: st[i, 0])
    pad = 12
    for name, i in zip(CLOUD_KEYS, order):
        x, y, w, h = st[i, :4]
        x0, y0 = max(0, x - pad), max(0, y - pad)
        x1, y1 = min(rgba.shape[1], x + w + pad), min(rgba.shape[0], y + h + pad)
        part = rgba[y0:y1, x0:x1].copy()
        mine = cv2.dilate((lab[y0:y1, x0:x1] == i).astype(np.uint8), np.ones((15, 15), np.uint8)) > 0
        part[..., 3] = np.where(mine, part[..., 3], 0)
        Image.fromarray(part).save(os.path.join(OUT, f"keyed-{name}.png"))
        print(" ", name, (int(x), int(y), int(w), int(h)))


# ---------------------------------------------------------------- placing
# The camera (world units): cam is the world y at the top of the 9:16 stage.
# Landing: the North Star (world 540, 364 in the master) at 0.2435 of the
# stage. Hero: up in the sky. A layer of depth d sits at
# screen y = world y - (C0 + (cam - C0) * d), so at the landing every layer
# lines up as placed.
STAR = (540.0, 364.0)
C0 = STAR[1] - STAR_FRAC * STAGE_H  # -103.5
HERO_UP = 1450.0  # the hero camera: this far above the landing (the sky, the clouds, the mountain's tip)
S0 = WW / 1024.0  # the smallest scale that spans the width (1.0547)
MARGIN = 24  # each side, for the phone's tilt
SKY_FILE = "M01c sky patterned.png"  # the patterned lotus sky (M01b was the plain one)
SKY_STAR = (511, 329)  # the star in it
SKY_S = 0.95  # its scale: the lotus at the master's size
SKY_PAD_X = 84  # px mirrored onto each side
SKY_PAD_TOP = 380  # px added above it
AURORA_ALPHA = 0.62  # the aurora over the patterned sky

# Placements: (keyed file, scale, x, y, depth). Feature-matched to the master
# (SIFT + RANSAC: stream, mountain, lake, plants, hills) where the match held,
# then scaled up to span the width around the matched feature; the rest by
# eye. Every full-width layer spans x 0..1080 plus the margin. z order is the
# list order (back to front).
def S(k):
    return S0 * k

PLACE = [
    # key        file             scale   x      y       depth
    # the patterned lotus sky (M01c): its star on STAR, the lotus at the
    # master's size; widened and raised by sky_lotus() (pads below)
    ("sky",       "sky",          SKY_S, STAR[0] - (SKY_STAR[0] + SKY_PAD_X) * SKY_S, STAR[1] - (SKY_STAR[1] + SKY_PAD_TOP) * SKY_S, 0.12),
    ("aurora",    "aurora",       1.15,  -14,   -424,   0.22),  # its open pocket round the star
    # the static clouds: a far small one and a wisp high in the sky, and the
    # long low banks lying behind the mountains (Burnell's peaks rise out of
    # painted clouds)
    ("cloud-far", "cloud-small",  0.50, 3000,      0,   0.26),  # Burnell's far cloud, high in the sky
    ("cloud-bank-2", "cloud-bank-2", 0.75, 3000,     0,   0.45),
    ("cloud-bank-1", "cloud-bank-1", 0.85, 3000,     0,   0.47),
    # Burnell's parting clouds (PARTING below), far tier: behind the mountain
    ("part-9",    "cloud-small",  0.60, 3000,      0,   0.24),
    ("part-12",   "cloud-puff-l", 0.60, 3000,      0,   0.28),
    ("part-1",    "cloud-small",  0.60, 3000,      0,   0.30),
    ("part-2",    "cloud-medium", 0.60, 3000,      0,   0.30),
    ("part-10",   "cloud-puff-r", 0.60, 3000,      0,   0.32),
    ("part-7",    "cloud-tower",  0.60, 3000,      0,   0.34),
    ("part-13",   "cloud-small",  0.60, 3000,      0,   0.34),
    ("part-14",   "cloud-medium", 0.60, 3000,      0,   0.36),
    ("ridges",    "ridges",       S0,      0,    175,   0.50),
    ("mountain",  "mountain",     S0,      0,     88,   0.62),
    # middle tier: in front of the mountain
    ("part-3",    "cloud-large",  0.60, 3000,      0,   0.38),
    ("part-4",    "cloud-small",  0.60, 3000,      0,   0.38),
    ("part-8",    "cloud-medium", 0.60, 3000,      0,   0.40),
    ("hills",     "hills",        S0,      0,    194,   0.75),
    ("lake",      "lake",         S0,      0,    176,   0.88),
    ("stream",    "stream",       S0,      0,    541,   1.00),
    ("jaguar",    "jaguar",       0.13,  690,   1040,   1.00),
    ("palms",     "palms",        S0,      0,   -110,   1.35),
    ("plants",    "plants",       1.1732,  0,    214,   1.20),
    # near tier: in front of everything, biggest, fastest
    ("part-5",    "cloud-medium", 0.60, 3000,      0,   0.46),
    ("part-6",    "cloud-large",  0.60, 3000,      0,   0.46),
]
WIDE = {"sky", "ridges", "mountain", "hills", "lake", "stream", "palms", "plants"}


def sky_lotus():
    """The patterned lotus sky, made wide enough for the stage (its sides
    mirrored; the pattern is symmetric, so the seams read as more filigree)
    and tall enough for the hero camera: its top rows mirrored upward, the
    pattern dissolving into plain night sky as it climbs (a heavily blurred
    copy of the same rows), so there is no hard seam or visible reflection."""
    a = np.array(Image.open(src(SKY_FILE)).convert("RGB")).astype(np.float32)
    a = np.concatenate([a[:, SKY_PAD_X:0:-1], a, a[:, -2 : -2 - SKY_PAD_X : -1]], axis=1)
    n = SKY_PAD_TOP
    up = a[:n][::-1]
    plain = cv2.GaussianBlur(up, (0, 0), 45)
    plain = np.broadcast_to(plain.mean(axis=(0, 1)) * 0.35 + plain.mean(axis=1, keepdims=True) * 0.65, up.shape)
    w = np.clip(np.linspace(0, 1, n), 0, 1) ** 1.6  # weight of the pattern, top -> seam
    top = plain * (1 - w[:, None, None]) + up * w[:, None, None]
    # a sprinkle of stars over the plain part, so it isn't empty
    rng = np.random.default_rng(7)
    k = int(top.shape[0] * top.shape[1] / 900)
    ys, xs = rng.integers(0, n, k), rng.integers(0, top.shape[1], k)
    br = rng.uniform(90, 230, k) * (1 - w[ys])
    for y, x, b in zip(ys, xs, br):
        top[y, x] = np.maximum(top[y, x], [b, b * 0.95, b * 0.8])
    a = np.concatenate([top, a], axis=0)
    return Image.fromarray(a.clip(0, 255).astype(np.uint8)).convert("RGBA")


def placed_rgba(key, file, scale):
    if key == "sky":
        im = sky_lotus()
    else:
        im = Image.open(os.path.join(OUT, f"keyed-{file}.png")).convert("RGBA")
    if key in FLIPPED:
        im = im.transpose(Image.FLIP_LEFT_RIGHT)  # Burnell's, mirrored
    if key == "ridges":
        # the generator drew a thin bright outline along the ridges' skyline:
        # shave it off (pull the edge in past it) and let the skyline soften
        # into the haze, as far hills do
        a = np.array(im)
        al = a[..., 3]
        al = cv2.erode(al, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
        al = cv2.GaussianBlur(al.astype(np.float32), (0, 0), 2.2)
        a[..., 3] = np.minimum(a[..., 3], al.clip(0, 255)).astype(np.uint8)
        im = Image.fromarray(a)
    w, h = round(im.width * scale), round(im.height * scale)
    im = im.resize((w, h), Image.LANCZOS)
    if key == "aurora":
        # softer over the patterned sky, so the filigree reads through it, and
        # its cut bottom edge dissolved (it shows at the hero camera)
        a = np.array(im).astype(np.float32)
        rows = np.where((a[..., 3] > 3).any(1))[0]
        ramp = np.ones(a.shape[0])
        n = 320
        r1 = rows[-1]
        ramp[r1 - n : r1 + 1] = np.linspace(1, 0, n + 1) ** 1.5
        a[..., 3] *= AURORA_ALPHA * ramp[:, None]
        im = Image.fromarray(a.clip(0, 255).astype(np.uint8))
    if key == "palms":
        # its top is cut by the canvas: feather it, so as the camera climbs
        # (and the palms drop away below) the canopy fades into the dark
        a = np.array(im)
        n = 220
        ramp = np.linspace(0, 1, n) ** 1.6
        a[:n, :, 3] = (a[:n, :, 3] * ramp[:, None]).astype(np.uint8)
        # its bottom too: above the landing the palms hold the landing's
        # height and the plants that hide their feet are far below, so on a
        # full 9:16 frame the trunks would end in a hard line; let them
        # dissolve into the mist instead
        m = 360
        rows = np.where((a[..., 3] > 3).any(1))[0]
        r1 = rows[-1]
        fade = np.linspace(1, 0, m + 1) ** 1.2
        a[r1 - m : r1 + 1, :, 3] = (a[r1 - m : r1 + 1, :, 3] * fade[:, None]).astype(np.uint8)
        im = Image.fromarray(a)
    return im


def render(cam, layers, H=int(STAGE_H), only=None):
    """The stack at a camera (cam = world y of the stage top), 1080 x H."""
    out = Image.new("RGBA", (WW, H), (3, 4, 10, 255))
    for key, im, x, y, d in layers:
        if only and key not in only:
            continue
        off = C0 + (cam - C0) * d
        sy = round(y - off)
        tmp = Image.new("RGBA", (WW, H), (0, 0, 0, 0))
        tmp.paste(im, (round(x), sy), im)
        out.alpha_composite(tmp)
    return out


def coverage_holes(cam, layers, H=int(STAGE_H)):
    """Fraction of the stage not covered (alpha < 0.98) by the stack."""
    acc = np.zeros((H, WW), np.float32)
    for key, im, x, y, d in layers:
        off = C0 + (cam - C0) * d
        a = np.array(im)[..., 3].astype(np.float32) / 255
        sy, sx = round(y - off), round(x)
        y0, y1 = max(0, sy), min(H, sy + a.shape[0])
        x0, x1 = max(0, sx), min(WW, sx + a.shape[1])
        if y1 <= y0 or x1 <= x0:
            continue
        acc[y0:y1, x0:x1] = acc[y0:y1, x0:x1] + a[y0 - sy:y1 - sy, x0 - sx:x1 - sx] * (1 - acc[y0:y1, x0:x1])
    return acc < 0.98


def stage_align():
    layers = []
    for key, file, scale, x, y, d in PLACE:
        layers.append((key, placed_rgba(key, file, scale), x, y, d))
    land = render(C0, layers).convert("RGB")
    land.save(os.path.join(OUT, "composite-landing.png"))
    mast = Image.open(src("Diego mobile master v2.png")).convert("RGB").resize((WW, 1919), Image.LANCZOS)
    m = Image.new("RGB", (WW, int(STAGE_H)), (3, 4, 10))
    m.paste(mast, (0, round(-C0)))
    cmp_ = Image.new("RGB", (WW * 2 + 20, int(STAGE_H)), (60, 60, 60))
    cmp_.paste(land, (0, 0))
    cmp_.paste(m, (WW + 20, 0))
    cmp_.resize((cmp_.width // 3, cmp_.height // 3)).save(os.path.join(OUT, "compare-landing.jpg"), quality=86)
    for name, cam in (("hero", C0 - HERO_UP), ("mid", C0 - HERO_UP / 2)):
        render(cam, layers).convert("RGB").resize((360, 640)).save(os.path.join(OUT, f"composite-{name}.jpg"), quality=86)
    # gaps: every camera from the hero to the bottom, in steps
    print("gap scan (hole px per camera):")
    worst = []
    for cam in np.arange(C0 - HERO_UP, C0 + 601, 25):
        holes = coverage_holes(cam, layers)
        n = int(holes.sum())
        if n:
            ys, xs = np.where(holes)
            worst.append((cam, n, int(ys.min()), int(ys.max()), int(xs.min()), int(xs.max())))
    for w in worst[:40]:
        print("  cam %.0f (landing %+.0f): %d px, rows %d-%d cols %d-%d" % (w[0], w[0] - C0, w[1], w[2], w[3], w[4], w[5]))
    if not worst:
        print("  none")
    return layers


# ---------------------------------------------------------------- grading
GRADE_STRENGTH = 0.55
CLOUDS = set(CLOUD_KEYS) | set(SOFT_KEYS) | {f"part-{i}" for i in range(1, 15) if i != 11} | {"cloud-far"}
SKY_GROUP = {"sky", "aurora"} | CLOUDS


def _lab(rgb_u8):
    return cv2.cvtColor(rgb_u8, cv2.COLOR_RGB2LAB).astype(np.float32)


def ownership(cam, layers, H=int(STAGE_H)):
    """For each layer, the stage pixels where it shows (its share > 0.8)."""
    rem = np.ones((H, WW), np.float32)  # what's still uncovered, front to back
    own = {}
    for key, im, x, y, d in reversed(layers):
        off = C0 + (cam - C0) * d
        a = np.zeros((H, WW), np.float32)
        arr = np.array(im)[..., 3].astype(np.float32) / 255
        sy, sx = round(y - off), round(x)
        y0, y1 = max(0, sy), min(H, sy + arr.shape[0])
        x0, x1 = max(0, sx), min(WW, sx + arr.shape[1])
        if y1 > y0 and x1 > x0:
            a[y0:y1, x0:x1] = arr[y0 - sy:y1 - sy, x0 - sx:x1 - sx]
        own[key] = a * rem
        rem = rem * (1 - a)
    return own


def aurora_violet(im):
    """The aurora as the palette has it (BUILD_PROMPT: aurora violet, a little
    teal): M02b came painted green-teal, so its greens and cyans turn to
    violet and lavender, keeping each streak's brightness and texture; its few
    blues lean violet too. Alpha (its light) is untouched."""
    arr = np.array(im)
    hsv = cv2.cvtColor(np.ascontiguousarray(arr[..., :3]), cv2.COLOR_RGB2HSV).astype(np.float32)
    h = hsv[..., 0] * 2  # degrees
    g = (h >= 90) & (h < 235)  # greens, cyans, blues
    nh = np.where(g, 268 + (h - 170) * 0.32, h)  # -> ~247 (blue-violet) .. ~290 (violet)
    hsv[..., 0] = (nh % 360) / 2
    hsv[..., 1] = np.where(g, hsv[..., 1] * 0.92, hsv[..., 1])
    hsv[..., 2] = np.where(g, np.minimum(255, hsv[..., 2] * 1.08), hsv[..., 2])  # violet reads darker than green
    arr[..., :3] = cv2.cvtColor(np.clip(hsv, 0, 255).astype(np.uint8), cv2.COLOR_HSV2RGB)
    return Image.fromarray(arr)


def sky_grade(im):
    """The sky group's fixed calm grade: less magenta, a touch darker, deeper blue."""
    arr = np.array(im)
    lab = _lab(np.ascontiguousarray(arr[..., :3]))
    lab[..., 0] *= 0.92
    lab[..., 1] = 128 + (lab[..., 1] - 128) * 0.70
    lab[..., 2] = 128 + (lab[..., 2] - 128) * 0.95 - 3
    arr[..., :3] = cv2.cvtColor(np.clip(lab, 0, 255).astype(np.uint8), cv2.COLOR_LAB2RGB)
    return Image.fromarray(arr)


def cloud_night(im, d, key=""):
    """The ornate clouds are painted bright (lit for a sunset): dim them into
    the night. Darker and bluer the farther they are (lower depth), the gold
    kept but quieter, and a little see-through so the sky breathes through."""
    arr = np.array(im)
    if key in PARTING or key == "cloud-far":
        # Burnell's parting clouds: his opacities (far .85, middle .9, near
        # .95), only lightly calmed (the art is painted for the night)
        lab = _lab(np.ascontiguousarray(arr[..., :3]))
        lab[..., 0] *= 0.94
        lab[..., 1] = 128 + (lab[..., 1] - 128) * 0.92
        lab[..., 2] = 128 + (lab[..., 2] - 128) * 0.92
        arr[..., :3] = cv2.cvtColor(np.clip(lab, 0, 255).astype(np.uint8), cv2.COLOR_LAB2RGB)
        op = 0.8 + 0.15 * min(1.0, PARTING[key][1]) if key in PARTING else 0.8  # his .85 / .9 / .95
        al = arr[..., 3] * op
        if key.startswith("cloud-bank"):
            # the banks' flat painted bottoms dissolve into mist
            rows = np.where((arr[..., 3] > 8).any(1))[0]
            r0, r1 = rows[0], rows[-1]
            n = max(2, int((r1 - r0) * 0.45))
            ramp = np.ones(arr.shape[0])
            ramp[r1 - n : r1 + 1] = np.linspace(1, 0, n + 1) ** 1.3
            ramp[r1 + 1 :] = 0
            al = al * ramp[:, None] * 0.92
        arr[..., 3] = al.astype(np.uint8)
        return Image.fromarray(arr)
    far = np.clip((0.47 - d) / 0.21, 0, 1)  # 0 near (.45) .. 1 far (.28)
    lab = _lab(np.ascontiguousarray(arr[..., :3]))
    # the soft set was painted night-lit already: dimmed less
    lab[..., 0] *= (0.84 if key in SOFT_KEYS or key.startswith("part-") else 0.66) - 0.14 * far
    lab[..., 1] = 128 + (lab[..., 1] - 128) * (0.8 - 0.2 * far) + 2 * far
    lab[..., 2] = 128 + (lab[..., 2] - 128) * (0.8 - 0.25 * far) - 8 - 8 * far
    arr[..., :3] = cv2.cvtColor(np.clip(lab, 0, 255).astype(np.uint8), cv2.COLOR_LAB2RGB)
    al = arr[..., 3] * (0.94 - 0.18 * far)
    if key.startswith("cloud-bank") or key.startswith("cloud-puff") or key == "cloud-tower":
        # their flat painted bottoms read as a hard line over the sky:
        # dissolve the lowest part of each into mist
        rows = np.where((arr[..., 3] > 8).any(1))[0]
        if len(rows):
            r0, r1 = rows[0], rows[-1]
            n = max(2, int((r1 - r0) * (0.45 if key.startswith("cloud-bank") else 0.3)))
            ramp = np.ones(arr.shape[0])
            ramp[r1 - n : r1 + 1] = np.linspace(1, 0, n + 1) ** 1.3
            ramp[r1 + 1 :] = 0
            al = al * ramp[:, None]
    arr[..., 3] = al.astype(np.uint8)
    return Image.fromarray(arr)


def stage_grade(layers):
    """Match each layer to its region of the master in Lab (mean/std, part
    strength), so the stack reads as one calm moonlit painting."""
    land = np.array(render(C0, layers).convert("RGB"))
    mast = np.array(Image.open(src("Diego mobile master v2.png")).convert("RGB").resize((WW, 1919), Image.LANCZOS))
    m = np.zeros_like(land)
    top = round(-C0)
    m[top:top + 1919] = mast[: int(STAGE_H) - top]
    inside = np.zeros(land.shape[:2], bool)
    inside[top:] = True
    # the master's star, rays and geometry are code elements here: keep them
    # out of the sky statistics
    yy, xx = np.mgrid[: land.shape[0], :WW]
    inside &= (yy - STAR[1] + C0) ** 2 + (xx - STAR[0]) ** 2 > 430 ** 2
    own = ownership(C0, layers)
    L_land, L_m = _lab(land), _lab(m)
    groups = {k: [k] for k, *_ in layers}
    groups["clouds"] = [k for k in CLOUDS if k in groups]
    stats = {}
    for g, keys in groups.items():
        if g in CLOUDS:
            continue
        w = sum(own[k] for k in keys)
        sel = (w > 0.8) & inside
        if sel.sum() < 2000:
            continue
        a, b = L_land[sel], L_m[sel]
        stats[g] = (a.mean(0), a.std(0) + 1e-3, b.mean(0), b.std(0) + 1e-3, int(sel.sum()))
    out = []
    for key, im, x, y, d in layers:
        if key in CLOUDS:
            out.append((key, cloud_night(im, d, key), x, y, d))
            print("grade %-9s (night cloud grade)" % key)
            continue
        if key in SKY_GROUP:
            # the master's sky corners are palm fronds and its centre is the
            # star, so its statistics don't describe a sky: a fixed calm grade
            # (less magenta, a touch darker, deeper blue) instead
            out.append((key, sky_grade(aurora_violet(im) if key == "aurora" else im), x, y, d))
            print("grade %-9s (fixed sky grade)" % key)
            continue
        g = {"jaguar": "stream"}.get(key, key)
        if g not in stats:
            out.append((key, im, x, y, d))
            print("grade", key, "(no region in the master: as painted)")
            continue
        mu_s, sd_s, mu_m, sd_m, n = stats[g]
        ratio = np.clip(sd_m / sd_s, 0.6, 1.4)
        arr = np.array(im)
        lab = _lab(np.ascontiguousarray(arr[..., :3]))
        shift = np.clip(mu_m - mu_s, [-15, -10, -14], [15, 10, 14])
        new = (lab - mu_s) * ratio + mu_s + shift
        lab = lab + GRADE_STRENGTH * (new - lab)
        rgb = cv2.cvtColor(np.clip(lab, 0, 255).astype(np.uint8), cv2.COLOR_LAB2RGB)
        arr[..., :3] = rgb
        out.append((key, Image.fromarray(arr), x, y, d))
        print("grade %-9s L %5.1f->%5.1f  a %5.1f->%5.1f  b %5.1f->%5.1f  (%d px)" % (key, mu_s[0], mu_m[0], mu_s[1], mu_m[1], mu_s[2], mu_m[2], n))
    return out


# ---------------------------------------------------------------- export
WIDTHS = (1080, 750)
Z = [k for k, *_ in PLACE]  # paint order, back to front
PALM_OUT = 70  # world units each palm sits further out than painted (less of them in view)
BOTTOM_DOWN = 320.0  # the last camera: this far below the landing
# the hero mountain's peak: keyed-mountain's top pixel (512, 415) placed at S0
SUMMIT = (512 * 1.0546875, 88 + 415 * 1.0546875)
# waterfall strips, measured on the landing composite (stage px at the landing
# camera, x0 x1 y0 y1) and the layer that owns each; written in world units
_FALLS_STAGE = [
    ((155, 220, 935, 1100), "lake", True),  # the two side falls, with mist
    ((850, 915, 945, 1105), "lake", True),
    ((440, 460, 775, 880), "mountain", False),  # the mountain's thin falls
    ((480, 500, 760, 860), "mountain", False),
    ((240, 260, 835, 910), "mountain", False),
    ((630, 660, 815, 990), "mountain", True),
    ((690, 710, 775, 840), "mountain", False),
    ((700, 712, 880, 950), "mountain", False),
    ((550, 565, 905, 1000), "mountain", False),
]
FALLS = [{"x0": a, "x1": b, "y0": c + C0, "y1": d + C0, "depth": dict((k, dd) for k, _, _, _, _, dd in PLACE)[lay], "mist": mist}
         for (a, b, c, d), lay, mist in _FALLS_STAGE]


# The clouds at the hero camera: spread through the middle of the view, then
# parting to the sides (their PLACE spots) as the camera comes down, like
# Burnell's trees. Stage px at the hero camera: left, top, scale (of PLACE's).
# Not a row of equals: the tall spiral cumulus is oversized and runs off the
# right edge, the others overlap it and each other at different sizes.
CLOUD_HERO = {
}

# Burnell's parting clouds (burnellwebsite WorldHome.jsx PARTING_CLOUDS), his
# 941-wide canvas scaled by 1080/941: gathered in the middle at the opening,
# covering the North Star, at three distances; each parts to its side (dir)
# and rises as you scroll, the near ones bigger and faster
# (PhoneWorldV2.jsx). key: (dir, tier, left, top, width) in stage px.
B = WW / 941.0
PARTING = {
    # his table, mirrored (x -> 941 - x - w, each to the other side)
    "part-1": (1, 0.35, (941 - 400 - 300) * B, 470 * B, 300 * B),  # far, small
    "part-2": (-1, 0.35, (941 - 580 - 320) * B, 560 * B, 320 * B),  # far, medium
    # part-3, -5, -8, -10, -13 and -14 sit where the painted clouds are in the
    # dragonfly's wings in the transition's middle frame, so the world seen
    # through the wings is the world the transition lands on
    # (docs/transition/phone-dragonfly-keyframe-1080x1920.png)
    "part-3": (1, 0.65, 380, 850, 490),  # middle, large (was Burnell's, mirrored)
    "part-4": (-1, 0.65, (941 - 660 - 400) * B, 790 * B, 400 * B),  # middle, small
    "part-5": (1, 1.0, 190, 1050, 740),  # near, medium: the long low row
    "part-6": (-1, 1.0, (941 - 620 - 680) * B, 1120 * B, 680 * B),  # near, large
    # more, so it isn't a tidy six: other spots, bigger and smaller,
    # overlapping (left, top, width in stage px)
    "part-7": (1, 0.5, 560, 470, 560),  # the soft tower, right of the star, over it
    "part-8": (1, 0.65, 750, 995, 380),  # right, middle
    "part-9": (-1, 0.25, 120, 250, 190),  # tiny, far, high left
    "part-10": (1, 0.45, 620, 630, 470),  # soft puffs, big, upper right
    "part-13": (1, 0.3, 500, 680, 270),  # small, by the star's lower right
    "part-14": (-1, 0.4, 290, 795, 300),  # small, left of the middle
    "part-12": (-1, 0.4, -70, 430, 300),  # soft puffs, left
    # and the rest part too: Burnell's far cloud, and the long low banks by
    # the mountains, one to each side, reaching far enough to leave the frame
    "cloud-far": (1, 0.3, (941 - 320 - 200) * B, 110 * B, 200 * B),
    "cloud-bank-2": (1, 1.6, -200, 1170, 1568),
    "cloud-bank-1": (-1, 1.6, -260, 1300, 1588),
}
# each parts toward the side it starts on (left of the middle to the left,
# right of it to the right)
for _k, (_d, _t, _x, _y, _w) in list(PARTING.items()):
    if not _k.startswith("cloud-bank"):  # the banks span the width: one each way, as set
        PARTING[_k] = (-1 if _x + _w / 2 < WW / 2 else 1, _t, _x, _y, _w)
# flipped left-right: his six and the far one (mirrored), and some of ours
FLIPPED = {"part-1", "part-2", "part-3", "part-4", "part-5", "part-6", "cloud-far", "part-10"}
# drawn at Burnell's widths (the art is painted to his shapes)
PART_GROW = 1.0
for _k, (_d, _t, _x, _y, _w) in list(PARTING.items()):
    PARTING[_k] = (_d, _t, _x - _w * (PART_GROW - 1) / 2, _y - _w * (PART_GROW - 1) / 5, _w * PART_GROW)


def cloud_hero(key, d):
    """A cloud's hero place in world units: x, y, scale."""
    hx, hy, hs = CLOUD_HERO[key]
    return hx, hy + C0 + (-HERO_UP) * d, hs


def _sprites(key, im, x, y, crop=True):
    """Crop a placed layer to what is visible in the 1080-wide world, and split
    it where a wide empty band runs top to bottom (palms: two sides)."""
    a = np.array(im)
    x0 = max(0, -round(x)) if crop else 0
    x1 = min(a.shape[1], WW - round(x)) if crop else a.shape[1]
    a = a[:, x0:x1]
    ox = round(x) + x0
    al = a[..., 3]
    cols = (al > 3).any(0)
    rows = (al > 3).any(1)
    if not rows.any():
        return []
    r0, r1 = np.where(rows)[0][[0, -1]]
    parts = []
    xs = np.where(cols)[0]
    gaps = np.where(np.diff(xs) > 160)[0]
    bounds = [xs[0]] + [v for g in gaps for v in (xs[g] + 1, xs[g + 1])] + [xs[-1] + 1]
    for i in range(0, len(bounds), 2):
        c0, c1 = bounds[i], bounds[i + 1]
        sub = a[r0 : r1 + 1, c0:c1]
        rr = np.where((sub[..., 3] > 3).any(1))[0]
        sub = sub[rr[0] : rr[-1] + 1]
        parts.append((Image.fromarray(sub), ox + c0, round(y) + r0 + rr[0]))
    return parts


def stage_export(layers):
    """WebP sprites at each width, the layout JSON and the reveal stills."""
    for f in os.listdir(PUB):
        if f.endswith(".webp") or f.endswith(".jpg"):
            os.remove(os.path.join(PUB, f))
    for key, im, x, y, d in layers:
        if key in PARTING:
            _, _, px_, py_, pw_ = PARTING[key]
            CLOUD_HERO[key] = (round(px_, 1), round(py_, 1), pw_ / im.width)

    sprites, total = [], {w: 0 for w in WIDTHS}
    for key, im, x, y, d in layers:
        cloud = key in CLOUD_HERO
        for i, (sub, sx, sy) in enumerate(_sprites(key, im, x, y, crop=not cloud)):
            if key == "palms":
                sx += (-1 if sx < WW / 2 else 1) * PALM_OUT
            name = key if i == 0 else f"{key}-{i + 1}"
            opaque = key == "sky"
            px = sub  # the pixels saved; sub's size is the sprite's size in world units
            if cloud and CLOUD_HERO[key][2] > 1:
                # shown bigger than placed at the hero camera: saved at that size, so it stays sharp
                hs = CLOUD_HERO[key][2]
                sc = dict((k_, sc_) for k_, _, sc_, *_ in PLACE)[key]
                fi = dict((k_, f_) for k_, f_, *_ in PLACE)[key]
                px = cloud_night(placed_rgba(key, fi, sc * hs), d, key)
                px = _sprites(key, px, 0, 0, crop=False)[0][0]
            for w in WIDTHS:
                f = w / WW
                r = px.width / sub.width
                out = px.resize((max(1, round(sub.width * f * r)), max(1, round(sub.height * f * r))), Image.LANCZOS)
                path = os.path.join(PUB, f"{name}-{w}.webp")
                if opaque:
                    out.convert("RGB").save(path, quality=82, method=6)
                else:
                    out.save(path, quality=85, method=6, exact=False)
                total[w] += os.path.getsize(path)
            print("  %-12s %5d x %-5d at (%5d, %5d) depth %.2f  %4d KB / %4d KB" % (
                name, sub.width, sub.height, sx, sy, d,
                os.path.getsize(os.path.join(PUB, f"{name}-1080.webp")) // 1024,
                os.path.getsize(os.path.join(PUB, f"{name}-750.webp")) // 1024))
            sp = {"key": name, "layer": key, "x": int(sx), "y": int(sy), "w": sub.width, "h": sub.height, "depth": d}
            if cloud:
                hx, hy, hs = cloud_hero(key, d)
                sp["hero"] = {"x": hx, "y": round(hy, 1), "s": round(hs, 4)}
                if key in PARTING:
                    sp["part"] = {"dir": PARTING[key][0], "tier": PARTING[key][1]}
            sprites.append(sp)
    for w in WIDTHS:
        print("  total at %d: %d KB" % (w, total[w] // 1024))
    # the phone opens straight on the hero camera (no drift): the reveal
    # stills (the transition's last frame, sharp and soft) are the opening
    # view, and the hero's rest is the same view blurred (Burnell's landing:
    # blurred and dimmed under the emblem and the words). The clouds cover the
    # North Star there, so no glow is painted in.
    cam = C0 - HERO_UP
    # the palms as the page holds them above the landing (PhoneWorldV2.jsx):
    # in place, at the landing's height, framing the view from the first frame
    hl = []
    for key, im, x, y, d in layers:
        if key == "palms":
            for sub, sx, sy in _sprites(key, im, x, y):
                sx += (-1 if sx < WW / 2 else 1) * PALM_OUT
                hl.append((key, sub, sx, sy + (C0 + (cam - C0) * d) - C0, d))
        elif key in CLOUD_HERO:
            sub, sx, sy = _sprites(key, im, x, y, crop=False)[0]
            hx, hy, hs = cloud_hero(key, d)
            sub = sub.resize((round(sub.width * hs), round(sub.height * hs)), Image.LANCZOS)
            hl.append((key, sub, hx, hy, d))
        else:
            hl.append((key, im, x, y, d))
    hero = render(cam, hl).convert("RGB")
    hero.save(os.path.join(PUB, "landing.jpg"), quality=84, optimize=True, progressive=True)
    hero.resize((540, 960), Image.LANCZOS).filter(ImageFilter.GaussianBlur(9)).save(
        os.path.join(PUB, "landing-soft.jpg"), quality=78, optimize=True)
    hero.resize((540, 960), Image.LANCZOS).filter(ImageFilter.GaussianBlur(7)).save(
        os.path.join(PUB, "hero-soft.jpg"), quality=78, optimize=True)
    print("  hero-soft.jpg %d KB" % (os.path.getsize(os.path.join(PUB, "hero-soft.jpg")) // 1024))
    print("  landing.jpg %d KB, landing-soft.jpg %d KB" % (
        os.path.getsize(os.path.join(PUB, "landing.jpg")) // 1024, os.path.getsize(os.path.join(PUB, "landing-soft.jpg")) // 1024))
    data = {
        "_note": "Written by scripts/process_mobile_world_v2.py. World units: 1080 wide, y down from the master's top.",
        "world": {"w": WW, "stageH": STAGE_H},
        "star": {"x": STAR[0], "y": STAR[1], "frac": STAR_FRAC},
        "camera": {"landing": C0, "hero": C0 - HERO_UP, "bottom": C0 + BOTTOM_DOWN},
        "summit": {"x": SUMMIT[0], "y": SUMMIT[1], "depth": 0.62},
        "falls": FALLS,
        "widths": list(WIDTHS),
        "sprites": sprites,
    }
    with open(DATA, "w") as fh:
        json.dump(data, fh, indent=1)
    print("wrote", os.path.relpath(DATA, ROOT))


if __name__ == "__main__":
    stage = sys.argv[sys.argv.index("--stage") + 1] if "--stage" in sys.argv else "all"
    if stage in ("key", "all"):
        stage_key()
    if stage in ("align", "grade", "export", "all"):
        layers = stage_align()
    if stage in ("grade", "export", "all"):
        graded = stage_grade(layers)
    if stage in ("export", "all"):
        stage_export(graded)
    if stage in ("grade", "all"):
        land = render(C0, graded).convert("RGB")
        land.save(os.path.join(OUT, "composite-landing-graded.png"))
        mast = Image.open(src("Diego mobile master v2.png")).convert("RGB").resize((WW, 1919), Image.LANCZOS)
        m = Image.new("RGB", (WW, int(STAGE_H)), (3, 4, 10))
        m.paste(mast, (0, round(-C0)))
        cmp_ = Image.new("RGB", (WW * 2 + 20, int(STAGE_H)), (60, 60, 60))
        cmp_.paste(land, (0, 0))
        cmp_.paste(m, (WW + 20, 0))
        cmp_.resize((cmp_.width // 3, cmp_.height // 3)).save(os.path.join(OUT, "compare-graded.jpg"), quality=86)
