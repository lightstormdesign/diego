import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { ARTIST_NAME, FORMSPREE_FORM_ID, LAYLO_URL, LIST_INCENTIVE, SIGNUP_URL, TURNSTILE_SITE_KEY } from "@/data/site";

// The site's forms send from the server (worker/forms.js): booking and
// contact messages are emailed to Diego, and Join the List saves sign-ups. If
// that isn't set up yet (or can't be reached), each form falls back to
// opening a pre-filled email instead, so nothing is ever lost.

// The exact words a fan agrees to (the box is never pre-checked). The
// server keeps the same words with each sign-up as their consent record
// (worker/forms.js: keep the two identical).
export const SMS_CONSENT_TEXT =
  "Yes, text me about Diego Yirath's new music, shows and gatherings at the number above. Up to 4 msgs/month. Msg & data rates may apply. Reply STOP to opt out, HELP for help. Consent is not a condition of any purchase.";

// Contact and booking messages go to a Formspree form once it's set
// (FORMSPREE_FORM_ID): reply-to is the sender's email, and the subject says
// which form it came from.
async function sendToFormspree(data) {
  const { website, turnstile, kind, ...fields } = data;
  const name = fields.name || "someone";
  const body = {
    ...fields,
    _subject: kind === "booking" ? `Booking inquiry from ${name}` : `Message from ${name} (via your website)`,
    _gotcha: website || "", // Formspree's own spam trap
  };
  try {
    const res = await fetch(`https://formspree.io/f/${FORMSPREE_FORM_ID}`, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify(body),
    });
    if (res.ok) return { status: "ok" };
    const out = await res.json().catch(() => ({}));
    if (res.status >= 500) return { status: "fallback" };
    return { status: "error", message: out.errors?.[0]?.message || "Something went wrong. Please try again." };
  } catch (e) {
    return { status: "fallback" };
  }
}

// "ok", "fallback" (open the email instead) or "error" (with a message)
export async function sendForm(path, data) {
  if (path === "/api/contact" && FORMSPREE_FORM_ID) return sendToFormspree(data);
  try {
    const res = await fetch(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data) });
    if (res.ok) return { status: "ok" };
    if (res.status === 503 || res.status === 404) return { status: "fallback" };
    const body = await res.json().catch(() => ({}));
    if (res.status >= 500) return { status: "fallback" };
    return { status: "error", message: body.error || "Something went wrong. Please try again." };
  } catch (e) {
    return { status: "fallback" };
  }
}

export const fieldClass =
  "w-full rounded-lg border border-white/15 bg-[rgba(5,7,13,0.55)] px-4 py-2.5 font-body text-base text-white placeholder:text-white/45 focus:border-[var(--sm-gold)]/60 focus:outline-none";

// A field bots fill in and people never see.
export const Honeypot = ({ value, onChange }) => (
  <input
    type="text"
    name="website"
    tabIndex={-1}
    autoComplete="off"
    aria-hidden
    value={value}
    onChange={(e) => onChange(e.target.value)}
    style={{ position: "absolute", left: "-9999px", width: 1, height: 1, opacity: 0 }}
  />
);

// Cloudflare Turnstile, once its site key is set (TURNSTILE_SITE_KEY):
// usually invisible; hands back a token for the server to check.
let turnstileScript = null;
export const Turnstile = ({ onToken }) => {
  const box = useRef(null);
  useEffect(() => {
    if (!TURNSTILE_SITE_KEY) return;
    let widget = null;
    let gone = false;
    if (!turnstileScript) {
      turnstileScript = new Promise((resolve) => {
        const s = document.createElement("script");
        s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        s.async = true;
        s.onload = resolve;
        document.head.appendChild(s);
      });
    }
    turnstileScript.then(() => {
      if (gone || !box.current || !window.turnstile) return;
      widget = window.turnstile.render(box.current, {
        sitekey: TURNSTILE_SITE_KEY,
        theme: "dark",
        appearance: "interaction-only",
        callback: onToken,
        "expired-callback": () => onToken(""),
      });
    });
    return () => {
      gone = true;
      if (widget != null && window.turnstile) window.turnstile.remove(widget);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return TURNSTILE_SITE_KEY ? <div ref={box} className="flex justify-center" /> : null;
};

// ---- Join the List ----

// Any "Join the List" button opens the one sign-up window (mounted once in
// App.js). With Laylo set up instead (LAYLO_URL), it links there.
const OPEN = "diego:join-list";
export const openSignup = (source) => window.dispatchEvent(new CustomEvent(OPEN, { detail: source }));

export const JoinListButton = ({ source, className, children = "Join the FAMS", testId }) =>
  LAYLO_URL ? (
    <a href={LAYLO_URL} target="_blank" rel="noopener noreferrer" className={className} data-testid={testId}>
      {children}
    </a>
  ) : (
    <button type="button" onClick={() => openSignup(source)} className={className} data-testid={testId}>
      {children}
    </button>
  );

// His list (the FAMS), right on the page (Community, About, /connect, and the Join the
// List window): first name, email and/or phone (texts only with the box
// ticked), and city, for shows near them. Saved to his own list
// (worker/forms.js), which he sees on his admin page (/admin).
export const ListSignupForm = ({ source, button = "Join the FAMS", compact = false, onDone }) => {
  const [f, setF] = useState({ name: "", email: "", phone: "", city: "", smsConsent: false, website: "", turnstile: "" });
  const [state, setState] = useState({ status: "idle", message: "" });
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));
  const firstName = ARTIST_NAME.split(" ")[0];
  const submit = async (e) => {
    e.preventDefault();
    const hasPhone = f.phone.replace(/\D/g, "").length >= 10;
    if (!f.email.trim() && !hasPhone) return setState({ status: "error", message: "Add your email or your phone number." });
    if (f.phone.trim() && !hasPhone) return setState({ status: "error", message: "Enter your phone number with area code." });
    if (hasPhone && !f.smsConsent && !f.email.trim()) return setState({ status: "error", message: "Tick the box to get texts, or add your email." });
    setState({ status: "sending", message: "" });
    const r = await sendForm("/api/signup", { ...f, source });
    if (r.status === "ok") {
      setState({ status: "done", message: "" });
      onDone && onDone();
    } else if (r.status === "fallback") {
      setState({ status: "idle", message: "" });
      window.location.href = SIGNUP_URL;
    } else setState({ status: "error", message: r.message });
  };
  if (state.status === "done") {
    return (
      <div data-testid="signup-done" className="animate-glow-pulse rounded-2xl border border-[var(--sm-gold)]/30 bg-[rgba(8,11,28,0.7)] px-6 py-9 text-center">
        <img src="/diego-mark.webp" alt="" aria-hidden className="mx-auto h-14 w-14 object-contain" />
        <span className="font-script mt-4 block text-[1.5rem] leading-none text-[var(--sm-gold)]">you're in the FAMS</span>
        <p className="font-display mt-3 text-3xl">Welcome, family.</p>
        <p className="font-body mx-auto mt-3 max-w-xs text-sm font-light text-white/65">{firstName} will reach out with new songs, shows and gatherings.</p>
      </div>
    );
  }
  return (
    <form
      onSubmit={submit}
      noValidate
      data-testid="list-form"
      className={`space-y-3 rounded-2xl border border-white/10 bg-[rgba(8,11,28,0.6)] text-left ${compact ? "p-4" : "p-5"}`}
    >
      <input className={fieldClass} type="text" autoComplete="given-name" placeholder="First name" value={f.name} onChange={set("name")} maxLength={100} />
      <input className={fieldClass} type="email" autoComplete="email" placeholder="Email" value={f.email} onChange={set("email")} maxLength={200} />
      <input className={fieldClass} type="tel" autoComplete="tel" inputMode="tel" placeholder="Phone, for texts (optional)" value={f.phone} onChange={set("phone")} maxLength={30} />
      <input className={fieldClass} type="text" autoComplete="address-level2" placeholder="Your city (for shows near you)" value={f.city} onChange={set("city")} maxLength={100} />
      {f.phone.trim() && (
        <label className="flex cursor-pointer items-start gap-3 pt-1">
          <input type="checkbox" checked={f.smsConsent} onChange={set("smsConsent")} className="mt-1 h-4 w-4 shrink-0 accent-[var(--sm-gold)]" data-testid="list-consent" />
          <span className="font-body text-[0.72rem] font-light leading-relaxed text-white/60">{SMS_CONSENT_TEXT}</span>
        </label>
      )}
      <Honeypot value={f.website} onChange={(v) => setF((x) => ({ ...x, website: v }))} />
      <Turnstile onToken={(t) => setF((x) => ({ ...x, turnstile: t }))} />
      {state.status === "error" && <p className="font-body text-sm text-[#f0b0c4]">{state.message}</p>}
      <button
        type="submit"
        disabled={state.status === "sending"}
        className="mt-1 w-full rounded-full bg-[var(--sm-gold)] px-6 py-3 font-label text-sm tracking-[0.1em] text-[var(--sm-black)] transition-colors hover:bg-[var(--sm-gold-light)] disabled:opacity-60"
      >
        {state.status === "sending" ? "Joining…" : button}
      </button>
      <p className="font-body text-center text-[0.65rem] text-white/40">
        No spam, ever. Unsubscribe anytime.{" "}
        <a href="/privacy" className="underline decoration-white/20 underline-offset-2 hover:text-white/70">
          Privacy
        </a>
      </p>
    </form>
  );
};

export const SignupDialog = () => {
  const [open, setOpen] = useState(false);
  const [source, setSource] = useState("");
  const [round, setRound] = useState(0); // a fresh form each time it opens

  useEffect(() => {
    const onOpen = (e) => {
      setSource(e.detail || "");
      setRound((n) => n + 1);
      setOpen(true);
    };
    window.addEventListener(OPEN, onOpen);
    return () => window.removeEventListener(OPEN, onOpen);
  }, []);
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!open) return null;
  const firstName = ARTIST_NAME.split(" ")[0];
  return (
    <div className="fixed inset-0 z-[9500] flex items-center justify-center overflow-y-auto bg-[rgba(3,4,10,0.78)] px-5 py-8" onClick={() => setOpen(false)} role="presentation">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="signup-title"
        data-testid="signup-dialog"
        onClick={(e) => e.stopPropagation()}
        className="relative my-auto w-full max-w-md rounded-2xl border border-[var(--sm-gold)]/25 bg-[#0b1026]/95 px-5 pb-6 pt-8 text-center shadow-[0_40px_120px_-30px_rgba(138,106,216,0.45)]"
      >
        <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="absolute right-3 top-3 p-2 text-white/50 hover:text-white">
          <X size={18} />
        </button>
        <span className="font-script block text-[1.45rem] leading-none text-[var(--sm-gold)]">walk with me</span>
        <h2 id="signup-title" className="font-display mt-2 text-3xl">
          Join the FAMS
        </h2>
        <p className="font-body mx-auto mt-2 max-w-xs text-sm font-light text-white/60">{LIST_INCENTIVE}</p>
        <div className="mt-5">
          <ListSignupForm key={round} source={source} compact />
        </div>
      </div>
    </div>
  );
};
