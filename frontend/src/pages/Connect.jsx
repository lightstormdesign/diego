import { Navbar } from "@/components/site/Navbar";
import { Footer } from "@/components/site/Footer";
import { Reveal } from "@/components/site/Reveal";
import { useIsMobile } from "@/hooks/useIsMobile";
import { ListSignupForm } from "@/components/site/Forms";
import { ARTIST_NAME, LIST_INCENTIVE } from "@/data/site";

// /connect: the FAMS' own page (Burnell's /connect), a link Diego can put
// anywhere (his Instagram bio, a show flyer, a QR code): his community
// behind it, the sign-up right on the page, and the text message terms,
// saved to his own list (his admin page, /admin).
export default function Connect() {
  const isMobile = useIsMobile();
  return (
    <div className={`relative flex min-h-screen flex-col ${isMobile ? "bg-[var(--sm-black)]" : ""}`}>
      <div
        className={isMobile ? "fixed inset-x-0 top-0 z-0 overflow-hidden" : "fixed inset-0 z-0 overflow-hidden"}
        style={isMobile ? { height: "58vh" } : undefined}
      >
        <img src="/diego-about-05-community-forest.webp" alt="" aria-hidden className="animate-kenburns h-full w-full object-cover" style={{ objectPosition: "50% 45%" }} />
        <div className="absolute inset-0 bg-black/70" />
        {isMobile && <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-b from-transparent to-[var(--sm-black)]" />}
      </div>
      <Navbar />
      <main
        className={`relative z-10 mx-auto w-full max-w-md flex-1 px-6 text-center ${isMobile ? "pb-16" : "pb-28"}`}
        style={{ paddingTop: isMobile ? "calc(4rem + 6vh)" : "calc(8rem + 5vh)" }}
      >
        <span className="font-script block text-[1.6rem] leading-none text-[var(--sm-gold)]">walk with me</span>
        <h1 className={`font-display mt-3 font-normal leading-tight text-legible ${isMobile ? "text-4xl" : "text-5xl"}`}>Join the FAMS</h1>
        <p className="font-body mx-auto mt-4 max-w-sm text-base text-white/80 text-legible">{LIST_INCENTIVE}</p>

        <Reveal delay={0.15}>
          <div className="mt-10">
            <ListSignupForm source="Connect" />
          </div>
        </Reveal>

        <details id="sms-terms" className="mx-auto mt-10 max-w-sm text-left">
          <summary className="cursor-pointer text-center font-label text-[0.62rem] uppercase tracking-[0.2em] text-white/45 hover:text-white/70">
            SMS privacy &amp; terms
          </summary>
          <div className="font-body mt-4 space-y-3 text-sm leading-relaxed text-white/55">
            <p>
              {ARTIST_NAME}'s text list sends updates about new music, shows and gatherings, up to 4 messages a month. Message and data rates may apply.
              Reply STOP at any time to stop all messages, or HELP for help. Carriers are not liable for delayed or undelivered messages.
            </p>
            <p>
              Your number and details are used only to send you these messages. They are never sold, rented or shared with anyone for their
              own marketing. Mobile opt-in information is never shared with third parties.
            </p>
            <p>
              To stop messages, reply STOP. For help or to remove your details, reply HELP or use the{" "}
              <a href="/contact" className="underline decoration-white/25 underline-offset-2">
                contact page
              </a>
              . Full details in the{" "}
              <a href="/privacy" className="underline decoration-white/25 underline-offset-2">
                privacy policy
              </a>
              .
            </p>
          </div>
        </details>
      </main>
      <Footer />
    </div>
  );
}
