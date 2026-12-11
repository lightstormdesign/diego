// The site's forms, sent from the server (worker/index.js routes here):
//
//   POST /api/contact      the EPK booking form and the Contact page form:
//                          emailed to him through Resend, with reply-to set
//                          to the visitor (he just hits reply), and a short
//                          "got it" email back to the visitor
//   POST /api/signup       Join the List: saved in the D1 database (one row
//                          per email; signing up again updates it), and she
//                          gets an email for each new sign-up
//   GET  /api/signups      the list, for his admin page (/admin; needs the
//                          ADMIN_KEY password)
//   GET  /api/signups.csv  the whole list as a spreadsheet (same password)
//
// Settings (wrangler.jsonc vars, and secrets in the Cloudflare dashboard):
//   RESEND_API_KEY   secret: Resend's API key
//   FORM_FROM        the sender, on a domain verified in Resend
//   CONTACT_TO       where contact messages and sign-up notices go
//   BOOKING_TO       where booking inquiries go (defaults to CONTACT_TO)
//   TURNSTILE_SECRET secret, optional: Cloudflare Turnstile spam check
//   ADMIN_KEY        secret: the password for his admin page and the
//                    spreadsheet (EXPORT_KEY, its old name, still works)
//   DB               the D1 database binding (for the list)
//
// Until Resend (forms) or the database (sign-ups) is set up, these answer
// 503 and the site falls back to opening a pre-filled email, as before.

const RESEND = "https://api.resend.com";
const LIMITS = { name: 120, email: 200, phone: 40, event: 200, dateLocation: 200, budget: 120, details: 5000, message: 5000, source: 60 };

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });

const clean = (v, max) => (typeof v === "string" ? v.replace(/\u0000/g, "").trim().slice(0, max) : "");
const isEmail = (e) => /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/.test(e);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

async function readBody(request) {
  if (request.method !== "POST") return null;
  if ((Number(request.headers.get("content-length")) || 0) > 20000) return null;
  try {
    return await request.json();
  } catch (e) {
    return null;
  }
}

// Spam: a hidden "website" field people never fill, and Cloudflare Turnstile
// when it's set up.
async function human(body, request, env) {
  if (body.website) return false;
  if (!env.TURNSTILE_SECRET) return true;
  const form = new FormData();
  form.append("secret", env.TURNSTILE_SECRET);
  form.append("response", clean(body.turnstile, 4000));
  const ip = request.headers.get("cf-connecting-ip");
  if (ip) form.append("remoteip", ip);
  try {
    const res = await fetch(env.TURNSTILE_VERIFY || "https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: form });
    return (await res.json()).success === true;
  } catch (e) {
    return false;
  }
}

async function sendEmail(env, { to, replyTo, subject, html, text }) {
  const res = await fetch(`${env.RESEND_API_BASE || RESEND}/emails`, {
    method: "POST",
    headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({ from: env.FORM_FROM, to: [to], reply_to: replyTo, subject, html, text }),
  });
  if (!res.ok) throw new Error(`resend ${res.status}`);
}

const table = (rows) =>
  `<table cellpadding="6" style="border-collapse:collapse;font:14px/1.5 -apple-system,Segoe UI,sans-serif;color:#222">${rows
    .filter(([, v]) => v)
    .map(([k, v]) => `<tr><td style="color:#888;vertical-align:top;white-space:nowrap">${esc(k)}</td><td>${esc(v).replace(/\n/g, "<br>")}</td></tr>`)
    .join("")}</table>`;
const plain = (rows) => rows.filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join("\n");

// ---- /api/contact ----

export async function contact(request, env, ctx) {
  const body = await readBody(request);
  if (!body) return json({ error: "bad request" }, 400);
  if (!env.RESEND_API_KEY || !env.FORM_FROM || !env.CONTACT_TO) return json({ error: "forms not set up" }, 503);
  if (!(await human(body, request, env))) return json({ error: "spam check failed" }, 400);
  const f = Object.fromEntries(Object.entries(LIMITS).map(([k, max]) => [k, clean(body[k], max)]));
  if (!f.name || !isEmail(f.email)) return json({ error: "name and a valid email are required" }, 400);
  const booking = body.kind === "booking";
  if (booking && (!f.event || !f.dateLocation)) return json({ error: "event, date and location are required" }, 400);
  if (!booking && !f.message) return json({ error: "a message is required" }, 400);

  const rows = booking
    ? [["Name", f.name], ["Email", f.email], ["Event / festival", f.event], ["Date(s) & location", f.dateLocation], ["Budget", f.budget], ["Details", f.details]]
    : [["Name", f.name], ["Email", f.email], ["Message", f.message]];
  const subject = booking ? `Booking inquiry: ${f.event}` : `New message from ${f.name}`;
  try {
    await sendEmail(env, {
      to: booking ? env.BOOKING_TO || env.CONTACT_TO : env.CONTACT_TO,
      replyTo: f.email,
      subject,
      html: `<p style="font:14px -apple-system,Segoe UI,sans-serif;color:#555">${booking ? "A booking inquiry" : "A message"} from your website. Reply to this email to answer ${esc(f.name)} directly.</p>${table(rows)}`,
      text: `${booking ? "A booking inquiry" : "A message"} from your website. Reply to this email to answer ${f.name} directly.\n\n${plain(rows)}`,
    });
  } catch (e) {
    return json({ error: "couldn't send" }, 502);
  }
  // a short "got it" to the visitor (if it fails, the message still went through)
  const first = f.name.split(/\s+/)[0];
  ctx.waitUntil(
    sendEmail(env, {
      to: f.email,
      replyTo: env.CONTACT_TO,
      subject: booking ? "Your booking inquiry for Diego Yirath" : "Diego Yirath got your message",
      html: `<p style="font:15px/1.6 -apple-system,Segoe UI,sans-serif;color:#222">Hi ${esc(first)},<br><br>Thank you for reaching out! Your ${booking ? "booking inquiry" : "message"} came through, and Diego will be in touch soon.<br><br>With love,<br>Diego Yirath</p>`,
      text: `Hi ${first},\n\nThank you for reaching out! Your ${booking ? "booking inquiry" : "message"} came through, and Diego will be in touch soon.\n\nWith love,\nDiego Yirath`,
    }).catch(() => {})
  );
  return json({ ok: true });
}

// ---- /api/signup ----

// One row per person, found again by their email or their phone, so joining
// again (from another page, or adding a phone later) updates the same row.
const SCHEMA = `CREATE TABLE IF NOT EXISTS signups (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT UNIQUE,
  name TEXT,
  phone TEXT UNIQUE,
  city TEXT,
  sms_consent INTEGER NOT NULL DEFAULT 0,
  sms_consent_text TEXT,
  source TEXT,
  country TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
)`;
// The exact words a fan agrees to (shown next to the box; the site's copy is
// in frontend/src/components/site/Forms.jsx and must match). Kept with each
// sign-up as their consent record.
export const SMS_CONSENT_TEXT =
  "Yes, text me about Diego Yirath's new music, shows and gatherings at the number above. Up to 4 msgs/month. Msg & data rates may apply. Reply STOP to opt out, HELP for help. Consent is not a condition of any purchase.";

const digits = (p) => p.replace(/\D/g, "");

export async function signup(request, env, ctx) {
  const body = await readBody(request);
  if (!body) return json({ error: "bad request" }, 400);
  const canEmail = env.RESEND_API_KEY && env.FORM_FROM && env.CONTACT_TO;
  if (!env.DB && !canEmail) return json({ error: "list not set up" }, 503);
  if (!(await human(body, request, env))) return json({ error: "spam check failed" }, 400);
  const name = clean(body.name, LIMITS.name);
  const email = clean(body.email, LIMITS.email).toLowerCase();
  const city = clean(body.city, LIMITS.name);
  // a phone number is only kept with consent to be texted
  const consent = body.smsConsent === true;
  const rawPhone = clean(body.phone, LIMITS.phone).replace(/[^\d+()\-.\s]/g, "");
  const phone = consent && digits(rawPhone).length >= 10 ? rawPhone : "";
  if (email && !isEmail(email)) return json({ error: "Check your email address." }, 400);
  if (!email && !phone) {
    return json({ error: rawPhone && !consent ? "Tick the box to get texts, or add your email." : "Add your email or your phone number." }, 400);
  }
  const source = clean(body.source, LIMITS.source);
  const now = new Date().toISOString();
  const country = (request.cf && request.cf.country) || "";

  let isNew = true;
  if (env.DB) {
    try {
      await env.DB.prepare(SCHEMA).run();
      const existing = await env.DB.prepare("SELECT id FROM signups WHERE (?1 <> '' AND email = ?1) OR (?2 <> '' AND phone = ?2) LIMIT 1")
        .bind(email, phone)
        .first();
      if (existing) {
        isNew = false;
        await env.DB.prepare(
          `UPDATE signups SET
             email = COALESCE(NULLIF(?2, ''), email),
             name = COALESCE(NULLIF(?3, ''), name),
             phone = COALESCE(NULLIF(?4, ''), phone),
             city = COALESCE(NULLIF(?5, ''), city),
             sms_consent = MAX(sms_consent, ?6),
             sms_consent_text = CASE WHEN ?6 = 1 THEN ?7 ELSE sms_consent_text END,
             updated_at = ?8
           WHERE id = ?1`
        )
          .bind(existing.id, email, name, phone, city, consent && phone ? 1 : 0, SMS_CONSENT_TEXT, now)
          .run();
      } else {
        await env.DB.prepare(
          `INSERT INTO signups (email, name, phone, city, sms_consent, sms_consent_text, source, country, created_at, updated_at)
           VALUES (NULLIF(?1, ''), ?2, NULLIF(?3, ''), ?4, ?5, ?6, ?7, ?8, ?9, ?9)`
        )
          .bind(email, name, phone, city, phone ? 1 : 0, phone ? SMS_CONSENT_TEXT : null, source, country, now)
          .run();
      }
    } catch (e) {
      if (!canEmail) return json({ error: "couldn't save" }, 502);
    }
  }
  if (canEmail && isNew) {
    const rows = [["Name", name], ["Email", email], ["Phone (OK to text)", phone], ["City", city], ["Signed up on", source]];
    const send = sendEmail(env, {
      to: env.CONTACT_TO,
      replyTo: email || undefined,
      subject: `New on your list: ${name || email || phone}`,
      html: `<p style="font:14px -apple-system,Segoe UI,sans-serif;color:#555">Someone just joined your list from your website.</p>${table(rows)}`,
      text: `Someone just joined your list from your website.\n\n${plain(rows)}`,
    });
    // without the database, the email is the only record: it has to go through
    if (!env.DB) {
      try {
        await send;
      } catch (e) {
        return json({ error: "couldn't save" }, 502);
      }
    } else ctx.waitUntil(send.catch(() => {}));
  }
  return json({ ok: true });
}

// ---- his list: /api/signups (the admin page) and /api/signups.csv ----

// The password for his admin page (and the spreadsheet link): the ADMIN_KEY
// secret (EXPORT_KEY, its old name, still works).
const adminKey = (env) => env.ADMIN_KEY || env.EXPORT_KEY || "";
const allowed = (request, env) => {
  const key = adminKey(env);
  if (!key) return false;
  const url = new URL(request.url);
  const given = request.headers.get("x-admin-key") || url.searchParams.get("key") || "";
  return given.length === key.length && given === key;
};
const COLS = ["name", "email", "phone", "city", "sms_consent", "source", "country", "created_at", "updated_at"];

async function listRows(env) {
  await env.DB.prepare(SCHEMA).run();
  const { results } = await env.DB.prepare(`SELECT ${COLS.join(", ")} FROM signups ORDER BY created_at DESC`).all();
  return results;
}

export async function signupsJson(request, env) {
  if (!allowed(request, env)) return json({ error: "wrong password" }, 401);
  if (!env.DB) return json({ error: "The list isn't switched on yet." }, 503);
  return json({ signups: await listRows(env) });
}

export async function signupsCsv(request, env) {
  if (!allowed(request, env)) return new Response("Not found", { status: 404 });
  if (!env.DB) return new Response("The list isn't set up yet.", { status: 503 });
  const results = (await listRows(env)).reverse();
  const head = ["Name", "Email", "Phone", "City", "OK to text", "Signed up on", "Country", "Joined", "Last updated"];
  // quoted, with formula-looking cells defused for spreadsheet apps
  const cell = (v) => {
    let s = v == null ? "" : String(v);
    if (/^[=+\-@]/.test(s)) s = `'${s}`;
    return `"${s.replace(/"/g, '""')}"`;
  };
  const rows = results.map((r) => COLS.map((c) => cell(c === "sms_consent" ? (r[c] ? "yes" : "no") : r[c])).join(","));
  const csv = [head.map(cell).join(","), ...rows].join("\r\n");
  return new Response(`\ufeff${csv}`, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="diego-fams-${new Date().toISOString().slice(0, 10)}.csv"`,
      "cache-control": "no-store",
    },
  });
}
