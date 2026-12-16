# Scroll-World Playbook — Diego Yirath

This document covers how Diego's Home is built: the portal, the flight, the North Star, the
painted world and the story. It follows Burnell's engine and Sierra Marin's interaction
model, and the timings come from Trevor's approved prototype (`prototype/index.html` in
the build package). Soleil's playbook covers the rules learned before this build. This
one records what is specific to Diego's world.

There are two stages. Computers and landscape tablets use the 16:9 stage. Touch screens in
portrait use the phone's own 9:16 stage, with its own loop, clip, landing frame, camera and
timings. The phone plan is in `docs/MOBILE_ADDENDUM.md` and `docs/MOBILE_TRANSITION.md`,
which replace the brief's original phone section (cover-fit 16:9 plus a pull-back).

---

## 1. Where everything lives

| What | File |
|---|---|
| The whole experience: portal, intro timeline, swap, hero, descent, chapters, frame loop | `frontend/src/components/site/DiegoWorld.jsx` |
| WebGL intro (dissolve, specks, star flare, painted reveal) and `TIMING`, one config per device | `frontend/src/components/site/home/introGL.js` |
| Stage and world framing (16:9 stage; the phone's 9:16 stage; a narrow computer window's pull-back) | `frontend/src/components/site/home/layout.js` |
| Living elements (stars, birds, water, mist, moths, fireflies, glows, the jaguar) | `frontend/src/components/site/home/LivingWorld.jsx` |
| Layer list, depths, media paths, camera stops (`WORLD.phone`, `INTRO_MEDIA.phone` for phones) | `frontend/src/data/site.js` (`WORLD`, `INTRO_MEDIA`) and `frontend/src/data/worldLayers.json` |
| Phone tilt and mouse parallax | `frontend/src/hooks/useTilt.js` |
| Home CSS (`.world-*`, `.lw-*`, `.portal-*`) | `frontend/src/index.css` |
| Web copies of the media | `frontend/public/diego-*` |
| Builds the web copies from the masters | `tools/build_web_assets.py` |
| Layer-authoring scripts from the package (separation, compositing check) | `tools/build.py`, `tools/comp.py` |
| Masters | branch `source-archive` |

## 2. The flow

1. **Portal.** The loop video plays with Diego's cutout over it. The North Star is locked at
   (0.5006, 0.0829) of the 16:9 stage and at (0.5, 0.2435) of the phone stage. On phones
   Diego is the same cutout, placed at left 193, top 660, 829×1260 on a 1080×1920 stage.
   His feet run off the bottom. It is baked into `diego-portal-cutout-mobile.webp` (the
   full stage) so the dissolve and the stardust work unchanged.
   - Computers: "Follow the North Star" top right with "Click to enter" under it; a click
     anywhere (or Enter/Space) starts the flight. A click, not a scroll, because only a
     click lets a browser start the song (`INTRO_MEDIA.song`; null until Diego has a
     clip, then an `<audio>` and a Sound on/off button appear).
   - Phones and tablets: a "Follow the North Star" pill.
2. **Flight.** This is one timeline of a virtual time `t`. At `t = 0` the loop crossfades
   to the flight (0.25s), then pauses. Each device's times are in `TIMING` (`introGL.js`):

   | | Computers (7.04s clip) | Phones (5.04s clip) |
   |---|---|---|
   | Dissolve | 0.8s | 0.6s |
   | Specks born over | 0.72s | 0.54s |
   | Specks travel | 1.5s | 0.85s |
   | Flare builds from | 0.9s | 0.51s |
   | Flare peak | 2.22s | 1.39s |
   | Flare fade | 0.4s | 0.25s (gone ~1.64s, before the leaves cross the star at ~1.62–1.75s) |
   | Veil (to 40%) | 5.4 → 7.4s | 3.6 → 5.3s |
   | Soft last frame | 6.7 → 7.5s | 4.75 → 5.4s |
   | Hero fades in from | 5.6s | 3.8s |
   | Reveal starts | 8.8s (the hero read) | 7.0s |
   | Reveal length | 3.4s | 3.0s |
   | World ready (swap) | 12.4s | 10.2s |

   The reveal's look (swirl, twist, roughness, fractal light, rim, opacity ramp, clearing
   flare) is the same on both. The shader's distance aspect follows the stage (16/9 or
   9/16).
   - **Fireflies:** a few slow ones drift low over the flight once the push is underway
     (never near the star). The clip has none on purpose. After the swap they ride with
     the clearing and fade out over 1–3.5s while the world's own fireflies take over.
   - Every device: `t` is the video's own clock after the click or tap (wall clock once
     it ends). Nothing is scrubbed.
3. **The rest.** As the flight ends, a veil (`DIM` 0.6) darkens it and a blurred copy of
   its last frame fades over it (`*-last-soft.jpg`, half size, baked by `blurs()` in the
   build script: no live CSS blur, which stutters on Android). The hero fades in over it.
   Once it's read, the reveal paints the blurred landing (`*-landing-soft.jpg`) behind
   it, still under the veil: the transformation stays half hidden on purpose. Its last
   frame is then held as an image above the world.
4. **Swap (12.4s; phones 10.2s).** The sharp layered world is put in place under the soft
   painting once its layers are in (at most 6s more). "Scroll to explore" appears and
   scroll is free.
5. **Wake.** The first scroll lifts the veil and fades the soft painting off the sharp
   world (1.4s) as the hero leaves. In a narrow computer window the pull-back (§3) runs
   then too (1.6s). Phones have no pull-back.
   - The camera stays at the landing: no rise, no zoom. The world only moves down.
   - "Follow the North Star" is only on the portal: on computers top right, on one line,
     gone as the flight starts; on phones the pill. The hero has no title.
   - The name is in the header wordmark, not in the hero.
   - The layers overscan 1.6% so parallax and tilt never show an edge.
6. **Descent.** Scroll takes the camera down: sky → mountains and waterfall → lake →
   shore → clearing → trunk → forest floor.
   - The jaguar is drawn at 0.66 of its painted size, feet on the same rock (site.js).
   - The jaguar emerges over camera 470→620 (it crossfades from a pre-darkened copy and
     slides out).
   - The descent is 300svh. There is no snap.
7. **Story.** The About chapters scroll in over the forest floor (100svh each), with
   proximity snap only here. They end on the invitation: Join the FAMS, the Artful
   Mastermind and the Music page.

**Colour.** Every painted file is muted by one grade, `GRADE` in
`tools/build_web_assets.py`: 0.55 saturation, a touch warmer, gain 0.96. It is baked
into the layers, jaguar, glow tints and both landing frames, never a CSS filter. The
grade is linear per pixel, so graded layers still stack to the graded landing frame
and the swap stays seamless. To change it, edit `GRADE` and re-run the script.

## 3. The camera

- The layer offset is `C0 + (cam − C0) × depth`, where `C0 = 415.25` (the landing), and
  the bottom at 950. The hero uses the landing camera (no separate hero camera).
- Depths: sky .45, clouds .55; mountains and lake .8 together (the waterfall stays on
  its reflection); shore (with the jaguar) and clearing 1.0 together (the stream and the
  Om stone span both), so the ground rises over the lake on the way down; trunk 1.15,
  foreground 1.35, frame 1.55. Don't split those pairs: the masters are cut-outs with no
  paint behind them, and separate depths tore those things apart.
- Master fixes in the build script: the Om was painted twice (shore and clearing); the
  shore's copy is inpainted out. The stream's water mask took in the Om's carved holes;
  they're cut out of it. The stream shows glints only (re-drawing its own pixels in
  shifted bands looked blocky), and the lake's purple mushrooms have no glow.
- **Phones:** the stage shows a 780-unit-wide window of the canvas from x 123, so
  `k = stageWidth / 780`. The window is 1387 units tall. The landing camera is 125: there,
  every layer lines up into `diego-world-landing-frame-mobile.jpg`, with a mean difference
  of 1.1/255 checked against the layer masters. The hero uses the landing camera too. The bottom camera is 865 (the dark floor; 870 leaves
  one row short at the very bottom). Layer offset is `(125 + (cam − 125) × depth) × k`.
- A narrow computer window: the masters are painted to about 1300 units below the top of the world and are
  near-black beneath. So the world is scaled with `k = max(W/1024, H/1300)`, but no more
  than a 20% side crop, centred on the star. Full width would end in a dead black band
  on tall phones. The descent's bottom is `min(950, max(330, canvasH − 0.8 × unitsTall))`.
- The jaguar follows the descent's progress rather than the camera, so a compressed
  portrait camera can't show it at the landing.

## 4. Loading (Burnell's order)

1. The portal comes first.
2. The flight video for the stage in use is fetched whole into memory as a blob, 800ms
   after the loop is playing (3.5s fallback). If a phone turns before the tap, the stage
   changes and the warm-up runs again for the other set. During the flight the stage is
   locked.
3. Phones fetch the layers when the flight ends. Computers fetch them from the portal on.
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

- `?t=6` jumps the intro to 6s. With `?t`, `window.__diegoSetT(seconds)` steps it from a
  script, which makes frame-exact 60fps recordings of the flight possible.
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

## 8. Phone world v2 (docs/MOBILE_WORLD_V2.md)

Phones (touch, portrait) no longer use WORLD's layers. They get their own world:
`components/site/home/PhoneWorldV2.jsx`, laid out by `src/data/worldMobileV2.json`.
Computers are unchanged.

- **Pipeline:** `python3 scripts/process_mobile_world_v2.py [--stage key|align|grade|export|all]`.
  - It reads `assets/world-mobile-v2/source/` (never modified).
  - It keys magenta (spill-ratio matte plus despill; violet is protected), white for the clouds, and luma for the aurora. The aurora's green-teal is then recoloured violet (`aurora_violet`) before the sky grade.
  - It splits the clouds into sprites (cloud-1 is the single cloud's twin and is not used).
  - It places every layer on the master and grades it in Lab:
    - Ground layers: mean/std transfer at 0.55, with capped shifts.
    - Sky group: one fixed calm grade, because the master's sky corners are palms.
  - It exports WebP at 1080 and 750 wide to `public/world-m2/`, plus `landing.jpg` and `landing-soft.jpg` for the reveal.
- **World units:** 1080 wide, y down from the master's top.
  - Landing C0 = -103.5: the star is at (540, 364), which is (0.5, 0.2435) of the stage.
  - Hero camera = C0 - 1450 (the lotus and star, the clouds through the middle, the mountain's tip at the bottom). Bottom = C0 + 320.
- **Sky:** `M01c sky patterned.png` (the lotus plus mandala/paisley filigree across the sky, after Burnell's patterned sky; refs in `docs/sky-refs/`), scale 0.95 with its star (511, 329) on STAR; its sides are mirrored, and 380 px are added on top (its top rows mirrored, dissolving into plain starry night) for the hero camera. The aurora is drawn at 62% over it so the filigree reads through.
- **Clouds:** Burnell's parting clouds, exactly (his `PARTING_CLOUDS`, scaled 1080/941, mirrored left-right: x → 941 − x − w, sides swapped, sprites flipped; his opacities .85/.9/.95): six at three distances (far behind the mountain, middle in front of it, near in front of everything), plus six more of ours (part-7…12: a tiny far one, soft puffs, the soft tower, a giant near one off the low right edge) for variety, alternating left/right, smaller and higher the farther; at the opening they gather in the middle over the North Star, then each parts to its side by (300 + 650·tier) and rises by (250 + 650·tier) as the camera comes down to the landing (`PARTING` in the script, `s.part` in PhoneWorldV2.jsx). The rest part too: Burnell's far small cloud (by its side, tier .3) and the two long soft banks behind the mountains (bank-2 right, bank-1 left, tier 1.6 so they leave the frame; bottoms feathered to mist). Only a wisp high up stays static. Art: the parting six reuse `M02f clouds burnell shape.png` (his large, medium and small shapes painted for night, with sacred geometry inside; alpha), drawn at his widths; the static ones come from `M02e` (alpha) and `M02c`; all through `cloud_night`.
- **The frame closes in (below the landing):** the palms ride up at 0.35 of their parallax and slide in 110 units from the edges by the bottom; the plants rise a further 110 units. The palms sit 70 units further out than painted (`PALM_OUT`).
- **Sky life:** 22 single stars twinkle on their own (CSS, opacity and scale only) besides the twinkling star canvases, and three shooting stars cross the high sky on long, staggered cycles (13s, 19s, 27s).
- **The story (phones and computers):** as Burnell's: the chapters are held over the world (a fixed overlay) and fade in and out by scroll position (fully in within 0.22 of a screen of their stop, out by 0.5, drifting 24px), the first one screen after the descent; the scroller only holds one empty screen (a snap stop) each. Behind them the world zooms in, nearest layers most (`STORY_ZOOM` 0.5, about the stage's middle, the plants about its bottom).
- **Clouds part by side:** each parting cloud moves toward the side it starts on.
- **No drift:** the phone opens straight on the hero camera, which is the transition video's last frame (`docs/transition/phone-opening-keyframe-1080x1920.png`); `landing.jpg` / `landing-soft.jpg` (the reveal stills) are that view.
- **Clouds:** each has a hero place (CLOUD_HERO in the script, `hero` in the JSON) through the middle of the view; they ease to their PLACE spots at the sides as the camera comes down to the landing, like Burnell's trees.
- **Depths:**

  | Layer | Depth |
  |---|---|
  | sky | .12 |
  | code stars | .10 / .18 / .26 |
  | aurora | .22 |
  | clouds | .28 to .45 |
  | ridges | .50 |
  | mountain | .62 |
  | hills | .75 |
  | lake | .88 |
  | stream + jaguar | 1.0 |
  | plants | 1.2 |
  | palms | 1.35 |

  The palms are drawn behind the plants, as in the master. They never fade or slide: above the landing they are pinned at the landing height (their painted tops are cut), so they frame the view from the very first frame, as Burnell's trees do.
- **Flow on phones:**
  1. The flight and the rest are unchanged. The reveal paints the v2 landing.
  2. At the swap the world wakes at once, and the camera drifts up into the sky (3.2s).
  3. Burnell's landing: as the drift ends, a pre-blurred still of the world at the hero camera (`world-m2/hero-soft.jpg`) and the veil (0.42) come in under the hero: Diego's mark out of a soft blur, the title, his five words, the short intro. The first scroll lifts the blur and the hero together.
  4. Scrolling (460svh) descends from wherever the drift is, to the bottom. A screen-space dark floor rises near the end, then the chapters.
- **Code elements:** a stars canvas (DPR ≤ 2), the North Star (glow, rays, pulse); its sacred geometry is painted into the sky layer (M01c), the summit glow, the aurora shimmer, waterfall flow strips with mist and spray (positions in the JSON), fireflies, and the plant and palm sway.
  - Everything is still under prefers-reduced-motion.
  - Off-screen layers are hidden and paused.
