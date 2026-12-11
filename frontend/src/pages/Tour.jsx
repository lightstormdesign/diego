import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { Reveal } from "@/components/site/Reveal";
import { TourFlyer } from "@/components/site/TourFlyer";
import { JoinListButton } from "@/components/site/Forms";
import { NightBackdrop, PageFrame, PageOpening, SectionTitle } from "@/components/site/page/PageParts";
import { BANDSINTOWN_ARTIST, BANDSINTOWN_URL, BOOKING_EMAIL, LIVE_HISTORY, TOUR_DATES, TOUR_INTRO_LINE_1, TOUR_INTRO_LINE_2 } from "@/data/site";

// Tour: his Bandsintown dates (the official widget, loaded on this page
// only, themed to the site), or the dates in content/tour.json if Trevor
// lists them by hand. Then his live history so far and how to book him.
const BIT_SCRIPT = "https://widgetv3.bandsintown.com/main.min.js";

const BandsintownWidget = ({ artist }) => {
  const ref = useRef(null);
  useEffect(() => {
    if (!artist) return undefined;
    const el = ref.current;
    const s = document.createElement("script");
    s.src = BIT_SCRIPT;
    s.async = true;
    s.charset = "utf-8";
    el.appendChild(s);
    return () => {
      if (s.parentNode) s.parentNode.removeChild(s);
    };
  }, [artist]);
  return (
    <div ref={ref} className="bit-wrap text-left" data-testid="bandsintown">
      <a
        className="bit-widget-initializer"
        data-artist-name={artist}
        data-display-local-dates="false"
        data-display-past-dates="false"
        data-auto-style="false"
        data-text-color="#f6efe3"
        data-link-color="#f3d28b"
        data-background-color="rgba(0,0,0,0)"
        data-display-limit="15"
        data-display-start-time="true"
        data-link-text-color="#0b1026"
        data-display-lineup="false"
        data-display-play-my-city="true"
        data-separator-color="rgba(246,239,227,0.14)"
        data-font="Jost"
        data-popup-background-color="#0b1026"
        data-play-my-city-text="Request a show near you"
        data-display-track-button="true"
        data-follow-section-position="top"
        href={`https://www.bandsintown.com/a/${artist}`}
      >
        {/* without the widget (blocked, offline), a plain link */}
        <span className="font-label text-sm tracking-[0.12em] text-[var(--sm-gold-light)]">See Diego's dates on Bandsintown</span>
      </a>
    </div>
  );
};

export default function Tour() {
  return (
    <PageFrame testId="tour-page" backdrop={<NightBackdrop photo="/diego-about-04-live-stage.webp" position="50% 40%" opacity={0.22} />}>
      <PageOpening icon="hawk" label="Tour" title="Live" script="where I'll be next">
        {TOUR_INTRO_LINE_1}
        <br />
        {TOUR_INTRO_LINE_2}
      </PageOpening>

      <div className="mx-auto max-w-3xl space-y-14 px-5 pb-32 pt-14">
        <Reveal>
          <div className="rounded-[1.75rem] border border-white/10 bg-[rgba(8,11,28,0.62)] px-5 py-10 sm:px-10">
            {TOUR_DATES.length > 0 ? <TourFlyer title="Upcoming Shows" dates={TOUR_DATES} /> : <BandsintownWidget artist={BANDSINTOWN_ARTIST} />}
            <div className="mt-8 flex flex-col items-center gap-4 text-center">
              <JoinListButton source="Tour" className="btn-star rounded-full px-7 py-3 font-label text-sm tracking-[0.12em]">
                Hear about new dates first
              </JoinListButton>
              {BANDSINTOWN_URL && (
                <a href={BANDSINTOWN_URL} target="_blank" rel="noopener noreferrer" className="font-label text-xs uppercase tracking-[0.22em] text-white/60 hover:text-[var(--sm-gold-light)]">
                  Follow on Bandsintown
                </a>
              )}
            </div>
          </div>
        </Reveal>

        <Reveal>
          <div className="text-center">
            <SectionTitle kicker="so far">Live</SectionTitle>
            <p className="font-body mx-auto mt-5 max-w-xl text-[1.18rem] leading-relaxed text-white/80">{LIVE_HISTORY}</p>
          </div>
        </Reveal>

        <Reveal>
          <div className="flex flex-col items-center gap-3 text-center">
            <p className="font-script text-[1.9rem] leading-none text-[var(--sm-gold-light)]">bring the music to your space</p>
            <p className="font-body max-w-md text-[1.1rem] text-white/75">Intimate shows, open mics, ceremonies, creative gatherings and community events.</p>
            <div className="mt-4 flex flex-wrap justify-center gap-4">
              <Link to="/epk" className="btn-star rounded-full px-7 py-3 font-label text-sm tracking-[0.12em]">
                Booking & EPK
              </Link>
              <a href={`mailto:${BOOKING_EMAIL}?subject=${encodeURIComponent("Booking inquiry")}`} className="btn-star rounded-full px-7 py-3 font-label text-sm tracking-[0.12em]">
                Email Diego
              </a>
            </div>
          </div>
        </Reveal>
      </div>
    </PageFrame>
  );
}
