import { Navbar } from "@/components/site/Navbar";
import { Footer } from "@/components/site/Footer";
import { ARTIST_NAME, SITE_CONTACT } from "@/data/site";
import { SMS_CONSENT_TEXT } from "@/components/site/Forms";

// The privacy policy: what the site's forms and list collect and what's done
// with it. Plain language; update EFFECTIVE when anything here changes.
const EFFECTIVE = "October 26, 2026";

const Section = ({ title, children }) => (
  <section className="mt-10">
    <h2 className="font-display text-2xl font-normal text-[var(--sm-text)]">{title}</h2>
    <div className="font-body mt-3 space-y-3 text-sm font-light leading-relaxed text-white/70">{children}</div>
  </section>
);

export default function Privacy() {
  const email = SITE_CONTACT.email;
  const mail = (
    <a href={`mailto:${email}`} className="text-[var(--sm-gold-light)] underline decoration-white/20 underline-offset-4">
      {email}
    </a>
  );
  return (
    <div className="relative min-h-screen bg-[var(--sm-black)]">
      <Navbar />
      <main className="relative z-10 mx-auto max-w-2xl px-6 pb-20 pt-36" data-testid="privacy-page">
        <span className="overline">Privacy</span>
        <h1 className="font-display mt-4 text-4xl font-normal text-[var(--sm-text)] sm:text-5xl">Privacy Policy</h1>
        <p className="font-body mt-3 text-xs text-white/45">Effective {EFFECTIVE}</p>
        <p className="font-body mt-6 text-sm font-light leading-relaxed text-white/70">
          This policy explains what information {ARTIST_NAME} ("I", "me") collects through this website, how it's used, and the choices you have.
          The short version: I only collect what you choose to send me, I use it to stay in touch with you, and I never sell it.
        </p>

        <Section title="What I collect">
          <p>
            <strong className="font-normal text-white/85">When you join my list:</strong> your email address or phone number (or both), and, if you
            choose to give them, your first name and your city (so I can let you know about shows near you). Along with these, the site records which page you signed up on, the country you signed up from (worked out
            from your connection, not your exact location), and the date.
          </p>
          <p>
            <strong className="font-normal text-white/85">When you send a message or a booking inquiry:</strong> your name, email address, and whatever
            you write in the form (for bookings, details like the event, dates, location and budget).
          </p>
          <p>
            I don't ask for payment information. Purchases from my shop happen on Etsy, under{" "}
            <a href="https://www.etsy.com/legal/privacy" target="_blank" rel="noopener noreferrer" className="text-[var(--sm-gold-light)] underline decoration-white/20 underline-offset-4">
              Etsy's privacy policy
            </a>
            .
          </p>
        </Section>

        <Section title="How I use it">
          <p>To send you new music, releases, shows and gatherings if you joined the FAMS, and to reply to your messages and booking inquiries.</p>
          <p>
            I don't sell, rent or trade your information, and I don't share it with anyone for their own marketing. Your phone number and your consent to
            receive texts are never shared with third parties or affiliates for marketing purposes.
          </p>
        </Section>

        <Section title="Text messages">
          <p>
            I only text you if you add your phone number and check the box that says: <em>"{SMS_CONSENT_TEXT}"</em> Agreeing to texts is never a
            condition of buying anything.
          </p>
          <p>
            Texts are about new music, releases and shows, up to 4 a month. Message and data rates may apply. Reply <strong className="font-normal text-white/85">STOP</strong> to
            any text to stop receiving them, or <strong className="font-normal text-white/85">HELP</strong> for help, or email me at {mail}. Carriers are not liable
            for delayed or undelivered messages.
          </p>
        </Section>

        <Section title="Services that help run this site">
          <p>A few trusted services handle information on my behalf, only to run the site:</p>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>Cloudflare hosts the site, stores the list, and protects the forms from spam.</li>
            <li>Formspree receives the messages and booking inquiries sent through the site's forms and delivers them to me by email.</li>
            <li>Etsy provides the product listings shown in the shop.</li>
            <li>Spotify and YouTube power the music players and videos, and may set their own cookies when you play something.</li>
          </ul>
          <p>If I later move my list to a mailing or texting service, your information moves with it, under the same promises in this policy.</p>
        </Section>

        <Section title="Cookies">
          <p>
            This site doesn't use advertising or tracking cookies. The spam protection on the forms, and the embedded Spotify and YouTube players, may
            use cookies of their own.
          </p>
        </Section>

        <Section title="Your choices">
          <p>
            You can unsubscribe from emails at any time, stop texts by replying STOP, or ask me to see, correct or delete the information I have about
            you by emailing {mail}. I'll take care of it promptly.
          </p>
          <p>I keep list information until you unsubscribe or ask me to delete it, and messages for as long as they're useful for replying to you.</p>
        </Section>

        <Section title="Children">
          <p>This site isn't directed to children under 13, and I don't knowingly collect information from them.</p>
        </Section>

        <Section title="Changes and contact">
          <p>
            If this policy changes, the new version will be posted here with a new effective date. Questions? Email me at {mail}.
          </p>
        </Section>
      </main>
      <Footer />
    </div>
  );
}
