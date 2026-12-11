# Scroll-World Playbook — Diego Yirath

This document covers how Diego's Home is built: the portal, the flight, the North Star, the
painted world and the story. It follows Burnell's engine and Sierra Marin's interaction
model, and the timings come from Trevor's approved prototype (`prototype/index.html` in
the build package). Soleil's playbook covers the rules learned before this build. This
one records what is specific to Diego's world.

---

## 1. Where everything lives

| What | File |
|---|---|
| The whole experience: portal, intro timeline, swap, drift, hero, descent, chapters, frame loop | `frontend/src/components/site/DiegoWorld.jsx` |
| WebGL intro (dissolve, specks, star flare, painted reveal), plus the 2D fallback | `frontend/src/components/site/home/introGL.js` |
| Stage and world framing (16:9 stage centred on the star; portrait pull-back) | `frontend/src/components/site/home/layout.js` |
| Living elements (stars, birds, water, mist, moths, fireflies, glows, the jaguar) | `frontend/src/components/site/home/LivingWorld.jsx` |
| Layer list, depths, media paths, camera stops | `frontend/src/data/site.js` (`WORLD`, `INTRO_MEDIA`) and `frontend/src/data/worldLayers.json` |
| Phone tilt and mouse parallax | `frontend/src/hooks/useTilt.js` |
| Home CSS (`.world-*`, `.lw-*`, `.portal-*`) | `frontend/src/index.css` |
| Web copies of the media | `frontend/public/diego-*` |
| Builds the web copies from the masters | `tools/build_web_assets.py` |
| Layer-authoring scripts from the package (separation, compositing check) | `tools/build.py`, `tools/comp.py` |
| Masters | branch `source-archive` |

## 2. The flow

1. **Portal.** The loop video plays with Diego's cutout over it. The North Star is locked at
   (0.5006, 0.0829) of the painting.
   - Computers: no button. A script line, "Scroll to follow the North Star", and a
     scroll indicator.
   - Phones and tablets: a "Follow the North Star" pill.
2. **Flight.** This is one timeline of a virtual time `t`:
   - `t = 0`: the loop crossfades to the flight (0.25s), then pauses.
   - Diego dissolves (0.8s) into 109 specks that drift into the star (1.5s).
   - The star flares: peak at 2.22s, gone by 2.62s.
   - At 4.4s the painted reveal spreads out from the star (4.0s).
   - Computers: `t = scroll progress × 8.6`, eased, both ways. The video's
     `currentTime = min(t, 7.04)`.
   - Phones: `t` is the video's own clock after the tap (wall clock once it ends).
3. **Swap (8.6s).** The layered world replaces the reveal pixel for pixel. Layers get at
   most 6s to arrive. Meanwhile the reveal's last frame holds, because it is the same
   picture.
4. **Pull-back (portrait only, 0.8–2.4s after the swap).** The 16:9 stage eases out to the
   portrait world (nearly full width, see §3).
5. **Drift.** Hold 1.0s, then the camera rises 3.6s (cosine) to the star.
   - The hero fades in during the drift. It has the mark, summary, script quote, intro, a
     glowing "Follow the North Star" (top right) and "Scroll to explore".
   - The name is in the header wordmark, not in the hero.
   - The world zooms in 4% toward the star so parallax and tilt never show an edge.
6. **Descent.** Scroll takes the camera down: sky → mountains and waterfall → lake →
   shore → clearing → trunk → forest floor.
   - The jaguar emerges over camera 470→620 (it crossfades from a pre-darkened copy and
     slides out).
   - The descent is 300svh. There is no snap.
7. **Story.** The About chapters scroll in over the forest floor (100svh each), with
   proximity snap only here. They end on the invitation: Join the FAMS, the Artful
   Mastermind and the Music page.

## 3. The camera

- The layer offset is `C0 + (cam − C0) × depth`, where `C0 = 415.25` (the landing), with
  the hero at 180 and the bottom at 950.
- Depths: sky .45, clouds .55, mountains .75, lake .9, shore and jaguar 1.0, clearing
  1.15, trunk 1.3, foreground 1.5, frame 1.7.
- Portrait: the masters are painted to about 1300 units below the hero camera and are
  near-black beneath. So the world is scaled with `k = max(W/1024, H/1300)`, but no more
  than a 20% side crop, centred on the star. Full width would end in a dead black band
  on tall phones. The descent's bottom is `min(950, max(330, canvasH − 0.8 × unitsTall))`.
- The jaguar follows the descent's progress rather than the camera, so a compressed
  portrait camera can't show it at the landing.

## 4. Loading (Burnell's order)

1. The portal comes first.
2. The flight video is fetched whole into memory as a blob, 800ms after the loop is
   playing (3.5s fallback).
3. Phones fetch the layers when the flight ends. Computers fetch them while scrubbing.
4. Phone guards:
   - **Stall watch:** if the video clock is stuck for 1200ms, kick it once, then go on
     with the wall clock.
   - **Failsafe:** at 7.04 + 2.5s the world arrives regardless.
5. No WebGL: a plain crossfade (`introGL.js` returns null, and DiegoWorld uses the DOM
   path).

## 5. Living elements

- Every living element sits inside its layer's element, so it moves exactly with its
  ground. Sizes are in `em` (1em = 10 canvas px). Positions are in % of the layer's crop.
- Water (lake shimmer, stream, waterfall) is three small 2D canvases redrawn at 30fps
  through masks. The lake uses the prototype shader's formula.
- Glows (mushrooms, reishi, the mark) are pre-rendered soft and bright images that
  breathe by crossfading opacity. Filters are never animated.
- Twinkles are opacity only.
- Off screen:
  - A group whose `LIVING_BAND` is off screen gets `.lw-away` (`visibility: hidden`).
  - A layer whose box is off screen gets `.is-offscreen`, which pauses its animations.
- Reduced motion: the intro skips to the world, and nothing drifts or twinkles.

## 6. Android and iOS guardrails

- Per frame, only `transform` and `opacity` change. Nothing animates a filter, blur or
  `backdrop-filter`, anywhere on the site.
- Canvas DPR is capped at 2. Phones get the 1080-wide `-m` layers.
- Heights use `svh` and `lvh`. The scroller is fixed. `html.world-home` hides overflow,
  so the URL bar never resizes the world.
- The phone flight is H.264 High@4.0 with bt709 tags and a keyframe every second. It
  carries on past `ended` without a seek.

## 7. Testing

- `?t=6` jumps the intro to 6s.
- Playwright in this container:
  - Desktop 1440×900, iPhone 13, Pixel 7, iPad Pro 11 landscape.
  - Real touch drags through CDP `Input.dispatchTouchEvent`.
  - Frame timing by logging rAF intervals. Count frames over 25ms.
- Headless Chromium has no GPU (SwiftShader). Its numbers exaggerate compositing cost:
  - On desktop the main thread was only ~11% busy while frames were slow.
  - On phones p50 was 16.7ms and p95 16.8–33ms.
  - Use them to compare variants, then check on real phones.
- A/B showed the living elements are the main cost. Remove twinkles or mist first if a
  real Android phone stutters.
