# Addendum to BUILD_PROMPT.md: native phone versions + fireflies

Read this file first, then `MOBILE_TRANSITION.md` (the phone clip's measured timings).

This replaces section 4's "pull-back" plan. Phones now get their **own 9:16 portal and transition**, matched to the painted world. Copy this folder's files into the repo next to the existing assets (web files on `main`, masters on `source-archive`).

## 1. Files

| Path | What |
|---|---|
| `video/diego-portal-loop-mobile.mp4` / `.webm` | Phone portal loop (9:16, seamless). It's 608×1080 for now; a 1080×1920 re-export will replace it under the same name. |
| `video/diego-transition-mobile.mp4` / `.webm` | Phone transition (9:16, 5.04s, no audio). Timings are in `MOBILE_TRANSITION.md`. |
| `video/transition-mobile-first-frame.png` / `-last-frame.png` | First and last frames of the phone transition (posters, checks). |
| `portal/portal-mobile-background-still.png` | Still of the phone portal background (poster). |
| `portal/portal-mobile-preview-with-diego.jpg` | Exactly where Diego stands on phones. |
| `world/diego-world-landing-frame-mobile.jpg` | The painted landing frame on phones: what the phone reveal paints in, equal to the layer stack at the phone landing camera (no jaguar). |

## 2. Phone stage
- Exactly like desktop's 16:9 stage, but **9:16**: a stage `9:16` box, cover-fit to the screen. The portal, transition, reveal canvas and world all live inside it, so everything stays aligned on every phone shape.
- The **North Star sits at x 0.5, y 0.2435 of the 9:16 stage** in the phone loop, both transition frames and the phone landing frame. That alignment is locked.

## 3. Phone portal
- `diego-portal-loop-mobile` background.
- **Diego:** the same `diego-portal-cutout.png` alpha content, cropped to its bounding box and placed at **left 193, top 660, width 829, height 1260 on a 1080×1920 stage** (scale with the stage; feet run off the bottom edge). See the preview.
- The "Follow the North Star" button: **tap to enter** (no scrubbing on touch).

## 4. Phone transition
- On tap: `diego-transition-mobile` plays (blob-preloaded, per the playbooks). The same dissolve, stardust, star flare and painted reveal as desktop, but **retimed for the 5-second clip**: use the measured values in `MOBILE_TRANSITION.md`, kept in one config object.
- The reveal paints `diego-world-landing-frame-mobile.jpg`.

## 5. Phone world camera
- Same layers, depths and formula as desktop, but the stage shows a **780-unit-wide window** of the 1024-unit canvas, centered on the star: `left = 123` units, so `translateX(−123·k)` with `k = stageWidth / 780`.
- Window height = 780 × 16/9 ≈ 1387 units.
- **Landing camera `C0m = 125`.** At `cam = 125` all layers line up into `diego-world-landing-frame-mobile.jpg` (measured).
- Layer offset: `offsetY = (C0m + (cam − C0m) × depth) × k`.
- **Hero (drift up) camera: 60.** Don't go higher: above ~51, the frame layer (depth 1.7) would leave a gap at the top.
- **Bottom camera:** about 870 (the dark area for text). Re-check with `comp.py` for gaps at both extremes using these phone values.
- The same hold (1.0s), drift up (3.6s), hero content and descent as desktop, with the layout adapted for phones.

## 6. Fireflies over the transition (desktop and phone)
- Start a few soft gold fireflies **over the flight video** once it's underway, drifting low in the jungle, **never near the star**, few and slow. They continue seamlessly into the painted world's fireflies after the reveal (the same particle system, handed over). They are **not** in the video itself, on purpose.

## 7. Report back
When this is in, send Trevor: phone screen recordings (iPhone and Android sizes, including Samsung Internet), and a side-by-side of the phone landing frame vs the layer stack at `cam = 125`.
