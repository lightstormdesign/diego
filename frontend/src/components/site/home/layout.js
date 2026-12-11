// Where everything goes on the screen. Two framings share one coordinate
// system (world-map.json's 1024-wide canvas units):
//
// - The intro stage: the 16:9 portal loop, transition and reveal, cover-fit
//   to the screen and centered on the North Star (x 0.5006). On very wide
//   screens it's lowered just enough that the star stays on screen. On a
//   portrait phone it fills the height and is cropped to the star's column.
// - The phone stage (touch screens in portrait): the same idea at 9:16,
//   with its own loop, clip and landing frame (MOBILE_ADDENDUM.md).
// - The world: on landscape screens, exactly the intro stage (so the
//   layered world at the landing camera IS the reveal's last frame). On
//   portrait screens, (nearly) full width (waterfall, lake and jaguar all
//   fit), reached by one eased pull-back from the stage.
import { WORLD } from "@/data/site";

export const UNITS = WORLD.base; // 1024
const ASPECT = 16 / 9;
const PAINTED = 1300; // units of painting below the hero camera (portrait, 16:9 stage)
const PORTRAIT_CROP = 0.2;

// phone: a touch screen in portrait gets the 9:16 stage (MOBILE_ADDENDUM.md)
export function computeLayout(W, H, phone = false) {
  if (phone) return phoneLayout(W, H);
  const STAR = WORLD.star;
  const portrait = W / H < 1;
  let stageW;
  let stageH;
  let stageL;
  let stageT;
  if (W / H > ASPECT) {
    stageW = W;
    stageH = W / ASPECT;
    stageL = 0;
    // centered, but never so high that the star leaves the screen
    stageT = Math.min(0, Math.max((H - stageH) / 2, 0.07 * H - STAR[1] * stageH));
  } else {
    stageH = H;
    stageW = H * ASPECT;
    stageT = 0;
    stageL = Math.min(0, Math.max(W - stageW, W / 2 - STAR[0] * stageW));
  }
  const kStage = stageW / UNITS; // px per unit on the stage
  // the world's own framing. Portrait (a narrow computer window; phones
  // have their own stage): screen top = camera. The masters are painted
  // down to about PAINTED units below the hero camera and filled near-black
  // beneath, so scale up until the painted span fills the height, centred on
  // the star, cropping at most PORTRAIT_CROP of the width.
  let world;
  if (portrait) {
    const k = Math.min(Math.max(W / UNITS, H / PAINTED), W / (UNITS * (1 - PORTRAIT_CROP)));
    const width = UNITS * k;
    const left = Math.min(0, Math.max(W - width, W / 2 - STAR[0] * width));
    world = { k, left, top: 0, width };
  } else {
    world = { k: kStage, left: stageL, top: stageT, width: stageW };
  }
  // portrait pull-back: the transform (origin top-left) that puts the world
  // exactly over the stage, applied at the swap and eased away to identity
  const ps = kStage / world.k;
  const pull = portrait ? { x: stageL - ps * world.left, y: stageT - ps * world.top, s: ps } : { x: 0, y: 0, s: 1 };
  // the screen's window onto the stage, in stage uv (for the WebGL canvas)
  const win = { u0: [-stageL / stageW, -stageT / stageH], us: [W / stageW, H / stageH] };
  const cam = { landing: WORLD.landing, hero: WORLD.hero, bottom: WORLD.bottom };
  return { W, H, phone: false, portrait, stageW, stageH, stageL, stageT, kStage, world, pull, win, cam, star: STAR, window: WORLD.window };
}

// The phone stage: 9:16, cover-fit to the screen and centred (the star sits
// at x 0.5, y 0.2435 of it in the loop, both transition frames and the
// landing frame). The world lives inside the same box: a 780-unit-wide
// window of the canvas from x 123, so at the landing camera the layers are
// the landing frame, pixel for pixel. No pull-back.
function phoneLayout(W, H) {
  const P = WORLD.phone;
  const A = 9 / 16;
  let stageW;
  let stageH;
  if (W / H > A) {
    stageW = W;
    stageH = W / A;
  } else {
    stageH = H;
    stageW = H * A;
  }
  const stageL = (W - stageW) / 2;
  const stageT = (H - stageH) / 2;
  const k = stageW / P.windowW;
  const world = { k, left: stageL - P.left * k, top: stageT, width: UNITS * k };
  const win = { u0: [-stageL / stageW, -stageT / stageH], us: [W / stageW, H / stageH] };
  const cam = { landing: P.landing, hero: P.hero, bottom: P.bottom };
  return {
    W,
    H,
    phone: true,
    portrait: true,
    stageW,
    stageH,
    stageL,
    stageT,
    kStage: k,
    world,
    pull: { x: 0, y: 0, s: 1 },
    win,
    cam,
    star: [P.left / UNITS + (P.star[0] * P.windowW) / UNITS, P.star[1]],
    window: P.windowW / A,
  };
}

// Each layer's offset in units for camera `cam` (world-map.json); c0: the
// landing camera of the framing in use (415.25 on the 16:9 stage, 125 on
// the phone stage), where every layer lines up into the landing frame.
export const layerOffset = (cam, depth, c0 = WORLD.landing) => c0 + (cam - c0) * depth;

// The star's screen position in the world framing at camera `cam`
// (sky depth), for anchoring the push-in and the hero.
export function starOnScreen(lay, cam) {
  const sky = WORLD.layers[0];
  const starUnitsY = lay.cam.landing + lay.star[1] * lay.window; // in landing-aligned units
  const y = lay.world.top + (starUnitsY - layerOffset(cam, sky.depth, lay.cam.landing)) * lay.world.k;
  const x = lay.world.left + lay.star[0] * UNITS * lay.world.k;
  return { x, y };
}
