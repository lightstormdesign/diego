import { Link } from "react-router-dom";
import { Youtube } from "lucide-react";
import { Reveal } from "@/components/site/Reveal";
import { WaterfallWorld } from "@/components/site/WaterfallWorld";
import { ListSignupForm } from "@/components/site/Forms";
import { NorthStarMarkImage } from "@/components/site/NorthStarMark";
import { PageFrame, PageOpening, SectionTitle } from "@/components/site/page/PageParts";
import { FOCUS_SONG, LIST_INCENTIVE, MUSIC_PLATFORM_LINKS, MUSIC_VIDEOS, ONE_SONG, YOUTUBE_URL } from "@/data/site";

// Music: his first release (Follow the North Star, coming soon), the FAMS
// sign-up to hear it first, the one song he'd play someone to understand
// who he is (Musiquita), and his YouTube. Over WaterfallWorld: dawn comes
// up as you scroll. Music videos and platform links fill in as they arrive
// (content/music.json).
const ytId = (url) => url?.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/)?.[1];

const Panel = ({ children, className = "" }) => (
  <div className={`rounded-[1.75rem] border border-white/10 bg-[rgba(8,11,28,0.62)] px-6 py-10 sm:px-10 ${className}`}>{children}</div>
);

export default function Music() {
  const oneSongId = ytId(ONE_SONG.url);
  return (
    <PageFrame testId="music-page" backdrop={<WaterfallWorld />}>
      <PageOpening icon="dragonfly" label="Music" title="Music" script="songs for the inner compass" pool>
        Peaceful, fiery, introspective, healing, expansive: honest songs from guitar, voice and a long road home to himself.
      </PageOpening>

      <div className="mx-auto max-w-3xl space-y-14 px-5 pb-32 pt-16">
        {/* the first release */}
        <Reveal>
          <Panel className="text-center">
            <NorthStarMarkImage className="mx-auto w-20" />
            <span className="overline mt-7 block">{FOCUS_SONG.status}</span>
            <h2 className="font-display mt-3 text-[clamp(2.2rem,5vw,3.4rem)] leading-tight text-[var(--sm-white)]">{FOCUS_SONG.title}</h2>
            <p className="font-body mx-auto mt-5 max-w-xl text-[1.18rem] leading-relaxed text-white/80">{FOCUS_SONG.about}</p>
            <div className="mx-auto mt-9 max-w-md text-left">
              <p className="font-script mb-4 text-center text-[1.8rem] leading-none text-[var(--sm-gold-light)]">hear it first with the FAMS</p>
              <ListSignupForm source="Music" button="Join the FAMS" />
              <p className="font-body mt-3 text-center text-sm text-white/55">{LIST_INCENTIVE}</p>
            </div>
          </Panel>
        </Reveal>

        {/* the one song */}
        <Reveal>
          <Panel>
            <SectionTitle kicker="the one song">{ONE_SONG.title}</SectionTitle>
            <p className="font-label mt-2 text-center text-xs uppercase tracking-[0.22em] text-white/55">{ONE_SONG.artists}</p>
            {oneSongId && (
              <div className="mx-auto mt-7 aspect-video w-full overflow-hidden rounded-xl border border-white/10">
                <iframe
                  className="h-full w-full"
                  src={`https://www.youtube-nocookie.com/embed/${oneSongId}`}
                  title={ONE_SONG.title}
                  loading="lazy"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            )}
            <blockquote className="font-accent mx-auto mt-7 max-w-xl text-center text-[1.35rem] leading-relaxed text-white/85">“{ONE_SONG.reason}”</blockquote>
            <p className="font-script mt-3 text-center text-[1.7rem] text-[var(--sm-gold-light)]">— Diego</p>
            {!oneSongId && ONE_SONG.url && (
              <div className="mt-7 text-center">
                <a href={ONE_SONG.url} target="_blank" rel="noopener noreferrer" className="btn-star rounded-full px-7 py-3 font-label text-sm tracking-[0.1em]">
                  Listen to {ONE_SONG.title}
                </a>
              </div>
            )}
          </Panel>
        </Reveal>

        {/* videos, as they arrive */}
        {MUSIC_VIDEOS.length > 0 && (
          <Reveal>
            <Panel>
              <SectionTitle kicker="watch">Videos</SectionTitle>
              <div className="mt-8 grid gap-6 sm:grid-cols-2">
                {MUSIC_VIDEOS.map((v) => {
                  const id = ytId(v.url);
                  return (
                    <div key={v.url}>
                      {id && (
                        <div className="aspect-video overflow-hidden rounded-xl border border-white/10">
                          <iframe className="h-full w-full" src={`https://www.youtube-nocookie.com/embed/${id}`} title={v.title} loading="lazy" allowFullScreen />
                        </div>
                      )}
                      <p className="font-body mt-3 text-center text-white/80">{v.title}</p>
                    </div>
                  );
                })}
              </div>
            </Panel>
          </Reveal>
        )}

        {/* where to listen */}
        <Reveal>
          <div className="flex flex-col items-center text-center">
            <a href={YOUTUBE_URL} target="_blank" rel="noopener noreferrer" className="btn-star gap-3 rounded-full px-8 py-3.5 font-label text-sm tracking-[0.12em]">
              <Youtube size={18} strokeWidth={1.5} /> Diego on YouTube
            </a>
            {MUSIC_PLATFORM_LINKS.filter((l) => l.label !== "YouTube").length > 0 && (
              <div className="mt-6 flex flex-wrap justify-center gap-6">
                {MUSIC_PLATFORM_LINKS.filter((l) => l.label !== "YouTube").map((l) => (
                  <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer" className="font-label text-xs uppercase tracking-[0.22em] text-white/70 hover:text-[var(--sm-gold-light)]">
                    {l.label}
                  </a>
                ))}
              </div>
            )}
            <Link to="/tour" className="font-body mt-8 text-[1.1rem] text-white/70 underline decoration-white/20 underline-offset-4 hover:text-white">
              Hear it live: upcoming shows →
            </Link>
          </div>
        </Reveal>
      </div>
    </PageFrame>
  );
}
