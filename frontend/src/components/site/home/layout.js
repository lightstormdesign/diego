// Where everything goes on the screen. Two framings share one coordinate
// system (world-map.json's 1024-wide canvas units):
//
// - The intro stage: the 16:9 portal loop, transition and reveal, cover-fit
//   to the screen and centered on the North Star (x 0.5006). On very wide
//   screens it's lowered just enough that the star stays on screen. On a
//   portrait phone it fills the height and is cropped to the star's column.
// - The world: on landscape screens, exactly the intro stage (so the
//   layered world at the landing camera IS the reveal's last frame). On
//   portrait screens, full width (the whole portrait world: waterfall, lake
//   and jaguar all fit), reached by one eased pull-back from the stage.
import { WORLD } from "@/data/site";

export const STAR = WORLD.star;
export const UNITS = WORLD.base; // 1024
const ASPECT = 16 / 9;

export function computeLayout(W, H) {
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
  // the world's own framing
  const world = portrait
    ? { k: W / UNITS, left: 0, top: 0, width: W } // screen top = camera
    : { k: kStage, left: stageL, top: stageT, width: stageW };
  // portrait pull-back: the transform that puts the full-width world exactly
  // over the stage (applied at the swap, eased away to identity)
  const pull = portrait ? { x: stageL, y: stageT, s: kStage / world.k } : { x: 0, y: 0, s: 1 };
  // the screen's window onto the stage, in stage uv (for the WebGL canvas)
  const win = { u0: [-stageL / stageW, -stageT / stageH], us: [W / stageW, H / stageH] };
  return { W, H, portrait, stageW, stageH, stageL, stageT, kStage, world, pull, win };
}

// Each layer's offset in units for camera `cam` (world-map.json).
export const layerOffset = (cam, depth) => WORLD.landing + (cam - WORLD.landing) * depth;

// The star's screen position in the world framing at camera `cam`
// (sky depth), for anchoring the push-in and the hero.
export function starOnScreen(lay, cam) {
  const sky = WORLD.layers[0];
  const starUnitsY = WORLD.landing + STAR[1] * WORLD.window; // in landing-aligned units
  const y = lay.world.top + (starUnitsY - layerOffset(cam, sky.depth)) * lay.world.k;
  const x = lay.world.left + STAR[0] * UNITS * lay.world.k;
  return { x, y };
}
