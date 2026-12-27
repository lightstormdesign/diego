import { useState } from "react";
import { Download, Mail } from "lucide-react";
import { Reveal } from "@/components/site/Reveal";
import { Honeypot, Turnstile, fieldClass, sendForm } from "@/components/site/Forms";
import { PageFrame, PageOpening, SectionTitle } from "@/components/site/page/PageParts";
import {
  ARTIST_NAME,
  BIO,
  BOOKING_COPY,
  BOOKING_EMAIL,
  BOOKING_STATUS,
  EPK_BANNER_TEXT,
  EPK_PHOTOS,
  EPK_STATS,
  HERO_QUOTE,
  LIVE_HISTORY,
  PERFORMANCES,
  PRESS_QUOTES,
  SITE_LOCATION,
  SOCIALS,
  TECH_RIDER,
  YOUTUBE_URL,
} from "@/data/site";

// EPK: for bookers. Bio, photos (each downloadable at full size from
// /press), live history, booking, socials, the tech rider. Numbers are left
// out until they help him (EPK_STATS is empty: his views are 500-800, and
// the brief says not to spotlight small numbers).
const pressFile = (webp) => webp.replace(/^\//, "/press/").replace(/\.webp$/, ".jpg");

const StagePlot = () => (
  <svg viewBox="0 0 320 200" className="mx-auto w-full max-w-sm" aria-label="Stage plot: solo voice and acoustic guitar">
    <rect x="10" y="10" width="300" height="150" rx="8" fill="none" stroke="rgba(246,239,227,0.25)" />
    <text x="160" y="30" textAnchor="middle" fill="rgba(246,239,227,0.45)" fontSize="9" letterSpacing="2">STAGE</text>
    <circle cx="160" cy="92" r="16" fill="none" stroke="#f3d28b" />
    <text x="160" y="96" textAnchor="middle" fill="#f3d28b" fontSize="10">Diego</text>
    <text x="160" y="124" textAnchor="middle" fill="rgba(246,239,227,0.7)" fontSize="8.5">vocal mic · guitar DI · stool</text>
    <rect x="140" y="136" width="40" height="14" rx="3" fill="none" stroke="rgba(246,239,227,0.6)" />
    <text x="160" y="146" textAnchor="middle" fill="rgba(246,239,227,0.7)" fontSize="7.5">wedge</text>
    <text x="215" y="60" fill="#f3d28b" fontSize="8.5">⚡ power</text>
    <text x="160" y="185" textAnchor="middle" fill="rgba(246,239,227,0.45)" fontSize="8.5" letterSpacing="2">AUDIENCE</text>
  </svg>
);

const TechRider = () => (
  <details className="group rounded-2xl border border-white/12 bg-[rgba(8,11,28,0.55)] px-5 py-4 text-left sm:px-7">
    <summary className="flex cursor-pointer list-none items-center justify-between gap-4">
      <span>
        <span className="font-display block text-2xl text-white">Stage Plot &amp; Tech Rider</span>
        <span className="font-body mt-0.5 block text-sm text-white/55">{TECH_RIDER.lineup}</span>
      </span>
      <span className="font-label shrink-0 text-xs uppercase tracking-[0.18em] text-[var(--sm-gold)] group-open:hidden">View</span>
      <span className="font-label hidden shrink-0 text-xs uppercase tracking-[0.18em] text-[var(--sm-gold)] group-open:inline">Close</span>
    </summary>
    <div className="mt-6">
      <StagePlot />
      <p className="font-body mt-4 text-sm text-white/65">
        Set length: {TECH_RIDER.setLength} · {TECH_RIDER.changeover}
      </p>
      <p className="font-label mt-5 text-xs uppercase tracking-[0.18em] text-[var(--sm-gold)]">Input list</p>
      <table className="font-body mt-2 w-full text-sm text-white/75">
        <tbody>
          {TECH_RIDER.inputs.map((r) => (
            <tr key={r.ch} className="border-b border-white/10 align-top">
              <td className="py-1.5 pr-3 tabular-nums text-white/45">{r.ch}</td>
              <td className="py-1.5 pr-3 text-white/85">{r.source}</td>
              <td className="py-1.5 text-white/60">{r.mic}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="font-body mt-3 text-sm text-white/65">Monitors: {TECH_RIDER.monitors}</p>
      <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
        {[
          ["Venue provides", TECH_RIDER.venueProvides],
          ["Artist brings", TECH_RIDER.artistBrings],
        ].map(([h, list]) => (
          <div key={h}>
            <p className="font-label text-xs uppercase tracking-[0.18em] text-[var(--sm-gold)]">{h}</p>
            <ul className="font-body mt-2 space-y-1 text-sm text-white/70">
              {list.map((x) => (
                <li key={x}>· {x}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  </details>
);

// a booking inquiry, sent from the site to his inbox (worker/forms.js),
// reply-to the organizer; until that's set up, a pre-filled email
const BookingForm = () => {
  const [f, setF] = useState({ name: "", email: "", event: "", dateLocation: "", budget: "", details: "", website: "", turnstile: "" });
  const [state, setState] = useState({ status: "idle", message: "" });
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const mailto = () => {
    const subject = encodeURIComponent(`Booking inquiry: ${f.event || ARTIST_NAME}`);
    const body = encodeURIComponent(
      `Name: ${f.name}\nEmail: ${f.email}\nEvent: ${f.event}\nDate(s) & location: ${f.dateLocation}\nBudget range: ${f.budget}\nDetails: ${f.details}`
    );
    window.location.href = `mailto:${BOOKING_EMAIL}?subject=${subject}&body=${body}`;
  };
  const submit = async (e) => {
    e.preventDefault();
    setState({ status: "sending", message: "" });
    const { website, turnstile, ...fields } = f;
    const r = await sendForm("/api/contact", { kind: "booking", ...fields, website, turnstile });
    if (r.status === "ok") setState({ status: "done", message: "" });
    else if (r.status === "fallback") {
      setState({ status: "idle", message: "" });
      mailto();
    } else setState({ status: "error", message: r.message });
  };
  if (state.status === "done") {
    return (
      <div className="mt-8 rounded-2xl border border-[var(--sm-gold)]/25 bg-black/30 px-6 py-10 text-center" data-testid="booking-sent">
        <span className="overline">Inquiry sent</span>
        <p className="font-display mt-4 text-3xl text-[var(--sm-text)]">Thank you, {f.name.split(" ")[0]}.</p>
        <p className="font-body mx-auto mt-3 max-w-sm text-white/70">It's in Diego's inbox. He'll be in touch soon.</p>
      </div>
    );
  }
  return (
    <form onSubmit={submit} className="mt-8 grid grid-cols-1 gap-3 text-left sm:grid-cols-2" data-testid="booking-form">
      <input required placeholder="Name*" value={f.name} onChange={set("name")} autoComplete="name" className={fieldClass} />
      <input required type="email" placeholder="Email*" value={f.email} onChange={set("email")} autoComplete="email" className={fieldClass} />
      <input required placeholder="Event or venue*" value={f.event} onChange={set("event")} className={fieldClass} />
      <input placeholder="Date(s) & location" value={f.dateLocation} onChange={set("dateLocation")} className={fieldClass} />
      <input placeholder="Budget range" value={f.budget} onChange={set("budget")} className={`${fieldClass} sm:col-span-2`} />
      <textarea rows={4} placeholder="Tell Diego about the event" value={f.details} onChange={set("details")} className={`${fieldClass} sm:col-span-2`} />
      <div className="sm:col-span-2">
        <Honeypot value={f.website} onChange={(v) => setF((x) => ({ ...x, website: v }))} />
        <Turnstile onToken={(t) => setF((x) => ({ ...x, turnstile: t }))} />
      </div>
      {state.status === "error" && <p className="font-body text-sm text-[#f0b0c4] sm:col-span-2">{state.message}</p>}
      <button type="submit" disabled={state.status === "sending"} className="btn-solid rounded-full px-8 py-3.5 font-label text-sm tracking-[0.12em] disabled:opacity-60 sm:col-span-2">
        {state.status === "sending" ? "Sending…" : "Send booking inquiry"}
      </button>
    </form>
  );
};

// the EPK's backdrop: deep space, mostly black with a breath of blue, a
// field of stars, and Diego raising his guitar as a faint silver silhouette
// (cut from the studio white; it fades out bottom up and from the left in
// the image itself, so no CSS masks)
const EpkBackdrop = () => (
  <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#020204]">
    <div className="absolute inset-0" style={{ background: "radial-gradient(ellipse 80% 55% at 75% 20%, rgba(28,38,92,0.28), transparent 70%), radial-gradient(ellipse 60% 45% at 10% 95%, rgba(20,26,70,0.18), transparent 70%)" }} />
    <div className="absolute inset-0" style={{ backgroundImage: "url(/diego-stars-tile.webp)", backgroundSize: "640px 640px" }} />
    <div className="absolute inset-0 opacity-60" style={{ backgroundImage: "url(/diego-stars-tile.webp)", backgroundSize: "380px 380px", backgroundPosition: "137px 211px" }} />
    <img
      src="/diego-epk-silhouette.webp"
      alt=""
      width={866}
      height={1295}
      className="absolute bottom-0 right-[-14%] h-[92svh] w-auto max-w-none select-none sm:right-[4%]"
      style={{ opacity: 0.3 }}
    />
  </div>
);

export default function EPK() {
  return (
    <PageFrame testId="epk-page" backdrop={<EpkBackdrop />}>
      <PageOpening icon="bear" label="Electronic Press Kit" title={ARTIST_NAME} script={`singer-songwriter · ${SITE_LOCATION}`} />

      {/* a slow banner */}
      <div className="mt-12 overflow-hidden border-y border-white/10 bg-[rgba(8,11,28,0.55)] py-3" aria-hidden>
        <div className="marquee-track flex w-max whitespace-nowrap">
          {Array.from({ length: 8 }, (_, i) => (
            <span key={i} className="font-label px-8 text-xs uppercase tracking-[0.3em] text-[var(--sm-gold-light)]/85">
              {EPK_BANNER_TEXT}
            </span>
          ))}
        </div>
      </div>

      <div className="mx-auto max-w-5xl space-y-20 px-5 pb-32 pt-16">
        {/* bio */}
        <section className="mx-auto max-w-2xl">
          <Reveal delay={0.1}>
            <div>
              <SectionTitle kicker="bio">About Diego</SectionTitle>
              <div className="mt-6 space-y-4 text-center">
                {BIO.map((p, i) => (
                  <p key={i} className="font-body text-[1.18rem] leading-relaxed text-white/85">
                    {p}
                  </p>
                ))}
                <p className="font-script pt-2 text-[1.7rem] leading-tight text-[var(--sm-gold-light)]">“{HERO_QUOTE}”</p>
              </div>
            </div>
          </Reveal>
        </section>

        {EPK_STATS.length > 0 && (
          <section className="grid grid-cols-2 gap-6 sm:grid-cols-4">
            {EPK_STATS.map((s) => (
              <div key={s.label} className="text-center">
                <p className="font-display text-4xl text-[var(--sm-gold-light)]">{s.value}</p>
                <p className="font-label mt-1 text-xs uppercase tracking-[0.2em] text-white/60">{s.label}</p>
              </div>
            ))}
          </section>
        )}

        {PRESS_QUOTES.length > 0 && (
          <section className="space-y-6 text-center">
            {PRESS_QUOTES.map((q) => (
              <blockquote key={q.quote} className="font-accent text-2xl text-white/85">
                “{q.quote}” <span className="font-label block pt-2 text-xs uppercase tracking-[0.2em] text-white/50">{q.source}</span>
              </blockquote>
            ))}
          </section>
        )}

        {/* press photos */}
        <section>
          <Reveal>
            <SectionTitle kicker="press photos">Photos</SectionTitle>
            <p className="font-body mt-3 text-center text-white/60">Tap a photo to download it at full size.</p>
          </Reveal>
          <div className="mt-8 columns-2 gap-4 sm:columns-3 [&>*]:mb-4">
            {EPK_PHOTOS.map((src, i) => (
              <Reveal key={src} delay={(i % 3) * 0.05}>
                <a href={pressFile(src)} download className="press-photo group relative block overflow-hidden rounded-xl" aria-label={`Download press photo ${i + 1}`}>
                  <img src={src} alt="" loading="lazy" className="w-full object-cover" />
                  <span className="absolute bottom-2 right-2 rounded-full bg-black/55 p-2 text-white/85 opacity-0 transition-opacity group-hover:opacity-100">
                    <Download size={14} />
                  </span>
                </a>
              </Reveal>
            ))}
          </div>
        </section>

        {/* live */}
        <section className="grid gap-10 md:grid-cols-2">
          <Reveal>
            <div className="text-center md:text-left">
              <SectionTitle kicker="on stage">Live</SectionTitle>
              <p className="font-body mt-5 text-[1.15rem] leading-relaxed text-white/80">{LIVE_HISTORY}</p>
              <ul className="font-body mt-4 space-y-2 text-[1.1rem] text-white/75">
                {PERFORMANCES.map((p) => (
                  <li key={p}>✦ {p}</li>
                ))}
              </ul>
              <a href={YOUTUBE_URL} target="_blank" rel="noopener noreferrer" className="font-label mt-6 inline-block text-xs uppercase tracking-[0.22em] text-[var(--sm-gold-light)] underline decoration-[var(--sm-gold)]/40 underline-offset-4">
                Watch on YouTube
              </a>
            </div>
          </Reveal>
          <Reveal delay={0.1}>
            <TechRider />
          </Reveal>
        </section>

        {/* booking */}
        <section id="booking" className="rounded-[1.75rem] border border-white/10 bg-[rgba(8,11,28,0.62)] px-5 py-12 text-center sm:px-10">
          <Reveal>
            <span className="overline">{BOOKING_STATUS}</span>
            <h2 className="font-display mt-3 text-[clamp(2rem,4vw,3rem)] text-[var(--sm-white)]">Book Diego</h2>
            <p className="font-body mx-auto mt-3 max-w-lg text-[1.15rem] text-white/75">{BOOKING_COPY}</p>
            <a href={`mailto:${BOOKING_EMAIL}`} className="font-accent mt-4 inline-flex items-center gap-2 text-xl text-[var(--sm-gold-light)] hover:text-white">
              <Mail size={18} /> {BOOKING_EMAIL}
            </a>
          </Reveal>
          <div className="mx-auto max-w-2xl">
            <BookingForm />
          </div>
          <div className="mt-10 flex flex-wrap justify-center gap-x-7 gap-y-3">
            {SOCIALS.map((s) => (
              <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" className="font-label text-xs uppercase tracking-[0.22em] text-white/60 hover:text-[var(--sm-gold-light)]">
                {s.label}
              </a>
            ))}
          </div>
        </section>
      </div>
    </PageFrame>
  );
}
