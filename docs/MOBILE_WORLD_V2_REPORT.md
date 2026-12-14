# Phone world v2: test report

Tested on the production build, in headless Chromium with a touch phone profile. The flow was: tap, the flight, the swap, the drift up, then a scroll descent.

**Screenshots and contact sheets:** `docs/mobile-v2-test/`.
- `a390-*` are hero, star, mountain, lake, stream and bottom at 390×844.
- `sheet-*` cover each profile.
- The recording, `rec.mp4` (390×844, about 40 s), is not committed.

| Profile | Page errors | rAF at the hero |
|---|---|---|
| 390×844 | none | 58 fps alone; 48 with three runs at once |
| 360×800 | none | 49 (parallel run) |
| 412×915 | none | 46 (parallel run) |
| 412×915, 4× CPU throttle | none | 39 |

Headless Chromium uses software GL. These numbers are a floor, not a device measurement. Still check on a real mid-range Android.

## Checks

- **Gaps:** none.
  - The script's scan checks every camera from the hero to the landing +325, in steps of 25 units.
  - The descent stops at +320.
- **Duplicates:** none.
  - The two spiral-bank clouds are never both used (cloud-1 is dropped).
  - The master's star, rays and geometry are code, not paint.
- **Fringes:** no magenta, white or pink edges at 200%.
  - The palm frond tips keep a faint warm rim. It is in the source paint, and despill leaves it.
- **Jaguar:** on the big mossy boulder at the top right of the stream, at the stream's depth.
- **Splash:** both side falls have mist and spray where they meet the lake. The mountain's thin falls have flow, and one has mist.

## Layers that need a regenerated or extended source

1. **Palms (M10):** the tops are cut at the top of the source. They are feathered and faded while the camera climbs. An extended top would let them stay in view higher up.
2. **Plants (M09), stream (M07) and palms (M10):** they end at the bottom of the 9:16 frame. The descent can't go past the landing +320 without showing their bottom edge, so a dark floor covers that end. Extending them downward by about 600 px at 941 wide would allow a longer walk into the plants.
3. **Clouds (M02a):** the single cloud and the five-cloud set's spiral bank are near twins, so only one is used. One more distinct cloud would fill the sky better on the way up.
4. **Hills (M05):** almost fully covered at the landing, so they are left ungraded. That is fine as long as it stays mostly hidden.
