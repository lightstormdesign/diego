// Diego's menu symbols: small hand-drawn line icons in starlight gold, one
// per page (his intake's animals and symbols): Home the North Star, About
// the colibri (hummingbird), Music the dragonfly, Tour the hawk, EPK the
// bear, Community Om, Artful Mastermind the jaguar, Contact a mushroom.
//
// Drawn as single-weight strokes with round caps, with the small wobbles
// and open joins of a pen sketch (no perfect geometry), so they sit with
// the painted world rather than look like an icon set. 24x24, currentColor.

const P = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.15,
  strokeLinecap: "round",
  strokeLinejoin: "round",
};

const ICONS = {
  // the North Star: four long points, four short, a ring
  star: (
    <>
      <path d="M12 1.8 L13.3 10.6 L22.1 12 L13.3 13.35 L12 22.2 L10.7 13.4 L1.9 12.05 L10.65 10.7 Z" />
      <path d="M12 6.4 l0.5 5 M12 6.4 l-0.5 5" opacity=".5" />
      <path d="M6.9 6.9 L10.4 10.5 M17.1 6.9 L13.6 10.4 M17.1 17.1 L13.6 13.6 M6.9 17.1 L10.45 13.55" opacity=".7" />
      <path d="M12 6.2 C15.3 6.1 17.9 8.8 17.85 12.1 C17.8 15.3 15.2 17.9 12 17.85 C8.7 17.8 6.1 15.2 6.2 11.9 C6.25 9.2 8.1 6.9 10.6 6.35" opacity=".45" />
    </>
  ),
  // colibri: hovering, long bill, wings up, forked tail
  colibri: (
    <>
      <path d="M1.6 9.2 L8.6 9.9" />
      <path d="M8.6 9.9 C9.4 8.3 11.5 8 12.6 9.3 C13.6 10.4 13.9 12.2 15.2 13.6 C16.4 14.9 18.1 15.8 19.4 17.6" />
      <path d="M8.6 9.9 C9 11.6 10.6 12.6 12.3 13.4 C13.9 14.1 15.3 15.4 16.2 17.2" />
      <path d="M19.4 17.6 L22.2 19.4 M18.6 18.2 L20.3 21.6" />
      <path d="M11.8 9.4 C12.6 6.2 15.2 3.6 18.9 2.4 C17.9 5.4 16.1 8.1 13.4 10.6" />
      <path d="M12.9 6.6 C14.5 5.4 16 4.9 17.4 4.4" opacity=".55" />
      <circle cx="10.15" cy="9.55" r=".35" fill="currentColor" stroke="none" />
    </>
  ),
  // dragonfly: long body, four veined wings
  dragonfly: (
    <>
      <path d="M12 4.4 C12.6 4.4 12.9 5.1 12.8 5.8 C12.7 6.5 12.4 7 12 7.1 C11.6 7 11.3 6.5 11.2 5.8 C11.1 5.1 11.4 4.4 12 4.4 Z" />
      <path d="M12 7.1 L12.15 21.6 M11.85 9.6 L11.9 21" opacity=".7" />
      <path d="M12.3 7.6 C15.2 5.6 19.6 5 22 6.1 C20.6 8 16.4 8.6 12.5 8.4" />
      <path d="M11.7 7.6 C8.8 5.6 4.4 5.1 2 6.2 C3.4 8.1 7.6 8.6 11.5 8.4" />
      <path d="M12.4 9.1 C15.4 9.4 19.2 11 20.4 12.9 C17.9 13.4 14.6 11.6 12.4 9.8" />
      <path d="M11.6 9.1 C8.6 9.4 4.8 11 3.6 12.9 C6.1 13.4 9.4 11.6 11.6 9.8" />
      <path d="M14.5 7.1 L19.6 6.4 M9.5 7.1 L4.4 6.5" opacity=".45" />
    </>
  ),
  // the hawk: soaring, wings spread wide, fanned tail
  hawk: (
    <>
      <path d="M12 8.3 C11.4 8.4 11 9.1 11.1 9.9 L11.3 14.8 C11.4 15.6 12.6 15.6 12.7 14.8 L12.9 9.9 C13 9.1 12.6 8.4 12 8.3 Z" />
      <path d="M11.2 10.4 C8.6 9.2 5.4 8.9 1.9 10.4 C3.2 10.6 4.3 11.1 5.1 11.8 C6.1 11.2 7.4 11.2 8.3 11.9 C9.3 11.5 10.3 11.6 11.2 12.3" />
      <path d="M12.8 10.4 C15.4 9.2 18.6 8.9 22.1 10.4 C20.8 10.6 19.7 11.1 18.9 11.8 C17.9 11.2 16.6 11.2 15.7 11.9 C14.7 11.5 13.7 11.6 12.8 12.3" />
      <path d="M11.4 15 L10 18.6 C11.3 19.3 12.7 19.3 14 18.6 L12.6 15" />
      <path d="M12 7.2 C11.7 7.3 11.5 7.7 11.6 8.3 M12 7.2 C12.4 7.2 12.6 7.7 12.4 8.3" opacity=".7" />
    </>
  ),
  // the bear: walking, side on, a big shoulder hump
  bear: (
    <>
      <path d="M2.6 12.4 C2.5 11.4 3.1 10.6 4.1 10.4 C4.6 9.6 5.4 9.4 6 9.6 C7 8.1 9.4 7.2 11.8 7.4 C14.6 7.6 17.4 8.3 19.4 9.9 C20.8 11 21.6 12.6 21.5 14.2" />
      <path d="M21.5 14.2 L21.3 17.8 L19.6 17.8 L19.4 15.7 C18.4 16.4 16.9 16.6 15.6 16.3 L15.2 17.8 L13.5 17.8 L13.6 15.6" />
      <path d="M13.6 15.6 C11.7 15.8 9.7 15.6 8.4 15 L8 17.8 L6.3 17.8 L6.5 14.1 C5.6 13.6 4.9 13 4.6 12.6 C3.8 12.9 3 12.9 2.6 12.4 Z" />
      <path d="M5.6 9.9 L5.4 9.1" />
      <circle cx="4.55" cy="11.2" r=".3" fill="currentColor" stroke="none" />
      <path d="M9.2 8.3 C10.4 9 11.8 9.2 13.2 9" opacity=".45" />
    </>
  ),
  // Om
  om: (
    <>
      <path d="M4.2 9.6 C5 7.9 7.4 7.6 8.6 8.9 C9.8 10.2 9 12.2 7.1 12.4 C9.6 12.2 11.2 14.2 10.4 16.3 C9.5 18.6 6 19 4.4 17.1" />
      <path d="M7.4 12.4 C9.6 12.1 11.7 11.8 13.2 12.9 C14.6 13.9 14.6 16.6 15.8 17.9 C17.3 19.6 20.4 18.6 20.2 15.8 C20 13.7 18 13.2 16.6 14" />
      <path d="M13.5 9.6 C15.4 8.9 17.6 9.4 19.4 10.8" opacity=".85" />
      <path d="M14.2 5.6 C15.4 6.6 17.6 6.5 18.6 5.2" />
      <circle cx="16.4" cy="3.3" r=".65" fill="currentColor" stroke="none" />
    </>
  ),
  // the jaguar: its head, front on, ears, whiskers, rosettes
  jaguar: (
    <>
      <path d="M5.2 7.6 C4.2 6.4 4.5 4.3 6.2 4.1 C7.3 4 8.1 4.6 8.6 5.4 C10.8 4.6 13.2 4.6 15.4 5.4 C15.9 4.6 16.7 4 17.8 4.1 C19.5 4.3 19.8 6.4 18.8 7.6" />
      <path d="M18.8 7.6 C19.9 9.3 20.3 11.6 19.6 13.8 C18.7 16.8 15.8 19.4 12 19.6 C8.2 19.4 5.3 16.8 4.4 13.8 C3.7 11.6 4.1 9.3 5.2 7.6" />
      <path d="M8.3 10.9 C8.9 10.3 9.9 10.3 10.4 10.9 M13.6 10.9 C14.1 10.3 15.1 10.3 15.7 10.9" />
      <path d="M10.8 14.2 L12 15.3 L13.2 14.2 C12.4 13.8 11.6 13.8 10.8 14.2 Z M12 15.3 L12 16.6 M12 16.6 C11.2 17.4 10.2 17.3 9.6 16.7 M12 16.6 C12.8 17.4 13.8 17.3 14.4 16.7" />
      <path d="M3.4 14.6 L8.4 15.1 M3.8 16.6 L8.6 15.9 M20.6 14.6 L15.6 15.1 M20.2 16.6 L15.4 15.9" opacity=".5" />
      <path d="M11.4 7.4 C11.6 7 12.4 7 12.6 7.4 M7.1 8.6 C7.2 8.2 7.8 8.1 8 8.5 M16 8.5 C16.2 8.1 16.8 8.2 16.9 8.6" opacity=".6" />
    </>
  ),
  // a mushroom: a wide cap with spots and a small one beside it
  mushroom: (
    <>
      <path d="M3.1 11.8 C3.4 7.4 7.2 4.3 11.6 4.4 C16.1 4.5 19.6 7.6 19.9 11.6 C16.2 12.6 6.9 12.8 3.1 11.8 Z" />
      <path d="M9.8 12.4 C9.5 14.7 9.2 17.4 8.6 19.6 C10.3 20.2 12.6 20.2 14.3 19.6 C13.7 17.4 13.4 14.7 13.2 12.4" />
      <path d="M7.3 8.2 C7.6 7.6 8.4 7.6 8.5 8.3 M12.5 6.6 C12.8 6.1 13.6 6.2 13.6 6.8 M15.7 9.2 C16 8.7 16.7 8.8 16.7 9.4" opacity=".6" />
      <path d="M17.1 20 C17.2 18.6 17.3 17.6 17.5 16.6 M15.6 16.7 C15.8 15.2 17.1 14.4 18.4 14.6 C19.6 14.8 20.4 15.8 20.2 16.8 C18.8 17.1 17 17.1 15.6 16.7 Z" />
      <path d="M2.4 20.2 C7.4 19.7 16.4 19.8 21.6 20.3" opacity=".45" />
    </>
  ),
};

export const NavIcon = ({ name, className = "", title }) => (
  <svg viewBox="0 0 24 24" className={className} role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true} {...P}>
    {ICONS[name] || ICONS.star}
  </svg>
);

export const NAV_ICON_NAMES = Object.keys(ICONS);
export default NavIcon;
