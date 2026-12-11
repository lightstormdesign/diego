import { useEffect, useMemo, useState } from "react";
import { Check, Download, Loader2, LogOut, Search } from "lucide-react";
import { ARTIST_NAME } from "@/data/site";

// His admin page (/admin): everyone who's joined his list (the FAMS) from the site
// (Community, About, /connect, the Join the List window), newest first.
// Password-protected (the ADMIN_KEY secret on the server, worker/forms.js);
// the password is remembered on his device until he signs out. Not linked
// anywhere and kept out of search engines.
const STORE = "diego-admin-key";
const remembered = () => {
  try {
    return localStorage.getItem(STORE) || "";
  } catch (e) {
    return "";
  }
};
const remember = (k) => {
  try {
    if (k) localStorage.setItem(STORE, k);
    else localStorage.removeItem(STORE);
  } catch (e) {}
};
const when = (iso) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
};
const field =
  "w-full rounded-lg border border-white/15 bg-black/40 px-4 py-2.5 font-body text-sm text-white placeholder:text-white/40 focus:border-[var(--sm-gold)]/60 focus:outline-none";

export default function Admin() {
  const [key, setKey] = useState(remembered);
  const [typed, setTyped] = useState("");
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [q, setQ] = useState("");
  const [copied, setCopied] = useState("");

  useEffect(() => {
    document.title = `Your List · ${ARTIST_NAME}`;
    let m = document.querySelector('meta[name="robots"]');
    if (!m) {
      m = document.createElement("meta");
      m.name = "robots";
      document.head.appendChild(m);
    }
    m.content = "noindex, nofollow";
    return () => m.remove();
  }, []);

  useEffect(() => {
    if (!key) return;
    setLoading(true);
    setError("");
    fetch("/api/signups", { headers: { "x-admin-key": key } })
      .then(async (r) => {
        const d = await r.json().catch(() => ({}));
        if (r.status === 401) {
          remember("");
          setKey("");
          throw new Error("That password isn't right.");
        }
        if (!r.ok) throw new Error(d.error || "Couldn't load your list. Try again in a moment.");
        remember(key);
        setRows(d.signups || []);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [key]);

  const shown = useMemo(() => {
    if (!rows) return [];
    const s = q.trim().toLowerCase();
    return s ? rows.filter((r) => [r.name, r.email, r.phone, r.city, r.source].some((v) => (v || "").toLowerCase().includes(s))) : rows;
  }, [rows, q]);
  const emails = rows ? rows.filter((r) => r.email).map((r) => r.email) : [];
  const texts = rows ? rows.filter((r) => r.phone && r.sms_consent).map((r) => r.phone) : [];

  const copy = async (label, list) => {
    try {
      await navigator.clipboard.writeText(list.join(", "));
      setCopied(label);
      setTimeout(() => setCopied(""), 1800);
    } catch (e) {}
  };
  const download = async () => {
    const r = await fetch("/api/signups.csv", { headers: { "x-admin-key": key } });
    if (!r.ok) return setError("Couldn't make the spreadsheet. Try again in a moment.");
    const url = URL.createObjectURL(await r.blob());
    const a = document.createElement("a");
    a.href = url;
    a.download = `diego-fams-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const signOut = () => {
    remember("");
    setKey("");
    setRows(null);
    setTyped("");
  };

  return (
    <div className="min-h-screen bg-[var(--sm-black)] px-5 pb-16 pt-10 text-[var(--sm-text)]" style={{ paddingBottom: "max(4rem, env(safe-area-inset-bottom))" }}>
      <div className="mx-auto max-w-3xl">
        <header className="flex items-center justify-between gap-4">
          <span className="font-display text-xl tracking-[0.14em] text-[var(--sm-white)]">{ARTIST_NAME}</span>
          {key && rows && (
            <button type="button" onClick={signOut} className="flex items-center gap-1.5 font-body text-xs text-white/50 hover:text-white">
              <LogOut size={14} /> Sign out
            </button>
          )}
        </header>

        {!key ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (typed.trim()) setKey(typed.trim());
            }}
            className="mx-auto mt-24 max-w-sm text-center"
          >
            <span className="font-script block text-[1.5rem] leading-none text-[var(--sm-gold)]">your list</span>
            <h1 className="font-display mt-3 text-4xl">Welcome back</h1>
            <p className="font-body mt-3 text-sm font-light text-white/60">Enter your password to see everyone who's joined your list.</p>
            <input type="password" autoComplete="current-password" placeholder="Password" value={typed} onChange={(e) => setTyped(e.target.value)} className={`${field} mt-7`} autoFocus />
            {error && <p className="font-body mt-3 text-sm text-[#f0a48a]">{error}</p>}
            <button type="submit" className="mt-4 w-full rounded-full bg-[var(--sm-gold)] px-6 py-3 font-body text-sm font-medium text-[var(--sm-black)] hover:bg-[var(--sm-gold-light)]">
              Open my list
            </button>
          </form>
        ) : loading || !rows ? (
          <div className="mt-24 flex flex-col items-center gap-4 text-center">
            {error ? (
              <>
                <p className="font-body text-sm text-[#f0a48a]">{error}</p>
                <button type="button" onClick={signOut} className="font-body text-xs text-white/50 underline">
                  Back
                </button>
              </>
            ) : (
              <Loader2 className="animate-spin text-white/40" />
            )}
          </div>
        ) : (
          <>
            <span className="font-script mt-10 block text-[1.5rem] leading-none text-[var(--sm-gold)]">your list</span>
            <h1 className="font-display mt-2 text-4xl">Your people</h1>

            <div className="mt-6 grid grid-cols-3 gap-3">
              {[
                [rows.length, "On your list"],
                [emails.length, "Emails"],
                [texts.length, "OK to text"],
              ].map(([n, label]) => (
                <div key={label} className="rounded-xl border border-white/10 bg-black/25 px-3 py-4 text-center">
                  <p className="font-display text-3xl text-[var(--sm-gold-light)]">{n}</p>
                  <p className="font-body mt-1 text-[0.65rem] uppercase tracking-[0.15em] text-white/50">{label}</p>
                </div>
              ))}
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              <button type="button" onClick={download} className="flex items-center gap-2 rounded-full bg-[var(--sm-gold)] px-5 py-2.5 font-body text-xs font-medium text-[var(--sm-black)] hover:bg-[var(--sm-gold-light)]">
                <Download size={14} /> Download spreadsheet
              </button>
              <button type="button" disabled={!emails.length} onClick={() => copy("emails", emails)} className="flex items-center gap-2 rounded-full border border-white/20 px-5 py-2.5 font-body text-xs text-white/80 hover:border-[var(--sm-gold)]/60 disabled:opacity-40">
                {copied === "emails" ? <Check size={14} /> : null} Copy all emails
              </button>
              <button type="button" disabled={!texts.length} onClick={() => copy("texts", texts)} className="flex items-center gap-2 rounded-full border border-white/20 px-5 py-2.5 font-body text-xs text-white/80 hover:border-[var(--sm-gold)]/60 disabled:opacity-40">
                {copied === "texts" ? <Check size={14} /> : null} Copy text numbers
              </button>
            </div>

            <div className="relative mt-5">
              <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-white/35" />
              <input placeholder="Search names, emails, cities…" value={q} onChange={(e) => setQ(e.target.value)} className={`${field} pl-10`} />
            </div>

            {rows.length === 0 ? (
              <p className="font-body mt-10 text-center text-sm font-light text-white/55">No one yet. When people join from your site, they'll show up here.</p>
            ) : (
              <ul className="mt-5 divide-y divide-white/10 rounded-xl border border-white/10 bg-black/20">
                {shown.map((r, i) => (
                  <li key={i} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-4 py-3">
                    <div className="min-w-0">
                      <p className="font-body text-sm text-white">{r.name || <span className="text-white/45">No name</span>}</p>
                      <p className="font-body break-all text-xs text-white/60">
                        {[r.email, r.phone && `${r.phone}${r.sms_consent ? " · OK to text" : ""}`].filter(Boolean).join("  ·  ")}
                      </p>
                    </div>
                    <p className="font-body text-right text-[0.7rem] text-white/40">
                      {[r.city, r.source && `via ${r.source}`, when(r.created_at)].filter(Boolean).join(" · ")}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </div>
  );
}
