import { Reveal } from "@/components/site/Reveal";
import { NavIcon } from "@/components/site/NavIcons";
import { NorthStarMarkImage } from "@/components/site/NorthStarMark";
import { NightBackdrop, PageFrame, PageOpening, SectionTitle } from "@/components/site/page/PageParts";
import { MASTERMIND } from "@/data/site";

// The Artful Mastermind (in place of the template's Shop): Diego's creative
// alliance for artists, which lives on Skool. Who it's for, what's inside,
// his story, the vision, and the way in. No sales tone: an invitation.
// The words are a DRAFT for Trevor (content/mastermind.json), above all the
// healing paragraph, which stays general (no claims, no substances).
const ICONS = ["om", "colibri", "star", "dragonfly", "jaguar"];

export default function ArtfulMastermind() {
  const M = MASTERMIND;
  return (
    <PageFrame testId="mastermind-page" backdrop={<NightBackdrop photo="/diego-about-08-forest-collage.webp" position="50% 40%" opacity={0.2} />}>
      <PageOpening icon="jaguar" label={M.kicker} title={M.headline} script="co-create heaven on earth">
        {M.lede}
      </PageOpening>

      <div className="mx-auto max-w-5xl space-y-20 px-5 pb-32 pt-16">
        {/* who it's for */}
        <section>
          <Reveal>
            <SectionTitle kicker="this is for you if">Who it's for</SectionTitle>
          </Reveal>
          <div className="mt-9 grid gap-5 md:grid-cols-3">
            {M.forYou.map((t, i) => (
              <Reveal key={t} delay={i * 0.08}>
                <div className="h-full rounded-2xl border border-white/10 bg-[rgba(8,11,28,0.55)] p-7 text-center">
                  <span className="font-display text-3xl text-[var(--sm-gold)]">{["i", "ii", "iii"][i]}</span>
                  <p className="font-body mt-3 text-[1.15rem] leading-relaxed text-white/85">{t}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* what's inside */}
        <section>
          <Reveal>
            <SectionTitle kicker="inside the circle">What you'll find</SectionTitle>
          </Reveal>
          <div className="mx-auto mt-9 grid max-w-4xl gap-5 sm:grid-cols-2">
            {M.whatYouGet.map((g, i) => (
              <Reveal key={g.title} delay={(i % 2) * 0.08} className={i === M.whatYouGet.length - 1 && M.whatYouGet.length % 2 ? "sm:col-span-2" : ""}>
                <div className="flex h-full gap-4 rounded-2xl border border-white/10 bg-[rgba(8,11,28,0.55)] p-6">
                  <NavIcon name={ICONS[i % ICONS.length]} className="h-8 w-8 shrink-0 text-[var(--sm-gold)]" />
                  <div>
                    <h3 className="font-display text-2xl text-[var(--sm-white)]">{g.title}</h3>
                    <p className="font-body mt-1 text-[1.08rem] leading-relaxed text-white/72">{g.body}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* his story */}
        <section className="grid items-center gap-10 md:grid-cols-[0.9fr_1.1fr]">
          <Reveal>
            <img src="/diego-hero-03-kneeling.webp" alt="Diego" loading="lazy" className="w-full rounded-2xl object-cover" />
          </Reveal>
          <Reveal delay={0.1}>
            <div className="text-center md:text-left">
              <span className="font-script text-[1.9rem] leading-none text-[var(--sm-gold-light)]">why I started it</span>
              <div className="mt-4 space-y-4">
                {M.story.map((p) => (
                  <p key={p} className="font-body text-[1.18rem] leading-relaxed text-white/85">
                    {p}
                  </p>
                ))}
              </div>
            </div>
          </Reveal>
        </section>

        {/* the vision */}
        <Reveal>
          <div className="mx-auto max-w-3xl text-center">
            <NorthStarMarkImage className="mx-auto w-20" />
            <p className="font-display mt-7 text-[clamp(1.7rem,3.2vw,2.5rem)] leading-snug text-[var(--sm-white)]">{M.vision}</p>
          </div>
        </Reveal>

        {/* healing (general, careful) */}
        <Reveal>
          <p className="font-body mx-auto max-w-2xl rounded-2xl border border-white/10 bg-[rgba(8,11,28,0.45)] px-6 py-6 text-center text-[1.05rem] leading-relaxed text-white/65">{M.healing}</p>
        </Reveal>

        {/* the way in */}
        <Reveal>
          <div className="flex flex-col items-center text-center">
            <a href={M.url} target="_blank" rel="noopener noreferrer" className="btn-solid rounded-full px-9 py-4 font-label text-sm tracking-[0.14em]" data-testid="mastermind-cta">
              {M.ctaLabel}
            </a>
            <p className="font-body mt-4 text-white/60">{M.ctaNote}</p>
          </div>
        </Reveal>
      </div>
    </PageFrame>
  );
}
