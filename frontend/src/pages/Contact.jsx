import { Navbar } from "@/components/site/Navbar";
import { Footer } from "@/components/site/Footer";
import { Reveal } from "@/components/site/Reveal";
import { useState } from "react";
import { Link } from "react-router-dom";
import { ARTIST_NAME, SITE_CONTACT, SOCIALS } from "@/data/site";
import { Honeypot, Turnstile, fieldClass, sendForm } from "@/components/site/Forms";
import { NavIcon } from "@/components/site/NavIcons";

// A message to Diego, sent from the site (worker/forms.js) with reply-to set to
// the visitor. Until that's set up, it opens a pre-filled email instead.
const ContactForm = () => {
  const [f, setF] = useState({ name: "", email: "", message: "", website: "", turnstile: "" });
  const [state, setState] = useState({ status: "idle", message: "" });
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const submit = async (e) => {
    e.preventDefault();
    setState({ status: "sending", message: "" });
    const r = await sendForm("/api/contact", { kind: "contact", ...f });
    if (r.status === "ok") setState({ status: "done", message: "" });
    else if (r.status === "fallback") {
      setState({ status: "idle", message: "" });
      window.location.href = `mailto:${SITE_CONTACT.email}?subject=${encodeURIComponent(`Hello from ${f.name || "your website"}`)}&body=${encodeURIComponent(f.message)}`;
    } else setState({ status: "error", message: r.message });
  };
  if (state.status === "done") {
    return (
      <div className="mt-10 w-full max-w-md rounded-xl border border-[var(--sm-gold)]/25 bg-black/30 px-6 py-10" data-testid="contact-sent">
        <span className="overline">Message sent</span>
        <p className="font-display mt-4 text-2xl text-[var(--sm-text)]">Thank you, {f.name.split(" ")[0]}.</p>
        <p className="font-body mt-3 text-base text-white/65">{ARTIST_NAME.split(" ")[0]} will get back to you soon.</p>
      </div>
    );
  }
  return (
    <form onSubmit={submit} className="mt-10 w-full max-w-md space-y-3 text-left" data-testid="contact-form">
      <input required placeholder="Name*" value={f.name} onChange={set("name")} autoComplete="name" className={fieldClass} />
      <input required type="email" placeholder="Email*" value={f.email} onChange={set("email")} autoComplete="email" className={fieldClass} />
      <textarea required rows={4} placeholder="Message*" value={f.message} onChange={set("message")} className={fieldClass} />
      <Honeypot value={f.website} onChange={(v) => setF((x) => ({ ...x, website: v }))} />
      <Turnstile onToken={(t) => setF((x) => ({ ...x, turnstile: t }))} />
      {state.status === "error" && <p className="font-body text-sm text-[#f0b0c4]">{state.message}</p>}
      <button
        type="submit"
        disabled={state.status === "sending"}
        className="btn-solid w-full rounded-full px-8 py-3.5 font-label text-sm tracking-[0.12em] disabled:opacity-60"
      >
        {state.status === "sending" ? "Sending…" : "Send Message"}
      </button>
    </form>
  );
};

// A photo of him behind the page, faded and dark, so the form reads over it.
const CONTACT_PHOTO = "/diego-hero-05-night-rocks.webp";

export default function Contact() {
  return (
    <div className="relative min-h-screen bg-[var(--sm-black)]">
      {/* his photo, faded and dark: on a phone across the top, clear above
          the form; on a computer filling the right half, the form beside it */}
      <div aria-hidden className="fixed inset-0 z-0 overflow-hidden">
        <div className="absolute inset-x-0 top-0 h-[70vh] overflow-hidden sm:inset-y-0 sm:left-auto sm:right-0 sm:h-full sm:w-[58%]">
          <img src={CONTACT_PHOTO} alt="" className="animate-kenburns h-full w-full object-cover" style={{ objectPosition: "50% 30%", opacity: 0.6 }} />
          {/* fades into the page below (phone) or to the left (computer) */}
          <div className="absolute inset-0 sm:hidden" style={{ background: "linear-gradient(to bottom, rgba(5,7,13,0.3) 0%, rgba(5,7,13,0.25) 35%, rgba(5,7,13,0.8) 70%, var(--sm-black) 100%)" }} />
          <div className="absolute inset-0 hidden sm:block" style={{ background: "linear-gradient(to right, var(--sm-black) 0%, rgba(5,7,13,0.6) 30%, rgba(5,7,13,0.25) 65%, rgba(5,7,13,0.45) 100%)" }} />
        </div>
        
      </div>
      <Navbar />
      <main className="relative z-10 flex min-h-screen flex-col items-center px-6 pb-16 pt-[max(18rem,44vh)] text-center sm:w-[52%] sm:justify-center sm:pt-32">
        <Reveal>
          <NavIcon name="mushroom" className="mx-auto mb-5 h-10 w-10 text-[var(--sm-gold)]" />
          <span className="overline">Contact</span>
          <h1 className="font-display mt-5 text-[clamp(2.6rem,5vw,3.8rem)] font-normal text-[var(--sm-text)]">Say hello</h1>
          <p className="font-script mt-2 text-[1.9rem] text-[var(--sm-gold-light)]">every message is read</p>
        </Reveal>
        <ContactForm />
        <Reveal delay={0.15}>
          <div className="mt-10 flex flex-col items-center gap-3">
            <a
              href={`mailto:${SITE_CONTACT.email}`}
              className="font-accent text-lg text-[var(--sm-gold-light)] transition-colors hover:text-white"
            >
              {SITE_CONTACT.email}
            </a>
            <Link
              to="/epk"
              className="font-body text-base text-white/65 transition-colors hover:text-white"
            >
              Booking a show? Visit the EPK &rarr;
            </Link>
          </div>
        </Reveal>
        <Reveal delay={0.3}>
          <div className="mt-10 flex items-center justify-center gap-7">
            {SOCIALS.map((s) => (
              <a
                key={s.label}
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                className="font-label text-xs uppercase tracking-[0.2em] text-white/60 transition-colors hover:text-[var(--sm-gold-light)]"
              >
                {s.label}
              </a>
            ))}
          </div>
        </Reveal>
      </main>
      <Footer />
    </div>
  );
}
