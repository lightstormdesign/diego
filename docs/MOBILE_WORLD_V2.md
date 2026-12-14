# Diego mobile world v2: new layers + build instructions

This replaces the phone scroll world from `MOBILE_ADDENDUM.md` with a new layered painting in Burnell's style: a visionary night world with gold linework, a jungle cloud-forest mountain under the North Star, and a lake with two waterfalls. **Desktop is unchanged for now.** Its new layers come next.

Use Burnell's parallax engine as the model (`WorldHome.jsx` / `DesktopWorld.jsx`, `docs/SCROLL_WORLD_PLAYBOOK.md` in `lightstormdesign/burnellwebsite`, read-only). The camera **starts high in the night sky** (the hero content lives there) and **descends** through the world to the forest floor, then into the rest of the site.

## 1. Files

Put everything in `assets/world-mobile-v2/source/` and never modify those originals. Write processed output to `assets/world-mobile-v2/layers/`.

| File | Layer | Background |
|---|---|---|
| `Diego mobile master v2.png` | Reference: the approved full painting (941×1672) | n/a |
| `M01 sky backdrop (original with moon).png` | Painted night sky, no stars | opaque |
| `M02a cloud single.png` | 1 cloud | white |
| `M02a clouds set of five.png` | 5 separate clouds | white |
| `M02b aurora.png` | Northern lights | black |
| `M03 far ridges.png` | Far misty ridges | magenta |
| `M04 hero mountain.png` | Central mountain, mist base | magenta |
| `M05 mid hills.png` | Hills in front of the mountain | magenta |
| `M06 waterfall hills and lake.png` | Side hills + both waterfalls + splash + lake | magenta |
| `M07 stream and rocks.png` | Jaguar's rock, boulders, stream, Om stone, log, mushrooms, daisies | magenta |
| `M08 jaguar.png` | Jaguar only | magenta |
| `M09 bottom plants.png` | Monstera, ferns, lupine, star flowers | magenta |
| `M10 frame palms.png` | Left/right palms + top canopy | magenta |

Each layer was painted complete (no holes) and extends past the master's frame, mostly downward. Every element lives on exactly one layer.

## 2. Processing script (`scripts/process_mobile_world_v2.py`)

Make it re-runnable and keep the originals untouched.

1. **Key the backgrounds.**
   - Magenta (#FF00FF) layers: chroma-key with **despill**, so no pink fringe on edges, glows, mist or the gold rims. Check the edges at 200% zoom.
   - Clouds on white: key the white out cleanly around the gold edges.
   - Aurora on black: convert luminance to alpha (unpremultiplied), so it can be blended as light. Alternatively keep the black and render it with `mix-blend-mode: screen`. Pick whichever looks better over the backdrop.
2. **Clouds become six separate sprites.** Split the set-of-five image into its five clouds by connected components on the keyed alpha, each cropped with padding and kept whole, plus the single cloud. These are clouds on a transparent background, so splitting leaves no holes. Two of them are similar (big spiral bank): never show those two on screen at the same time.
3. **Align layers 3–9 to the master.** Each layer's painting area sits inside a bigger canvas at an inexact scale. Solve the scale and offset for each by feature-matching to `Diego mobile master v2.png` (ORB/SIFT plus RANSAC on the overlapping content). The goal is a composite at the landing camera that looks like the master. Exact pixel match isn't required: **the layers are now the source of truth**, not the master.
   - **Jaguar:** place him standing on the big mossy boulder at the top right of the stream layer, where the stream meets the lake. Give him the same depth as layer 7 so he never slides off it.
   - **Sky, aurora, clouds:** place by eye around the North Star's position, keeping the center around the star open.
4. **Grade.** The generated layers are brighter and more saturated than the master. Match each layer to its region of the master in Lab (mean/std, moderate strength) so the stack reads as one calm moonlit painting. Gold stays the only warm color, with no rainbow.
5. **Export WebP** with alpha, quality about 85, at two widths (1080 and 750). Log file sizes.

## 3. Depth stack (back to front, starting points, then tune)

| Depth | Element |
|---|---|
| 0.12 | Sky backdrop (keep its moon; it sits up in the extended sky, visible during the hero) |
| 0.10 / 0.18 / 0.26 | **Code stars**, 3 depths |
| 0.22 | Aurora (shimmer) |
| 0.28–0.45 | Clouds, each its own depth + slow horizontal drift |
| 0.50 | Far ridges |
| 0.62 | Hero mountain |
| 0.75 | Mid hills |
| 0.88 | Waterfall hills + lake |
| 1.00 | Stream and rocks + jaguar (locked together) |
| 1.20 | Bottom plants |
| 1.35 | Frame palms |

## 4. Code-drawn elements

- **Stars:** three parallax depths, subtle twinkle, crisp at any DPR. No stars are painted anywhere.
- **North Star:** glow, fine rays and a slow pulse. At the end of the phone transition it must sit exactly at **(0.5, 0.2435)** of the viewport (see `MOBILE_TRANSITION.md`).
- **Sacred geometry around the North Star:** SVG, perfectly symmetrical, fine gold lines at varied weights (layered rings, petals, radiating lines). It draws itself in when the hero appears, rotates very slowly and pulses faintly with the star. Keep it subtle and woven into the sky, and match it to Diego's North Star symbol in the hero so the brand mark and the sky are one design.
- **Summit glow:** a soft gold glow on the hero mountain's peak, pulsing with the star. It was removed from the painting so it can live in code.
- **Aurora shimmer:** slow ripple and brightness breathing.
- **Waterfalls:** gentle animated flow on both side waterfalls and the mountain's thin falls, plus rising mist and spray at each base on the lake. Same depth as their layers.
- **Fireflies:** a few drifting gold points, foreground and midground.
- **Plants and palms:** a very gentle sway.
- `prefers-reduced-motion`: a static stack with no drift, twinkle or sway.

## 5. Flow on phones

1. Portal → transition video (unchanged).
2. The painted reveal grows from the star. **Render the reveal's painted frame from the layer composite at the landing camera**, not from the old master, so the swap to live layers is seamless.
3. The camera drifts **up into the sky** while the hero fades in (symbol, music summary, quote, intro).
4. The user scrolls **down**: through the aurora and clouds, past the star, onto the mountain, over the lake, down the stream into the plants, then the rest of the site.

## 6. Test and report

Test in a real browser at **390×844, 360×800 and 412×915**, plus one mid-range Android profile (CPU throttle 4×). Cap the device pixel ratio at 2, lazy-load the lower layers and pause animation off-screen.

Report with screenshots at: hero (top), star, mountain, lake, stream, bottom, and a short scroll recording. Specifically check:
- **No gaps:** no layer edge ever visible at any scroll position or phone size
- **No duplicates** sliding against each other
- **No magenta, white or pink fringes**
- The jaguar stays on his rock
- The waterfall splash stays on the water
- Smooth frame rate

List anything that needs a regenerated or extended layer instead of patching it in code.
