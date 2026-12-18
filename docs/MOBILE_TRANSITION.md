# Phone transition: the real clip + measured timings

> **Replaced (Dec 2026) by the dragonfly clip:** `diego-transition-mobile-v2.mp4` / `.webm`, 6.96s, made from two Higgsfield (Kling) clips joined with a 3-frame blend: the push through the jungle to a dragonfly (4s), then through its wing into the painted landing (3s). Frames and keyframes are in `docs/transition/`. The clip ends on the painted landing itself, so phones have no veil and no painted reveal any more: the last frame softens into its soft copy (6.9–7.5s) and a short reveal with no flare or rim settles it into `world-m2/landing-soft.jpg`, ready at 8.5s (`TIMING.phone` in `introGL.js`). The star is at the same spot (0.5, 0.2435) through the jungle, so the dissolve, stardust and flare timings below still hold. The rest of this page describes the old 5.04s clip.

Follow-up to `MOBILE_ADDENDUM.md`. Copy `video/diego-transition-mobile.mp4` and `.webm` into the public media next to the desktop transition (keep the original-with-audio file on `source-archive` only). Use these values for phones.

## The clip
- 1080×1920, 24fps, 5.04s (121 frames), audio removed in the web files.
- First frame = `transition-mobile-first-frame.png` (measured difference 2.0/255) and last frame = `transition-mobile-last-frame.png` (2.2/255), so the cuts from the portal loop and into the painted reveal are seamless.
- **The North Star is locked at (540, 468) px = x 0.5, y 0.2437** for the whole clip (tracked frame by frame; it only disappears while leaves pass in front of it).

## What happens in the clip (measured)
- 0.0–1.6s: push through the jungle; the star stays clear.
- **~1.62s: the first leaves start covering the star**; it's mostly hidden 1.75–2.9s.
- ~2.0–2.8s: glowing blue-green mushrooms pass along the floor.
- **~2.9–3.0s: the clearing opens** and the lake, waterfall and aurora appear; the star is clear again from 3.0s.
- 3.0–5.04s: a slow glide to the shore. A vine stays at the right edge (it matches the foliage in the last frame) and never crosses the center.

## Phone timing config (replaces the desktop values on phones)
| Setting | Desktop (7.04s clip) | **Phone (5.04s clip)** |
|---|---|---|
| Dissolve (Diego fades out) | 0.8s | **0.6s** |
| Stardust births spread over | first 0.72s | **first 0.54s** |
| Stardust travel to the star | 1.5s | **0.85s** |
| Star flare builds from | 0.9s | **0.51s** |
| **Star flare peak** | 2.22s | **1.39s** |
| Flare fade-out length | 0.4s | **0.25s** (gone by ~1.64s, as the leaves arrive) |
| Painted reveal starts | 4.4s | **3.1s** (just after the clearing opens) |
| Reveal duration | 4.0s | **3.0s** (ends ~6.1s; the last frame holds ~1s, as on desktop) |
| Swap to the layered world | reveal end + 0.2s | **≈6.3s** |

All other reveal settings (swirl, twist, roughness, fractal light, rim, opacity ramp, clearing flare) are unchanged. Keep every timing in one config object per device.

## Fireflies
The clip has no fireflies, on purpose. Start the code fireflies over the clip once the push begins (keep them away from the star at 0.5/0.2437), and hand them over to the world's fireflies after the reveal.

## Check
Record the phone sequence at 60fps on an iPhone and an Android size. Confirm visually that the flare is fully gone before the leaves cover the star (~1.62s), and that the reveal starts as the lake appears.
