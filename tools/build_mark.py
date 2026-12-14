#!/usr/bin/env python3
"""Diego's mark, from the approved artwork (assets/brand/diego-mark-v2-source.png,
a transparent PNG made in ChatGPT from the first coded mark), to the images the
site serves: the mark, its soft and bright glows (the hero breathes by
crossfading them), a small copy for the header and footer, the favicons and
the Apple touch icon.

    python3 tools/build_mark.py
"""
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "assets", "brand", "diego-mark-v2-source.png")
PUB = os.path.join(ROOT, "frontend", "public")


def mark():
    a = np.array(Image.open(SRC).convert("RGBA")).astype(np.float32)
    # the artwork's background carries a faint gold haze (alpha 1-15): drop it,
    # and stretch what's left so the lines keep their soft edges
    al = np.clip((a[..., 3] - 18) / (255 - 18), 0, 1)
    a[..., 3] = al * 255
    im = Image.fromarray(a.astype(np.uint8))
    x0, y0, x1, y1 = im.getbbox()
    side = max(x1 - x0, y1 - y0)
    pad = round(side * 0.03)
    sq = Image.new("RGBA", (side + 2 * pad, side + 2 * pad), (0, 0, 0, 0))
    sq.alpha_composite(im.crop((x0, y0, x1, y1)), (pad + (side - (x1 - x0)) // 2, pad + (side - (y1 - y0)) // 2))
    return sq


def glow(m, size, blur, color, strength, disc):
    """The mark's light: its shape blurred in one warm colour, over a soft disc."""
    canvas = Image.new("RGBA", (1368, 1368), (0, 0, 0, 0))
    a = Image.new("L", (1368, 1368), 0)
    a.paste(m.resize((720, 720), Image.LANCZOS).getchannel("A"), (324, 324))
    a = a.filter(ImageFilter.GaussianBlur(blur))
    d = Image.new("L", (1368, 1368), 0)
    ImageDraw.Draw(d).ellipse((424, 424, 944, 944), fill=255)
    d = d.filter(ImageFilter.GaussianBlur(120))
    al = np.clip(np.array(a, np.float32) * strength + np.array(d, np.float32) * disc, 0, 255).astype(np.uint8)
    canvas.paste(Image.new("RGBA", canvas.size, color + (255,)), (0, 0), Image.fromarray(al))
    return canvas.resize((size, size), Image.LANCZOS)


def icon(m, size, pad):
    """The mark on midnight, rounded: favicons and the touch icon."""
    bg = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    yy, xx = np.mgrid[:size, :size]
    r = np.hypot(xx - size / 2, yy - size / 2) / (size / 2)
    c0, c1 = np.array([20, 26, 58]), np.array([5, 7, 13])
    col = (c0 + (c1 - c0) * np.clip(r, 0, 1)[..., None]).astype(np.uint8)
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, size - 1, size - 1), radius=round(size * 0.18), fill=255)
    bg.paste(Image.fromarray(col), (0, 0), mask)
    bg.alpha_composite(m.resize((size - 2 * pad, size - 2 * pad), Image.LANCZOS), (pad, pad))
    return bg


if __name__ == "__main__":
    m = mark()
    m.resize((720, 720), Image.LANCZOS).save(os.path.join(PUB, "diego-mark.webp"), quality=86, method=6)
    m.resize((160, 160), Image.LANCZOS).save(os.path.join(PUB, "diego-mark-sm.webp"), quality=92, method=6)
    glow(m, 684, 26, (243, 210, 139), 0.55, 0.3).save(os.path.join(PUB, "diego-mark-glow-soft.webp"), quality=86, method=6)
    glow(m, 684, 18, (255, 236, 196), 0.95, 0.5).save(os.path.join(PUB, "diego-mark-glow-bright.webp"), quality=86, method=6)
    icon(m, 512, 30).save(os.path.join(PUB, "favicon-512.png"), optimize=True)
    icon(m, 180, 10).convert("RGB").save(os.path.join(PUB, "apple-touch-icon.png"), optimize=True)
    i64 = icon(m, 64, 2)
    i64.resize((32, 32), Image.LANCZOS).save(os.path.join(PUB, "favicon-32.png"), optimize=True)
    i64.save(os.path.join(PUB, "favicon.ico"), sizes=[(16, 16), (32, 32), (48, 48)])
    for f in ("diego-mark.webp", "diego-mark-sm.webp", "diego-mark-glow-soft.webp", "diego-mark-glow-bright.webp", "favicon-512.png", "apple-touch-icon.png", "favicon-32.png", "favicon.ico"):
        print("%-28s %5d KB" % (f, os.path.getsize(os.path.join(PUB, f)) // 1024))
