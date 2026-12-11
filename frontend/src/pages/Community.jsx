import { Link } from "react-router-dom";
import { Reveal } from "@/components/site/Reveal";
import { Fireflies } from "@/components/site/Fireflies";
import { ListSignupForm } from "@/components/site/Forms";
import { NavIcon } from "@/components/site/NavIcons";
import { PageFrame, NightBackdrop } from "@/components/site/page/PageParts";
import { ARTIST_NAME, LIST_INCENTIVE, MASTERMIND, SOCIALS } from "@/data/site";

// Community: the FAMS, Diego's people. His circle in the photo across the
// top, what joining means (his intake: unreleased songs, behind-the-scenes,
// inspirational texts, perks at live events), the sign-up right here, and
// where else to find him. The Artful Mastermind is the deeper circle.
const PERKS = [
  { icon: "dragonfly", title: "Unreleased songs", body: "Hear new music before anyone else, while it's still being born." },
  { icon: "colibri", title: "Behind the scenes", body: "The writing, the recording, the road: the real story as it happens." },
  { icon: "star", title: "Inspirational texts", body: "A few words now and then, to point you back to your own north star." },
  { icon: "om", title: "Perks at live events", body: "Exclusive discounts and perks when you come out to a show." },
];

export default function Community() {
  return (
    <PageFrame testId="community-page" backdrop={<NightBackdrop />}>
      <Fireflies />
      <section aria-label="Community" className="relative overflow-hidden pt-16 sm:pt-20">
        <div className="relative aspect-[4/3] w-full overflow-hidden sm:aspect-auto sm:h-[72vh]">
          <img src="/diego-about-07-bw-group.webp" alt={`${ARTIST_NAME} with his community`} className="animate-kenburns h-full w-full object-cover" style={{ objectPosition: "50% 45%" }} />
          <div aria-hidden className="absolute inset-0" style={{ background: "linear-gradient(to bottom, rgba(5,7,13,0.5) 0%, transparent 25%, transparent 62%, var(--sm-black) 100%)" }} />
        </div>
      </section>

      <div className="relative mx-auto w-full max-w-4xl px-6 pb-28 text-center">
        <Reveal>
          <NavIcon name="om" className="mx-auto h-10 w-10 text-[var(--sm-gold)]" />
          <span className="overline mt-5 block">Community</span>
          <h1 className="font-display mt-4 text-[clamp(2.8rem,6vw,4.4rem)] leading-none text-[var(--sm-white)]">The FAMS</h1>
          <p className="font-script mt-4 text-[clamp(1.7rem,3vw,2.3rem)] text-[var(--sm-gold-light)]">we are the light of the world</p>
          <p className="font-body mx-auto mt-5 max-w-xl text-[1.2rem] leading-relaxed text-white/80">
            The FAMS is what Diego calls the people who walk with him as the music finds its way into the world: the first to hear it, and the first to know.
          </p>
        </Reveal>

        <div className="mt-14 grid gap-5 text-left sm:grid-cols-2">
          {PERKS.map((p, i) => (
            <Reveal key={p.title} delay={i * 0.06}>
              <div className="flex h-full gap-4 rounded-2xl border border-white/10 bg-[rgba(8,11,28,0.55)] p-6">
                <NavIcon name={p.icon} className="h-8 w-8 shrink-0 text-[var(--sm-gold)]" />
                <div>
                  <h2 className="font-display text-2xl text-[var(--sm-white)]">{p.title}</h2>
                  <p className="font-body mt-1 text-[1.08rem] leading-relaxed text-white/70">{p.body}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>

        <Reveal>
          <div className="mx-auto mt-16 max-w-md">
            <span className="font-script block text-[1.9rem] leading-none text-[var(--sm-gold-light)]">join the FAMS</span>
            <p className="font-body mx-auto mt-2 max-w-sm text-white/65">{LIST_INCENTIVE}</p>
            <div className="mt-6">
              <ListSignupForm source="Community" />
            </div>
          </div>
        </Reveal>

        <Reveal>
          <div className="mx-auto mt-16 max-w-xl rounded-2xl border border-[var(--sm-gold)]/20 bg-[rgba(8,11,28,0.55)] px-6 py-9">
            <NavIcon name="jaguar" className="mx-auto h-9 w-9 text-[var(--sm-gold)]" />
            <h2 className="font-display mt-4 text-3xl text-[var(--sm-white)]">The deeper circle</h2>
            <p className="font-body mx-auto mt-3 max-w-md text-[1.1rem] text-white/75">
              For artists ready to emerge their art and not do it alone: the {MASTERMIND.name}, a creative alliance.
            </p>
            <Link to="/artful-mastermind" className="btn-star mt-6 rounded-full px-7 py-3 font-label text-sm tracking-[0.12em]">
              Discover the {MASTERMIND.name}
            </Link>
          </div>
        </Reveal>

        <Reveal>
          <div className="mt-14 flex flex-wrap items-center justify-center gap-x-7 gap-y-3">
            {SOCIALS.map((s) => (
              <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" className="font-label text-xs uppercase tracking-[0.22em] text-white/65 hover:text-[var(--sm-gold-light)]">
                {s.label}
              </a>
            ))}
          </div>
        </Reveal>
      </div>
    </PageFrame>
  );
}
