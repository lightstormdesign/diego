// Diego's mark: the North Star (an eight-pointed compass star in a broken
// ring, with lotus petals, gold nodes and two cloud spirals), refined in
// ChatGPT from the first coded mark and approved by Trevor. The artwork is
// assets/brand/diego-mark-v2-source.png; tools/build_mark.py makes the images
// the site serves from it: the mark, a small copy, its two pre-blurred glows
// (the hero breathes by crossfading them, never an animated filter), the
// favicons and the Apple touch icon.

// Small version (the menu's Home icon, the footer)
export const NorthStarMark = ({ className = "", title }) => (
  <img
    src="/diego-mark-sm.webp"
    alt={title || ""}
    aria-hidden={title ? undefined : true}
    draggable={false}
    className={`inline-block select-none object-contain ${className}`}
  />
);

// The hero's version: the mark over two pre-blurred glows that crossfade to
// breathe (opacity only).
export const NorthStarMarkImage = ({ className = "", style }) => (
  <div className={`relative ${className}`} style={style} aria-hidden>
    <img src="/diego-mark-glow-soft.webp" alt="" className="pointer-events-none absolute left-1/2 top-1/2 w-[190%] max-w-none -translate-x-1/2 -translate-y-1/2 select-none" />
    <img src="/diego-mark-glow-bright.webp" alt="" className="mark-breathe pointer-events-none absolute left-1/2 top-1/2 w-[190%] max-w-none -translate-x-1/2 -translate-y-1/2 select-none" />
    <img src="/diego-mark.webp" alt="" className="relative block h-auto w-full select-none" />
  </div>
);

export default NorthStarMark;
