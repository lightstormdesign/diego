import { Navbar } from "@/components/site/Navbar";
import { Footer } from "@/components/site/Footer";
import { Reveal } from "@/components/site/Reveal";
import { NavIcon } from "@/components/site/NavIcons";

// Shared pieces of the inner pages: the frame (header, page, footer over a
// backdrop) and a page's opening (its symbol, a small label, the title and
// a script line).
export const PageFrame = ({ backdrop, children, testId }) => (
  <div className="relative min-h-screen bg-[var(--sm-black)]" data-testid={testId}>
    {backdrop}
    <Navbar />
    <main className="relative z-10">{children}</main>
    <div className="relative z-10">
      <Footer />
    </div>
  </div>
);

// pool: a soft dark pool behind the text, for pages over a bright backdrop
export const PageOpening = ({ icon, label, title, script, children, className = "", pool = false }) => (
  <header className={`relative isolate mx-auto flex max-w-3xl flex-col items-center px-6 pt-36 text-center sm:pt-44 ${className}`}>
    {pool && (
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-[-2rem] sm:-inset-x-10 top-24 -z-10 sm:top-32" style={{ background: "radial-gradient(ellipse at 50% 55%, rgba(5,7,13,0.62) 0%, rgba(5,7,13,0.38) 45%, transparent 72%)" }} />
    )}
    <Reveal>
      <div className="flex flex-col items-center">
        {icon && <NavIcon name={icon} className="mb-5 h-10 w-10 text-[var(--sm-gold)]" />}
        {label && <span className="overline">{label}</span>}
        <h1 className="font-display mt-4 text-[clamp(2.6rem,6vw,4.4rem)] leading-[1.05] text-[var(--sm-white)] text-legible">{title}</h1>
        {script && <p className="font-script mt-3 text-[clamp(1.7rem,3vw,2.3rem)] leading-tight text-[var(--sm-gold-light)] text-legible">{script}</p>}
      </div>
    </Reveal>
    {children && (
      <Reveal delay={0.15}>
        <div className="font-body mx-auto mt-6 max-w-2xl text-[1.15rem] leading-relaxed text-white/80 text-legible">{children}</div>
      </Reveal>
    )}
  </header>
);

// a quiet starry night behind a page
export const NightBackdrop = ({ photo, position = "50% 30%", opacity = 0.3 }) => (
  <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
    <div className="night-wash absolute inset-0" />
    <div className="starfield absolute inset-0 opacity-70" style={{ backgroundColor: "transparent" }} />
    {photo && (
      <>
        <img src={photo} alt="" className="animate-kenburns absolute inset-0 h-full w-full object-cover" style={{ objectPosition: position, opacity }} />
        <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(5,7,13,0.55) 0%, rgba(5,7,13,0.75) 50%, #05070d 100%)" }} />
      </>
    )}
  </div>
);

export const SectionTitle = ({ kicker, children }) => (
  <div className="flex flex-col items-center text-center">
    {kicker && <span className="font-script text-[1.8rem] leading-none text-[var(--sm-gold-light)]">{kicker}</span>}
    <h2 className="font-display mt-2 text-[clamp(1.9rem,3.6vw,2.8rem)] leading-tight text-[var(--sm-white)]">{children}</h2>
  </div>
);
