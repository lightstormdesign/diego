// Diego's mark: the North Star (the prototype's 8-point star in a circle),
// redrawn bigger and more stylized, in the same spirit as the painted
// clouds' spirals: compass-rose points, fine rays, a golden spiral winding
// out from the heart ("the true north star is found within... where all
// directions meet", his intake), sacred-geometry rings. Starlight gold to
// warm white. Diego has no logo file: this is his mark for now, and the
// favicon.
//
// The SVG lives here once. tools/render-mark.js renders it, with a slight
// hand-drawn wobble, to /diego-mark.webp and its two pre-blurred glows
// (/diego-mark-glow-soft.webp, -bright.webp) and the favicons; the hero
// shows those images and breathes by crossfading the glows (never an
// animated filter). The live SVG is used small (the menu's Home icon).

import { markSvg } from "@/utils/markSvg";

// Small live version (the menu's Home icon, etc.)
export const NorthStarMark = ({ className = "", title }) => (
  <span
    className={`inline-block ${className}`}
    role={title ? "img" : undefined}
    aria-label={title}
    aria-hidden={title ? undefined : true}
    // generated from constants above, no user content
    dangerouslySetInnerHTML={{ __html: markSvg({ size: "100%" }) }}
  />
);

// The hero's version: the pre-rendered mark, over two pre-blurred glows
// that crossfade to breathe (opacity only).
export const NorthStarMarkImage = ({ className = "", style }) => (
  <div className={`relative ${className}`} style={style} aria-hidden>
    <img src="/diego-mark-glow-soft.webp" alt="" className="pointer-events-none absolute left-1/2 top-1/2 w-[190%] max-w-none -translate-x-1/2 -translate-y-1/2 select-none" />
    <img src="/diego-mark-glow-bright.webp" alt="" className="mark-breathe pointer-events-none absolute left-1/2 top-1/2 w-[190%] max-w-none -translate-x-1/2 -translate-y-1/2 select-none" />
    <img src="/diego-mark.webp" alt="" className="relative block h-auto w-full select-none" />
  </div>
);

export default NorthStarMark;
