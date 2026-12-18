import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { useLocation, Link } from "react-router-dom";
import { ARTIST_NAME, NAV_LINKS } from "@/data/site";
import { NavIcon } from "@/components/site/NavIcons";
import { NorthStarMark } from "@/components/site/NorthStarMark";

// The header: Diego's name as a small, refined wordmark (the display serif)
// with his North Star, and the menu, each item with its hand-drawn symbol.
// On Home it floats over the world with no bar (a soft dark fade at the top
// keeps it legible); on every other page it's a quiet dark bar. No
// backdrop-filter anywhere (Android guardrail): a solid translucent night.
const NavLink = ({ l, active, mobile, onClick }) => (
  <Link
    to={l.to}
    onClick={onClick}
    data-testid={`nav-link-${l.label.toLowerCase().replace(/\s+/g, "-")}`}
    aria-current={active ? "page" : undefined}
    className={
      mobile
        ? `flex items-center gap-4 border-b border-white/5 py-3.5 font-label text-[0.95rem] uppercase tracking-[0.16em] no-glint ${active ? "text-[var(--sm-gold-light)]" : "text-white/80"}`
        : `group flex items-center gap-1.5 whitespace-nowrap font-label text-[0.7rem] uppercase tracking-[0.14em] transition-colors duration-300 no-glint ${
            active ? "text-[var(--sm-gold-light)]" : "text-white/70 hover:text-[var(--sm-gold-light)]"
          }`
    }
  >
    <NavIcon
      name={l.icon}
      className={
        mobile
          ? "h-7 w-7 shrink-0 text-[var(--sm-gold)]"
          : `h-[1.2rem] w-[1.2rem] shrink-0 text-[var(--sm-gold)] transition-opacity duration-300 ${active ? "opacity-100" : "opacity-70 group-hover:opacity-100"}`
      }
    />
    {l.label}
  </Link>
);

export const Navbar = () => {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const isHome = location.pathname === "/";
  useEffect(() => setOpen(false), [location.pathname]);

  return (
    <header
      data-testid="site-navbar"
      className={`fixed inset-x-0 top-0 z-50 ${isHome ? "" : "border-b border-white/[0.07] bg-[rgba(5,7,13,0.86)]"}`}
      style={{ paddingTop: "env(safe-area-inset-top)" }}
    >
      {isHome && <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-28" style={{ background: "linear-gradient(to bottom, rgba(3,4,10,0.55), rgba(3,4,10,0))" }} />}
      <nav className="relative mx-auto flex max-w-[90rem] items-center justify-between px-5 py-3.5 lg:px-8">
        <Link to="/" data-testid="nav-link-wordmark" className="nav-wordmark no-glint flex items-center gap-2.5" aria-label={`${ARTIST_NAME}, home`}>
          <NorthStarMark className="h-7 w-7" />
          <span className="font-display text-[1.32rem] leading-none tracking-[0.14em] text-[var(--sm-white)] text-legible">{ARTIST_NAME}</span>
        </Link>
        <div className="hidden items-center gap-5 xl:flex">
          {NAV_LINKS.filter((l) => l.to !== "/").map((l) => (
            <NavLink key={l.label} l={l} active={location.pathname === l.to} />
          ))}
        </div>
        <button
          type="button"
          data-testid="nav-mobile-toggle"
          onClick={() => setOpen((v) => !v)}
          className="relative z-10 text-[var(--sm-white)] xl:hidden"
          aria-label={open ? "Close menu" : "Menu"}
          aria-expanded={open}
        >
          {open ? <X size={24} strokeWidth={1.4} /> : <Menu size={24} strokeWidth={1.4} />}
        </button>
      </nav>

      {open && (
        <div data-testid="nav-mobile-menu" className="max-h-[calc(100svh-4rem)] overflow-y-auto border-t border-white/10 bg-[rgba(5,7,13,0.97)] xl:hidden">
          <div className="mx-auto flex max-w-md flex-col px-7 pb-6 pt-2">
            {NAV_LINKS.map((l) => (
              <NavLink key={l.label} l={l} active={location.pathname === l.to} mobile onClick={() => setOpen(false)} />
            ))}
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
