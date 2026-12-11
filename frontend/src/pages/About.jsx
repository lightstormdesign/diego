import { Link } from "react-router-dom";
import { Reveal } from "@/components/site/Reveal";
import { Fireflies } from "@/components/site/Fireflies";
import { ListSignupForm } from "@/components/site/Forms";
import { NorthStarMarkImage } from "@/components/site/NorthStarMark";
import { NightBackdrop, PageFrame, PageOpening } from "@/components/site/page/PageParts";
import { ABOUT_STAGES, ARTIST_NAME, LIST_INCENTIVE } from "@/data/site";

// About: Diego's story in five movements (the template's arc): where it
// began, the quiet years, the way back, today, and the message, then the
// invitation (the FAMS and the Artful Mastermind). The words are a DRAFT in
// his voice from his intake (content/story.json); Trevor will rewrite them.
const FEATHER = "radial-gradient(ellipse 78% 82% at 50% 50%, #000 52%, rgba(0,0,0,0.4) 78%, transparent 100%)";

const ARC = [
  { n: "I", name: "Where it began", ids: ["where-it-began", "learning-the-craft"] },
  { n: "II", name: "The quiet years", ids: ["bridge-quiet", "the-quiet-years"] },
  { n: "III", name: "The way back", ids: ["the-way-back"] },
  { n: "IV", name: "Today", ids: ["today"] },
  { n: "V", name: "The message", ids: ["the-message"] },
];
const byId = Object.fromEntries(ABOUT_STAGES.map((s) => [s.id, s]));

const Chapter = ({ s, flip }) => {
  if (s.bridge) {
    return (
      <Reveal>
        <p className="font-accent mx-auto max-w-xl px-6 py-10 text-center text-[clamp(1.5rem,2.6vw,2rem)] leading-snug text-white/85">{s.body}</p>
      </Reveal>
    );
  }
  return (
    <div className={`mx-auto flex max-w-6xl flex-col items-center gap-10 px-6 py-14 md:gap-16 ${flip ? "md:flex-row-reverse" : "md:flex-row"}`}>
      <Reveal className="w-full md:w-[46%]">
        <div className="relative">
          <div aria-hidden className="absolute inset-[8%] rounded-full" style={{ background: "radial-gradient(circle, rgba(243,210,139,0.18), rgba(138,106,216,0.1) 50%, transparent 72%)" }} />
          <img src={s.media} alt="" loading="lazy" className="relative mx-auto max-h-[70svh] w-auto max-w-full object-contain" style={{ WebkitMaskImage: FEATHER, maskImage: FEATHER }} />
        </div>
      </Reveal>
      <Reveal delay={0.1} className="w-full md:w-[54%]">
        <div className="text-center md:text-left">
          {s.kicker && <span className="font-script text-[1.9rem] leading-none text-[var(--sm-gold-light)]">{s.kicker}</span>}
          {s.title && <h3 className="font-display mt-2 text-[clamp(2rem,3.4vw,2.8rem)] leading-tight text-[var(--sm-white)]">{s.title}</h3>}
          <div className="mt-5 space-y-4">
            {s.body.map((b, i) => (
              <p key={i} className="font-body text-[1.2rem] leading-relaxed text-white/85">
                {b}
              </p>
            ))}
          </div>
        </div>
      </Reveal>
    </div>
  );
};

export default function About() {
  let photo = 0;
  return (
    <PageFrame testId="about-page" backdrop={<NightBackdrop />}>
      <Fireflies />
      <PageOpening icon="colibri" label="About" title={ARTIST_NAME} script="the true north star is found within">
        Singer, songwriter and guitarist from Fort Worth, Texas. Songs that are peaceful and fiery, introspective and expansive: made to leave you uplifted, heard and seen.
      </PageOpening>

      {ARC.map((a) => (
        <section key={a.n} aria-label={a.name} className="relative pt-16">
          <Reveal>
            <div className="flex flex-col items-center gap-3">
              <span className="font-label text-[0.7rem] tracking-[0.5em] text-[var(--sm-gold)]/80">{a.n}</span>
              <span className="hairline w-24" />
            </div>
          </Reveal>
          {a.ids
            .map((id) => byId[id])
            .filter(Boolean)
            .map((s) => {
              const flip = !s.bridge && photo++ % 2 === 1;
              return <Chapter key={s.id} s={s} flip={flip} />;
            })}
        </section>
      ))}

      {/* the invitation */}
      <section className="mx-auto flex max-w-2xl flex-col items-center px-6 pb-28 pt-20 text-center">
        <Reveal>
          <div className="flex flex-col items-center">
            <NorthStarMarkImage className="w-24" />
            <h2 className="font-display mt-8 text-[clamp(2rem,4vw,3rem)] leading-tight text-[var(--sm-white)]">
              If this resonates, <span className="text-gold-grad">walk with me.</span>
            </h2>
            <p className="font-body mt-4 max-w-md text-[1.15rem] text-white/75">Join the FAMS: {LIST_INCENTIVE.charAt(0).toLowerCase() + LIST_INCENTIVE.slice(1)}</p>
          </div>
        </Reveal>
        <Reveal delay={0.15} className="mt-9 w-full max-w-md">
          <ListSignupForm source="About" />
        </Reveal>
        <Reveal delay={0.25}>
          <p className="font-body mt-10 text-[1.1rem] text-white/70">
            An artist finding your way back to your art?{" "}
            <Link to="/artful-mastermind" className="text-[var(--sm-gold-light)] underline decoration-[var(--sm-gold)]/40 underline-offset-4 hover:text-white">
              The Artful Mastermind
            </Link>{" "}
            is for you.
          </p>
        </Reveal>
      </section>
    </PageFrame>
  );
}
