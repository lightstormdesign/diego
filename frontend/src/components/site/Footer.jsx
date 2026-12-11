import { Link, useLocation } from "react-router-dom";
import { ARTIST_NAME, NAV_LINKS, SITE_LOCATION, SOCIALS } from "@/data/site";
import { NorthStarMark } from "@/components/site/NorthStarMark";
import { MoonPhase } from "./MoonPhase";

export const Footer = () => {
  const location = useLocation();
  return (
    <footer data-testid="site-footer" className="relative border-t border-white/[0.07] bg-[rgba(5,7,13,0.92)] py-14">
      <div className="mx-auto flex max-w-7xl flex-col items-center gap-7 px-6 lg:px-8">
        <Link to="/" className="no-glint flex flex-col items-center gap-3" aria-label={`${ARTIST_NAME}, home`}>
          <NorthStarMark className="h-12 w-12" />
          <span className="font-display text-2xl tracking-[0.16em] text-[var(--sm-white)]">{ARTIST_NAME}</span>
        </Link>
        <p className="font-script -mt-3 text-2xl text-[var(--sm-gold-light)]">Follow the North Star</p>

        <nav className="flex flex-wrap items-center justify-center gap-x-7 gap-y-3" aria-label="Site">
          {NAV_LINKS.map((l) => (
            <Link
              key={l.label}
              to={l.to}
              className={`font-label text-[0.68rem] uppercase tracking-[0.2em] transition-colors ${
                location.pathname === l.to ? "text-[var(--sm-gold-light)] hover:text-white" : "text-white/55 hover:text-[var(--sm-gold-light)]"
              }`}
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <nav className="flex flex-wrap items-center justify-center gap-x-7 gap-y-3" aria-label="Elsewhere">
          {SOCIALS.map((s) => (
            <a
              key={s.label}
              href={s.href}
              target="_blank"
              rel="noopener noreferrer"
              data-testid={`footer-social-${s.label.toLowerCase()}`}
              className="font-label text-[0.68rem] uppercase tracking-[0.2em] text-white/55 transition-colors hover:text-[var(--sm-gold-light)]"
            >
              {s.label}
            </a>
          ))}
        </nav>

        <MoonPhase />

        <p className="font-body text-sm text-white/40">
          © {new Date().getFullYear()} {ARTIST_NAME} · {SITE_LOCATION} ·{" "}
          <Link to="/privacy" className="underline decoration-white/15 underline-offset-4 transition-colors hover:text-[var(--sm-gold-light)]">
            Privacy
          </Link>
        </p>
      </div>
    </footer>
  );
};

export default Footer;
