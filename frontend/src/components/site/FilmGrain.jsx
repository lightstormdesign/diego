// A fine film grain over the whole site, all the time: one small noise tile
// (diego-grain.webp: light and dark specks on transparent) repeated over the
// screen and jittered a few times a second. Plain see-through pixels, no
// blend mode: a blend mode over the whole screen made the phone re-blend
// every pixel of the page on every frame, which is what made the world's
// scroll stutter.
export const FilmGrain = () => (
  <div aria-hidden className="film-grain pointer-events-none fixed z-[9000]" style={{ inset: "-64px", backgroundImage: "url(/diego-grain.webp)" }} />
);

export default FilmGrain;
