import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Volume2, VolumeOff } from "lucide-react";
import { WorldProgress } from "@/components/site/WorldProgress";
import { NorthStarMarkImage } from "@/components/site/NorthStarMark";
import { JoinListButton } from "@/components/site/Forms";
import { useTilt } from "@/hooks/useTilt";
import { ABOUT_STAGES, ARTIST_NAME, HERO_INTRO, HERO_QUOTE, HERO_SUMMARY, HERO_TITLE, INTRO_MEDIA as MEDIA, PORTAL_PROMPT_DESKTOP, PORTAL_PROMPT_PHONE, WORLD } from "@/data/site";
import { computeLayout, layerOffset } from "@/components/site/home/layout";
import { createIntroGL, revealEnd, timeline, TIMING } from "@/components/site/home/introGL";
import PhoneDust from "@/components/site/home/PhoneDust";
import { LIVING_BAND, LivingFor, WaterFX } from "@/components/site/home/LivingWorld";
import { M2, PhoneWorldV2, phoneLayerUrls } from "@/components/site/home/PhoneWorldV2";

// Diego's Home: the portal, the flight into his world, the landing at the
// North Star, and the descent into his story (down only, never up first). One timeline, a pure function
// of a virtual time t (seconds), drives the whole intro, as in Trevor's
// approved prototype (prototype/index.html):
//
//   t = 0       the flight starts (the portal loop crossfades to it over
//               0.25s, then pauses); Diego dissolves into 109 specks of
//               stardust (0.8s) that drift into the North Star (1.5s); the
//               star flares (peak 2.22s, gone by 2.62s)
//   t = 5.4     the rest: the forest darkens (to 40% by 7.4s) and softens
//               (a blurred copy of the last frame, 6.7 -> 7.5s); the hero
//               (mark, summary, quote, intro) fades in from 5.6s
//   t = 8.8     once it's read, the painting grows in from the star behind
//               it, still dark and soft (3.4s)
//   t = 12.4    the layered world is ready under the soft painting; Scroll
//               to explore. The first scroll wakes it: the veil lifts and
//               the soft painting fades off the sharp world (1.4s) as the
//               hero leaves and the descent begins (down only)
//
// Those are the 16:9 times. Phones (touch screens in portrait) have their own
// 9:16 stage and a 5.04s clip: the flare peaks at 1.39s, the rest starts at
// 3.6s, the painting at 7.0s, ready at 10.2s (TIMING in introGL.js).
//
// One driver everywhere: a click or tap starts it (computers click anywhere
// on the portal: a click is what lets a song play), t is the time since, and
// the flight video plays by itself. Nothing is scrubbed.
//
// After the swap it's Burnell's scroll world: a fixed scroller over a fixed
// stack of painted layers, one rAF loop, direct style writes (transform and
// opacity only), the world easing after the finger. The descent ends over the
// dark forest floor, where Diego's story chapters scroll in (snap only there).
//
// Loading order (Burnell's, because getting it wrong froze transitions on
// iPhone): the portal first; the flight video fetched whole into memory a
// moment after the portal is on screen; phones fetch the world's layers once
// the flight has ended, computers from the portal on. They load during the
// rest, under the soft painting; at most 6s more is waited for them.

const DESKTOP = typeof window !== "undefined" && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
const REDUCE = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const dbgOn = typeof window !== "undefined" && new URLSearchParams(window.location.search).has("dbg");
const PHONE_ASSETS = typeof window !== "undefined" && Math.min(window.screen.width, window.screen.height) < 700;
const NO_H264 = typeof document !== "undefined" && !document.createElement("video").canPlayType('video/mp4; codecs="avc1.640028"');

const DESCENT_SVH = 300; // scroll distance of the descent
// phones (world v2, docs/MOBILE_WORLD_V2.md): the world opens on the hero
// camera, high in the night sky with the clouds over the North Star (the
// transition video's last frame, docs/transition/); the descent runs from
// there down past the star, the mountain and the lake to the plants
const DESCENT_SVH_PHONE = 460;
const CHAPTER_LEAD_PHONE = 0.5; // phones: the first chapter this many screens after the descent (computers: one)
// ...then Burnell's landing: the world blurred and dimmed (a pre-blurred still
// at the hero camera, world-m2/hero-soft.jpg, and the veil) under the mark,
// the title, his five words and the short intro; the first scroll lifts it
const HERO_AT_PHONE = 0.5;
const HERO_DIM = 0.42;
const SCROLL_EASE = 5; // per second: ys += (target - ys)(1 - e^(-dt*5))
const DIM = 0.6; // the rest's veil: the forest and the painting at 40%
const WAKE_S = 1.4; // the first scroll: veil off, soft painting off the sharp world
const ENTER_LOCK_MS = 900;
const LAYERS_WAIT_MS = 6000;
const WARM_DELAY_MS = 800;
const WARM_FALLBACK_MS = 3500;
const STALL_MS = 1200; // the flight's clock stuck this long: kick it once, then go on without it
const START_WAIT_MS = 2500; // ...but before its first frame (still downloading on a slow phone) wait longer: twice this
const CROSSFADE = 0.25; // loop -> flight
const CUT_FADE_S = 0.6; // phones: the clip's last frame -> the world
const FACE_HOLD_MS = 3000; // phones: his face, from the portal coming in, before...
const FACE_FADE_S = 1.2; // ...it crossfades to the guitar-up photo
const PULL_S = 1.6; // a portrait computer window: the pull-back from the stage to the whole world (on waking)
const OVERSCAN = 0.016; // just enough margin that the tilt never shows an edge (no push-in)
const TILT_X = 0.008; // of the screen's width, nearest layer, full tilt
const TILT_Y = 0.006; // of its height
const TILT_EASE = 0.06;

// Phones (touch screens in portrait) get their own 9:16 stage, portal, clip,
// landing frame, camera and timings (MOBILE_ADDENDUM.md, MOBILE_TRANSITION.md).
// Computers and landscape tablets keep the 16:9 set.
const isPhone = (W, H) => !DESKTOP && W < H;
// everything that differs between the two, from a layout
const kit = (L) => {
  const M = L.phone ? MEDIA.phone : MEDIA;
  const P = L.phone ? TIMING.phone : TIMING.desktop;
  return { M, P, FLIGHT_END: M.transitionDuration, REVEAL_END: P.cut ? M.transitionDuration - 0.05 : revealEnd(P) };
};

// Fireflies over the flight (MOBILE_ADDENDUM.md §6): a few, slow, low in the
// jungle, never near the star (x, y in % of the stage; drift in world em).
// The clip has none on purpose. They come in once the push is underway and,
// after the swap, ride with the world while its own fireflies take over.
const INTRO_FIREFLIES = {
  desktop: [
    [12, 78, 14, -8, 0, 17], [27, 88, -10, -9, -6, 21], [38, 70, 12, -10, -11, 19], [61, 84, -12, -7, -3, 23],
    [74, 72, 10, -11, -9, 18], [86, 86, -14, -8, -14, 22], [50, 93, 9, -12, -16, 20],
  ],
  phone: [
    [16, 74, 12, -9, 0, 16], [34, 86, -10, -10, -7, 20], [70, 70, -12, -8, -4, 18], [84, 82, -9, -11, -11, 21],
    [52, 92, 10, -12, -14, 19], [24, 62, 11, -8, -9, 22],
  ],
};
const IntroFireflies = ({ phone }) =>
  INTRO_FIREFLIES[phone ? "phone" : "desktop"].map(([x, y, fx, fy, delay, dur], i) => (
    <span
      key={i}
      className="lw-firefly absolute"
      style={{ left: `${x}%`, top: `${y}%`, marginLeft: "-0.275em", marginTop: "-0.275em", "--fx": `${fx}em`, "--fy": `${fy}em`, animationDelay: `${delay}s`, animationDuration: `${dur}s` }}
    />
  ));

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const seg = (p, a, b) => clamp01((p - a) / (b - a));
const ease = (x) => 0.5 - 0.5 * Math.cos(Math.PI * clamp01(x));
const RAMP = 0.2;
const ramp = (t) => {
  const v = 1 / (1 - RAMP);
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  if (t < RAMP) return (v * t * t) / (2 * RAMP);
  if (t > 1 - RAMP) return 1 - (v * (1 - t) * (1 - t)) / (2 * RAMP);
  return v * (t - RAMP / 2);
};

// The flight video: phones play their 9:16 clip; everything else the 16:9 one.
const pickTransition = (phone) => {
  const M = phone ? MEDIA.phone : MEDIA;
  return NO_H264 ? M.transitionWebm : M.transition;
};

// Run cb once the video has actually put a frame on screen (a presented
// frame, its clock moving, or 150ms: iOS doesn't always report frames).
const afterFirstFrame = (v, cb) => {
  let done = false;
  const go = () => {
    if (done) return;
    done = true;
    v.removeEventListener("timeupdate", onTime);
    clearTimeout(t);
    cb();
  };
  const onTime = () => v.currentTime > 0 && go();
  v.addEventListener("timeupdate", onTime);
  const t = setTimeout(go, 150);
  if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(go);
};

const loadImage = (src) =>
  new Promise((res) => {
    const i = new Image();
    i.decoding = "async";
    i.onload = () => (i.decode ? i.decode().catch(() => {}).then(() => res(i)) : res(i));
    i.onerror = () => res(null);
    i.src = src;
  });

// ---------------------------------------------------------------- story
const TEXT_POOL = "radial-gradient(ellipse at center, rgba(3,4,10,0.66) 0%, rgba(3,4,10,0.4) 48%, transparent 75%)";
const FEATHER = "radial-gradient(ellipse 72% 76% at 50% 50%, #000 40%, rgba(0,0,0,0.35) 72%, transparent 100%)";
const CHAPTERS = [...ABOUT_STAGES.filter((s) => s.media || s.bridge), { id: "home-invitation", invitation: true }];

const Chapter = ({ s, load }) => {
  if (s.invitation) {
    return (
      <div className="relative flex flex-col items-center px-8 text-center">
        <div aria-hidden className="absolute left-1/2 top-1/2 -z-10 h-[150%] w-[140%] -translate-x-1/2 -translate-y-1/2" style={{ background: TEXT_POOL }} />
        <NorthStarMarkImage className="w-[clamp(4.5rem,18vw,6rem)]" />
        <h2 className="font-display mt-8 max-w-md text-3xl leading-tight text-[var(--sm-white)] text-legible sm:text-4xl">
          If this resonates, <span className="text-gold-grad">walk with me.</span>
        </h2>
        <p className="font-body mt-4 max-w-sm text-lg italic text-white/80 text-legible">Join the FAMS for new songs, shows and gatherings, first.</p>
        <div className="mt-9 flex flex-col items-center gap-4">
          <JoinListButton source="Home" className="btn-star rounded-full px-8 py-3.5 font-label text-sm tracking-[0.12em]">
            Join the FAMS
          </JoinListButton>
          <Link to="/artful-mastermind" className="font-label text-xs uppercase tracking-[0.28em] text-[var(--sm-gold-light)] underline-offset-4 hover:underline">
            The Artful Mastermind
          </Link>
          <Link to="/music" className="font-label text-xs uppercase tracking-[0.28em] text-[var(--sm-gold-light)] underline-offset-4 hover:underline">
            Hear the music
          </Link>
        </div>
        <p className="font-script mt-9 text-[2.3rem] leading-none text-[var(--sm-gold-light)] text-legible">— {ARTIST_NAME.split(" ")[0]}</p>
      </div>
    );
  }
  if (s.bridge) {
    return (
      <p style={{ background: TEXT_POOL }} className="font-body max-w-sm px-8 py-16 text-center text-2xl italic leading-snug text-white/90 text-legible">
        {s.body}
      </p>
    );
  }
  const words = s.body.join(" ").split(/\s+/).length;
  const fit = words > 70 ? "ch-long" : words > 48 ? "ch-mid" : "";
  return (
    <div className={`chapter-spread ${fit} flex h-full w-full flex-col items-center justify-center px-6 pb-20 pt-16 text-center`}>
      <img
        src={load ? s.media : undefined}
        alt=""
        className="chapter-fig max-h-[min(42svh,calc(100svh-29rem))] w-auto max-w-[88%] select-none object-contain"
        style={{ WebkitMaskImage: FEATHER, maskImage: FEATHER }}
      />
      <div className="chapter-text flex flex-col items-center">
        {s.kicker && <span className="chapter-kicker font-script mt-4 text-[1.6rem] leading-none text-[var(--sm-gold-light)] text-legible">{s.kicker}</span>}
        {s.title && <h2 className="chapter-title font-display mt-2 text-3xl leading-tight text-[var(--sm-white)] text-legible">{s.title}</h2>}
        <div className="chapter-body relative mt-3 max-w-sm space-y-3 sm:max-w-md">
          <div aria-hidden className="absolute -inset-x-10 -inset-y-12 -z-10" style={{ background: TEXT_POOL }} />
          {s.body.map((b, i) => (
            <p key={i} className="font-body text-[1.08rem] leading-relaxed text-white/90 text-legible">
              {b}
            </p>
          ))}
        </div>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------- the world
export const DiegoWorld = () => {
  const [lay, setLay] = useState(() => computeLayout(window.innerWidth, window.innerHeight, isPhone(window.innerWidth, window.innerHeight)));
  const [phase, setPhase] = useState("portal"); // portal | intro | world
  const [free, setFree] = useState(false); // the scroll world is ours
  const [loadLayers, setLoadLayers] = useState(false);
  const [heroOn, setHeroOn] = useState(false);
  const [glFailed, setGlFailed] = useState(false);
  const [songOn, setSongOn] = useState(false);
  const [loopShown, setLoopShown] = useState(false); // the portal loop has put a real frame on screen

  const rootRef = useRef(null);
  const scrollerRef = useRef(null);
  const worldRef = useRef(null);
  const layerRefs = useRef({});
  const layerImgRefs = useRef({});
  const living = useRef({});
  const v2Ref = useRef(null); // phones: the v2 world's frame()
  const loopRef = useRef(null);
  const flightRef = useRef(null);
  const cutoutRef = useRef(null);
  const faceRef = useRef(null); // phones: his face, first
  const stageRef = useRef(null);
  const landingRef = useRef(null); // the no-WebGL reveal
  const flightSoftRef = useRef(null); // the flight's last frame, blurred
  const landSoftRef = useRef(null); // the landing painting, blurred (the reveal's last frame)
  const heroSoftRef = useRef(null); // phones: the world at the hero camera, blurred
  const dimRef = useRef(null); // the rest's veil
  const songRef = useRef(null);
  const canvasRef = useRef(null);
  const dustRef = useRef(null);
  const dbgRef = useRef(null);
  // the portal stays black until its still and Diego's photo are both in,
  // then fades in whole: nothing pops in late (his guitar did)
  const posterRef = useRef(null);
  const [portalIn, setPortalIn] = useState(0);
  const [coverGone, setCoverGone] = useState(false);
  // phones: his face shows first, then the guitar-up photo takes over
  const [faceGone, setFaceGone] = useState(false);
  const faceFirst = lay.phone && !!MEDIA.phone.face;
  const portalNeed = faceFirst ? 3 : 2; // the loop, the guitar-up photo, (his face)
  const piecesIn = useRef(new Set());
  const portalPiece = useCallback((k) => {
    piecesIn.current.add(k);
    setPortalIn(piecesIn.current.size);
  }, []);
  // The two pieces are the loop's first real frame and Diego's photo, not
  // the still: phones draw video darker than images, so a still shown first
  // visibly darkened as the loop took over (Burnell's: no visible still).
  // The still under the loop only shows if the loop can't play (Low Power
  // Mode), after the 3s fallback.
  useEffect(() => {
    // already decoded from the cache before React listened
    if (cutoutRef.current?.complete) portalPiece("cutout");
    if (faceRef.current?.complete) portalPiece("face");
    const t = setTimeout(() => setPortalIn(99), 3000); // never held longer
    return () => clearTimeout(t);
  }, [portalPiece]);
  // his face holds while the portal fades in and a moment more, then
  // crossfades to the guitar-up photo (FACE_FADE_S) as Tap to Enter arrives
  const portalReady = portalIn >= portalNeed;
  useEffect(() => {
    if (!faceFirst || faceGone || !portalReady) return;
    const t = setTimeout(() => setFaceGone(true), FACE_HOLD_MS);
    return () => clearTimeout(t);
  }, [faceFirst, faceGone, portalReady]);
  const portalUiRef = useRef(null);
  const fliesRef = useRef(null); // the fireflies over the flight
  const heroRef = useRef(null);
  const hintRef = useRef(null);
  const titleRef = useRef(null); // computers: Follow the North Star, top right, on the portal only
  const beginRef = useRef(null); // ...and Click to enter under it
  const veilRef = useRef(null);
  const chapterRefs = useRef([]);
  const layRef = useRef(lay);
  layRef.current = lay;
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const { tilt: phoneTilt, enable: enableTilt } = useTilt();

  // everything the frame loop reads and writes, outside React
  const S = useRef({
    t: 0, // the virtual time (computers: eased after the scroll)
    tapAt: 0,
    endedAt: 0,
    broken: false, // the flight video gave up: carry on by the clock
    kicked: false,
    lastVT: -1,
    lastVTAt: 0,
    swapAt: 0,
    layersIn: 0,
    layersAsked: 0,
    ys: 0,
    lockUntil: 0,
    tiltX: 0,
    tiltY: 0,
    mouse: { x: 0, y: 0 },
    gl: null,
    water: null,
    loopPaused: false,
    blob: null,
    blobFor: null, // the transition the blob holds
    heroShown: false,
    heroOff: false,
    freeAt: 0,
    wakeAt: 0, // the first scroll in the world (phones: the swap)
    restV: 1, // phones: the hero's rest (blur, dim), 1 at the top, 0 once scrolled away
    test: null,
  }).current;

  const total = WORLD.layers.length + 2; // + the jaguar's two copies (phones: M2.count)
  const portrait = lay.portrait;
  const { M: media } = kit(lay);

  // ---- the page: Home scrolls inside its own frame
  useEffect(() => {
    document.documentElement.classList.add("world-home");
    return () => document.documentElement.classList.remove("world-home");
  }, []);

  // ---- layout
  useEffect(() => {
    let raf = 0;
    const onResize = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const W = window.innerWidth;
        const H = window.innerHeight;
        // the stage can't change shape mid-flight (its clip is playing)
        const phone = phaseRef.current === "intro" ? layRef.current.phone : isPhone(W, H);
        setLay(computeLayout(W, H, phone));
      });
    };
    window.addEventListener("resize", onResize);
    window.addEventListener("orientationchange", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("orientationchange", onResize);
      cancelAnimationFrame(raf);
    };
  }, []);

  // ---- the GL canvas (screen-sized; DPR capped)
  useLayoutEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const dpr = Math.min(window.devicePixelRatio || 1, DESKTOP ? 2 : 1.5, Math.sqrt(4.2e6 / (lay.W * lay.H)));
    c.width = Math.round(lay.W * dpr);
    c.height = Math.round(lay.H * dpr);
    S.dpr = dpr;
  }, [lay, S]);

  // ---- warm up: the GL (once)
  useEffect(() => {
    const gl = createIntroGL(canvasRef.current, {
      onLost: () => {
        S.gl = null;
        setGlFailed(true);
      },
    });
    if (!gl) setGlFailed(true);
    S.gl = gl;
    // a test hook like the prototype's: ?t=seconds into the flight
    const q = new URLSearchParams(window.location.search).get("t");
    if (q != null && !Number.isNaN(parseFloat(q))) {
      S.test = parseFloat(q);
      // ...and a script can step it (frame-exact recordings of the flight)
      window.__diegoSetT = (v) => {
        S.test = v;
      };
    }
    return () => {
      S.gl?.destroy();
      S.gl = null;
      if (S.blob) URL.revokeObjectURL(S.blob);
    };
  }, [S]);

  // ---- warm up, per stage (16:9 or the phone's 9:16): the GL's two
  // pictures, and the flight fetched whole into memory a moment after the
  // portal is up (Sierra, Burnell): no network seeks, no stall mid-flight.
  // Runs again if a phone turns before the tap.
  const stagePhone = lay.phone;
  useEffect(() => {
    if (phaseRef.current !== "portal") return undefined;
    let alive = true;
    const M = stagePhone ? MEDIA.phone : MEDIA;
    Promise.all(stagePhone ? [] : [loadImage(M.cutout), loadImage(M.landingSoft)]).then(([cut, land]) => {
      if (!alive || !S.gl || stagePhone) return;
      try {
        if (cut) S.gl.setDiego(cut);
        if (land) S.gl.setPaint(land);
      } catch (e) {
        S.gl = null;
        setGlFailed(true);
      }
    });
    const src = pickTransition(stagePhone);
    let warmed = false;
    const warm = () => {
      if (warmed || !alive) return;
      warmed = true;
      if (S.blobFor !== src) {
        fetch(src)
          .then((r) => (r.ok ? r.blob() : null))
          .then((b) => {
            if (!alive || !b) return;
            if (S.blob) URL.revokeObjectURL(S.blob);
            S.blob = URL.createObjectURL(b);
            S.blobFor = src;
            const v = flightRef.current;
            // only if nothing has started on the network copy
            if (v && !v.getAttribute("src")) {
              v.src = S.blob;
              v.load();
            }
            // phones: then the world's layers are downloaded (only: into the
            // cache, not decoded, which would cost the stardust's GPU memory
            // on an iPhone); they're decoded from it at the clip's end
            if (stagePhone) {
              const urls = phoneLayerUrls(window.innerWidth);
              const next = () => {
                const u = urls.shift();
                if (u && alive) fetch(u).then((r) => r.blob()).catch(() => {}).finally(next);
              };
              next();
              next();
            }
          })
          .catch(() => {});
      }
      if (DESKTOP) setLoadLayers(true);
    };
    const loop = loopRef.current;
    let warmT = setTimeout(warm, WARM_FALLBACK_MS);
    const onPlaying = () => {
      clearTimeout(warmT);
      warmT = setTimeout(warm, WARM_DELAY_MS);
    };
    if (loop && !loop.paused && loop.readyState >= 3) onPlaying();
    else loop?.addEventListener("playing", onPlaying, { once: true });
    // a flight element still holding the other stage's clip: drop it
    const v = flightRef.current;
    if (v && v.getAttribute("src") && v.getAttribute("src") !== S.blob) {
      v.removeAttribute("src");
      v.load();
    }
    return () => {
      alive = false;
      clearTimeout(warmT);
      loop?.removeEventListener("playing", onPlaying);
    };
  }, [S, stagePhone]);

  // ---- the world's water (once its layers are in)
  useEffect(() => {
    if (!loadLayers || layRef.current.phone) return undefined; // phones: v2 has its own water
    const fx = new WaterFX({ refs: living, layerImgs: layerImgRefs.current, phone: PHONE_ASSETS });
    S.water = fx;
    fx.init();
    return () => {
      S.water = null;
    };
  }, [loadLayers, S]);

  const onLayerLoad = useCallback(
    (e) => {
      const img = e.currentTarget;
      const done = () => {
        S.layersIn += 1;
      };
      if (img.decode) img.decode().then(done, done);
      else done();
    },
    [S]
  );

  // ---- the click or tap
  const startSong = useCallback(() => {
    const el = songRef.current;
    if (!el) return;
    el.play()
      .then(() => setSongOn(true))
      .catch(() => {});
  }, []);
  const toggleSong = () => {
    const el = songRef.current;
    if (!el) {
      // no song yet: the button still answers (it plays once there is one)
      setSongOn((v) => !v);
      return;
    }
    if (songOn) {
      el.pause();
      setSongOn(false);
    } else startSong();
  };
  const begin = useCallback(() => {
    if (phase !== "portal") return;
    // a tap during his face only moves on to the guitar-up photo (the
    // dissolve is drawn from that one)
    if (faceFirst && !faceGone) {
      setFaceGone(true);
      return;
    }
    startSong(); // inside the click: what lets a browser play sound
    const v = flightRef.current;
    S.tapAt = performance.now() / 1000;
    S.endedAt = 0;
    S.lastVT = -1;
    S.lastVTAt = performance.now();
    const L = layRef.current;
    if (REDUCE) {
      // no flight: the world fades in, already at the star
      S.broken = true;
      S.tapAt -= kit(L).REVEAL_END;
      setLoadLayers(true);
      setPhase("intro");
      return;
    }
    if (v) {
      const src = pickTransition(L.phone);
      if (!v.getAttribute("src")) v.src = S.blobFor === src ? S.blob : src;
      v.currentTime = 0;
      const p = v.play();
      if (p && p.catch) p.catch(() => (S.broken = true));
      afterFirstFrame(v, () => {
        v.style.transition = `opacity ${CROSSFADE}s linear`;
        v.style.opacity = "1";
        // the loop and its still are done once the flight is on screen: not
        // drawn at all (Burnell's), so nothing of the portal can show through
        setTimeout(() => {
          if (S.broken) return;
          loopRef.current?.pause();
          if (loopRef.current) loopRef.current.style.visibility = "hidden";
          if (posterRef.current) posterRef.current.style.visibility = "hidden";
        }, 300);
      });
      v.addEventListener(
        "ended",
        () => {
          S.endedAt = performance.now() / 1000;
          setLoadLayers(true);
        },
        { once: true }
      );
    } else S.broken = true;
    setPhase("intro");
  }, [phase, S, startSong, faceFirst, faceGone]);

  // the tilt's motion permission (iOS): asked on the first touch in the
  // world, never at the tap (Burnell's: a system prompt over the playing
  // transition froze it on iPhone, and covered the stardust)
  useEffect(() => {
    if (phase !== "world") return undefined;
    const ask = () => enableTilt();
    window.addEventListener("touchend", ask, { once: true });
    window.addEventListener("click", ask, { once: true });
    return () => {
      window.removeEventListener("touchend", ask);
      window.removeEventListener("click", ask);
    };
  }, [phase, enableTilt]);

  // computers: Enter or Space also enters
  useEffect(() => {
    if (phase !== "portal") return undefined;
    const onKey = (e) => {
      if ((e.key === "Enter" || e.key === " ") && !e.target.closest?.("a,button,input,textarea,select")) {
        e.preventDefault();
        begin();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, begin]);

  // computers: the mouse leans the world
  useEffect(() => {
    if (!DESKTOP) return;
    const onMove = (e) => {
      S.mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
      S.mouse.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [S]);

  // the wheel's enter-lock (no momentum carried over into the world)
  useEffect(() => {
    const sc = scrollerRef.current;
    const onWheel = (e) => {
      if (performance.now() < S.lockUntil) e.preventDefault();
    };
    sc.addEventListener("wheel", onWheel, { passive: false });
    return () => sc.removeEventListener("wheel", onWheel);
  }, [S]);

  // ---- the frame loop
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const sc = scrollerRef.current;
    const offscreen = {};
    const bandAway = {};
    const setOff = (key, off) => {
      if (offscreen[key] === off) return;
      offscreen[key] = off;
      const el = layerRefs.current[key];
      if (el) el.classList.toggle("is-offscreen", off);
      if (S.water && (key === "lake" || key === "clearing" || key === "mountains")) {
        S.water.visible[key === "clearing" ? "stream" : key === "mountains" ? "waterfall" : "lake"] = !off;
      }
    };
    let swapped = false;
    let glCleared = false;
    let shownWorld = -1;
    let loadLayersNow = false;
    let fliesOp = -1;
    // the fireflies over the flight: opacity, and (after the swap) riding
    // with the clearing's depth as the camera drifts
    const setFlies = (op, y) => {
      const el = fliesRef.current;
      if (!el) return;
      const o = Math.round(op * 100) / 100;
      if (o !== fliesOp) {
        fliesOp = o;
        el.style.opacity = String(o);
        el.style.visibility = o > 0 ? "visible" : "hidden";
      }
      if (o > 0) el.firstChild.style.transform = `translate3d(0,${y.toFixed(2)}px,0)`;
    };

    let dimOp = -1;
    const setDim = (op) => {
      const el = dimRef.current;
      const o = Math.round(op * 200) / 200;
      if (!el || o === dimOp) return;
      dimOp = o;
      el.style.opacity = String(o);
      el.style.visibility = o > 0 ? "visible" : "hidden";
    };

    const frame = (nowMs) => {
      raf = requestAnimationFrame(frame);
      const L = layRef.current;
      const { P: TIM, FLIGHT_END, REVEAL_END } = kit(L);
      const C0 = L.phone ? M2.C0 : L.cam.landing;
      const now = nowMs / 1000;
      const dts = Math.min(0.1, (nowMs - last) / 1000);
      last = nowMs;
      const T = now;

      // ---------- the intro's clocks
      let t = 0; // since the flight began (the dissolve's clock)
      let ft = 0; // the flight's own clock (video time, carried on past its end)
      const phase = phaseRef.current;
      if (S.test != null && !swapped) {
        t = ft = S.test;
        const v = flightRef.current;
        if (v && t > 0) {
          if (!v.getAttribute("src")) {
            v.src = pickTransition(L.phone);
            v.load();
          }
          if (v.readyState >= 1 && !v.seeking && Math.abs(v.currentTime - Math.min(t, FLIGHT_END - 0.05)) > 0.03) v.currentTime = Math.min(t, FLIGHT_END - 0.05);
        }
        if (S.test > 0 && phase === "portal") setPhase("intro");
      } else if (phase !== "portal") {
        const v = flightRef.current;
        t = now - S.tapAt;
        if (S.broken || !v) ft = t;
        else if (S.endedAt) ft = FLIGHT_END + (now - S.endedAt);
        else {
          ft = v.currentTime || 0;
          // stall watch: kick it once, then go on by the clock
          if (ft !== S.lastVT) {
            S.lastVT = ft;
            S.lastVTAt = nowMs;
          } else if (nowMs - S.lastVTAt > (ft > 0 ? STALL_MS : START_WAIT_MS) && t > 0.4) {
            if (!S.kicked || ft > 0) {
              // started: a stall (a slow phone, the network) is only waited
              // out, kicked now and then, never hidden mid-clip
              S.kicked = true;
              S.lastVTAt = nowMs;
              v.play().catch(() => {});
            } else {
              S.broken = true;
              S.tapAt = now - Math.max(t, ft);
            }
          }
          if (ft >= FLIGHT_END - 0.05 && !S.endedAt) {
            S.endedAt = now;
            setLoadLayers(true);
          }
          // failsafe: never longer than the video and a bit
          if (t > FLIGHT_END + 10 && !S.endedAt) S.broken = true;
        }
        if (S.broken && ft >= FLIGHT_END - 0.5 && !loadLayersNow) {
          loadLayersNow = true;
          setLoadLayers(true);
        }
      }

      // ---------- the portal and the flight (before the swap)
      if (!swapped) {
        const v = flightRef.current;
        const loop = loopRef.current;
        if (S.test != null) {
          // the test hook crossfades loop -> flight by t, both ways
          if (v) v.style.opacity = String(clamp01(t / CROSSFADE));
          if (loop) {
            if (t > CROSSFADE + 0.05 && !S.loopPaused) {
              loop.pause();
              S.loopPaused = true;
            } else if (t <= CROSSFADE && S.loopPaused) {
              S.loopPaused = false;
              loop.play().catch(() => {});
            }
          }
        }
        if (S.broken && v) {
          v.style.opacity = "0";
          // no flight: the portal's own picture stays under the dissolve
          if (loopRef.current) loopRef.current.style.visibility = "";
          if (posterRef.current) posterRef.current.style.visibility = "";
        }
        if (portalUiRef.current) portalUiRef.current.style.opacity = String(1 - seg(t, 0, 0.35));
        // computers: the title and Click to enter belong to the portal only
        if (titleRef.current) titleRef.current.style.opacity = String(1 - seg(t, 0, 0.35));
        // fireflies: in once the push is underway (both ways on the scrub)
        setFlies(seg(t, 0.3, 1.3), 0);
        const tl = timeline(t, ft, TIM);
        // the rest: the veil, the soft last frame, the hero
        if (t > 0) {
          setDim(DIM * ease(seg(ft, TIM.dimFrom, TIM.dimTo)));
          if (flightSoftRef.current) flightSoftRef.current.style.opacity = String(ease(seg(ft, TIM.softFrom, TIM.softTo)));
          if (!S.heroShown && !L.phone && ft >= TIM.heroAt) {
            S.heroShown = true;
            setHeroOn(true);
          }
        }
        // the reveal done: its last frame is the soft landing, held as an image
        const revealed = !TIM.cut && ft >= TIM.start + TIM.dur + 0.05;
        if (landSoftRef.current) landSoftRef.current.style.opacity = revealed ? "1" : "0";
        // Diego: his own image at rest; the shader dissolves him
        // (phones: no WebGL at all; his photo fades itself, the shader's
        // own curve, and PhoneDust draws the specks and the star's flare)
        const useGL = !L.phone && S.gl && S.gl.ready;
        if (cutoutRef.current) {
          const p = tl.dprog;
          const on = useGL && S.gl.hasDiego ? (t > 0 ? 0 : 1) : 1 - p * p * (3 - 2 * p);
          cutoutRef.current.style.opacity = String(Math.round(on * 1000) / 1000);
        }
        if (L.phone && dustRef.current) dustRef.current.render({ t, glow: tl.glow, win: L.win, W: L.W, H: L.H, T, P: TIM });
        if (dbgRef.current && nowMs - (S.dbgAt || 0) > 150) {
          // ?dbg=1: what the intro is doing, live on the phone
          S.dbgAt = nowMs;
          const v = flightRef.current;
          const cs = cutoutRef.current ? getComputedStyle(cutoutRef.current) : null;
          dbgRef.current.textContent = [
            `phase ${phase} phone ${L.phone} W ${L.W} H ${L.H}`,
            `t ${t.toFixed(2)} ft ${ft.toFixed(2)} dprog ${tl.dprog.toFixed(2)} glow ${tl.glow.toFixed(2)}`,
            `cutout set ${cutoutRef.current ? cutoutRef.current.style.opacity : "-"} shown ${cs ? cs.opacity : "-"} vis ${cs ? cs.visibility : "-"}`,
            `gl ${S.gl ? "yes" : "no"} useGL ${useGL ? "yes" : "no"} dust ${dustRef.current ? dustRef.current.debug() : "none"}`,
            `video op ${v ? v.style.opacity : "-"} t ${v ? v.currentTime.toFixed(2) : "-"} broken ${!!S.broken} test ${S.test ?? "-"}`,
            `tap ${S.tapAt ? S.tapAt.toFixed(2) : "-"} now ${now.toFixed(2)} build dust2`,
          ].join("\n");
        }
        if (useGL) {
          if ((t > 0 || ft > 0) && !revealed && !(TIM.cut && ft >= REVEAL_END)) {
            S.gl.render({ dt: t, ft, T, win: L.win, dpr: S.dpr, P: TIM });
            glCleared = false;
          } else if (!glCleared) {
            S.gl.clear();
            glCleared = true;
          }
        } else if (S.gl && S.gl.ready && !glCleared) {
          S.gl.clear();
          glCleared = true;
        } else if (landingRef.current && !L.phone) {
          landingRef.current.style.opacity = String(clamp01(tl.R / 1.35));
        }
        // the swap: the world's layers are in place under the soft painting
        // once they're in (12.4s; phones 10.2s)
        const ready = S.layersIn >= (L.phone ? M2.count : total);
        if (ft >= REVEAL_END - 0.001 && t > 0) {
          if (!S.layersAsked) {
            S.layersAsked = nowMs;
            setLoadLayers(true);
          }
          if (ready || nowMs - S.layersAsked > LAYERS_WAIT_MS) {
            swapped = true;
            S.swapAt = now;
            // phones wake at once, on the opening view
            if (L.phone) S.wakeAt = now;
            S.ys = 0;
            setPhase("world");
          }
        }
      }

      // ---------- the world
      if (!swapped) return;
      const ws = now - S.swapAt;
      // the world is under the soft painting, at the landing; scroll is free
      // at once (the hero has been read) and the first scroll wakes it
      const freeAt = 0;
      // (a cut crossfades the clip's last frame into it: same view, its own colour)
      const wOp = TIM.cut && !REDUCE ? Math.round(ease(ws / CUT_FADE_S) * 100) / 100 : 1;
      if (worldRef.current && shownWorld !== wOp) {
        shownWorld = wOp;
        worldRef.current.style.opacity = String(wOp);
      }
      if (S.gl && !glCleared) {
        S.gl.clear();
        glCleared = true;
      }
      if (!S.wakeAt && S.freeAt && sc.scrollTop > 2) S.wakeAt = now;
      const wakeS = S.wakeAt ? now - S.wakeAt : 0;
      const wk = S.wakeAt ? (REDUCE ? 1 : ease(wakeS / WAKE_S)) : 0;
      // a cut lands on the world undimmed (the hero's own rest dims it below)
      let dimV = TIM.cut ? 0 : DIM * (1 - wk);
      if (L.phone) {
        // the hero's rest (blur and dim): lifts as you scroll away and comes
        // back whenever you return to the top (Burnell's)
        const atTop = S.ys <= L.H * 0.06;
        const rTarget = atTop ? 1 : 0;
        S.restV = REDUCE ? rTarget : S.restV + (rTarget - S.restV) * (1 - Math.exp(-dts / (WAKE_S / 3)));
        const rin = REDUCE ? 1 : ease(seg(ws, HERO_AT_PHONE - 0.2, HERO_AT_PHONE + 1.6));
        const rest = rin * ease(S.restV);
        dimV = Math.max(dimV, HERO_DIM * rest);
        if (heroSoftRef.current) heroSoftRef.current.style.opacity = String(Math.round(rest * 200) / 200);
      }
      setDim(dimV);
      if (landSoftRef.current) landSoftRef.current.style.opacity = TIM.cut ? "0" : String(1 - wk);
      if (wk >= 1 || (TIM.cut && ws >= CUT_FADE_S)) {
        // the intro stage (portal loop, flight, Diego) is done: not drawn at
        // all. Phones: as soon as the world is fully in (left under it, the
        // portal showed through for a moment when the phone dropped part of
        // the world's drawing)
        if (stageRef.current && stageRef.current.style.visibility !== "hidden") {
          stageRef.current.style.visibility = "hidden";
          flightRef.current?.pause();
          loopRef.current?.pause();
        }
      }
      // the camera: at the landing, then down as you scroll
      const unitsTall = L.H / L.world.k;
      // phones (v2): measured (the dark floor, no gaps); otherwise never past the painting
      const camBottom = L.phone ? M2.BOTTOM : Math.min(L.cam.bottom, Math.max(C0 + 150, WORLD.canvasH - 0.8 * unitsTall));
      const descentPx = ((L.phone ? DESCENT_SVH_PHONE : DESCENT_SVH) / 100) * L.H;
      // phones: from the hero camera (no drift: it is the transition's last frame)
      const camTop = L.phone ? M2.HERO : C0;
      let cam;
      let rq = 0; // the descent's progress (eased), 0 until the world is free
      if (!S.heroShown && ws >= (REDUCE ? 0 : L.phone ? HERO_AT_PHONE : 0.3)) {
        S.heroShown = true;
        setHeroOn(true);
      }
      if (ws < freeAt) {
        cam = camTop;
      } else {
        if (!S.freeAt) {
          S.freeAt = nowMs;
          S.lockUntil = nowMs + ENTER_LOCK_MS;
          if (!S.heroShown) {
            S.heroShown = true;
            setHeroOn(true);
          }
          setFree(true);
        }
        const target = sc.scrollTop;
        S.ys += (target - S.ys) * (1 - Math.exp(-dts * SCROLL_EASE));
        if (Math.abs(target - S.ys) < 0.3) S.ys = target;
        const q = clamp01(S.ys / descentPx);
        rq = ramp(q);
        cam = camTop + (camBottom - camTop) * rq;
        // the hero leaves as the descent begins; Scroll to explore with it
        const off = S.ys > L.H * 0.06;
        if (off !== S.heroOff) {
          S.heroOff = off;
          heroRef.current?.classList.toggle("off", off);
          hintRef.current?.classList.toggle("off", off);
        }
        // snap only after the descent (never during it)
        sc.classList.toggle("snap-on", sc.scrollTop > descentPx - L.H * 0.4);
        // the chapters arrive over the dark floor
        if (veilRef.current) veilRef.current.style.opacity = String(0.55 * seg(S.ys, descentPx * 0.75, descentPx + L.H * 0.4));
        // the story, as Burnell's: each chapter is held in place over the
        // world and fades in and out as you scroll past its stop (a small
        // drift up, never a scroll), while the world zooms gently in behind,
        // the nearest layers fastest, as if you were walking into it
        // (the first chapter one screen after the descent ends, as his)
        // (phones: half a screen sooner)
        const cq = (S.ys - descentPx) / L.H + (L.phone ? 1 - CHAPTER_LEAD_PHONE : 0);
        S.storyZ = clamp01(cq / CHAPTERS.length);
        chapterRefs.current.forEach((el, i) => {
          if (!el) return;
          const qi = cq - (i + 1);
          const d = Math.abs(qi);
          const o = d <= 0.22 ? 1 : d >= 0.5 ? 0 : (0.5 - d) / 0.28;
          const ov_ = o.toFixed(3);
          if (el.style.opacity !== ov_) el.style.opacity = ov_;
          // the face itself never takes a touch (a swipe on it must scroll
          // the page): only its links and buttons do, while it's showing
          const live = o > 0.6;
          if (el.classList.contains("live") !== live) el.classList.toggle("live", live);
          el.style.transform = `translateY(${(qi * -24).toFixed(1)}px)`;
        });
      }
      // the tilt's margin and the tilt itself ease in after the swap
      const ov = REDUCE ? 1 : ease(seg(ws, 0.8, 2.8));
      const pull = L.portrait && !L.phone && !REDUCE ? 1 - ease(wakeS / PULL_S) : 0;
      const ps = 1 + (L.pull.s - 1) * pull;
      const px = L.pull.x * pull;
      const py = L.pull.y * pull;
      const z = 1 + OVERSCAN * ov;
      const ax = L.W / 2;
      const ay = L.H * 0.3;
      if (worldRef.current) {
        worldRef.current.style.transform = `translate3d(${(ax * (1 - z) + px * z).toFixed(2)}px,${(ay * (1 - z) + py * z).toFixed(2)}px,0) scale(${(ps * z).toFixed(5)})`;
      }
      // tilt (computers: the mouse; phones: the phone)
      const tx = DESKTOP ? S.mouse.x : phoneTilt.current.x;
      const ty = DESKTOP ? S.mouse.y : phoneTilt.current.y;
      S.tiltX += (tx - S.tiltX) * TILT_EASE;
      S.tiltY += (ty - S.tiltY) * TILT_EASE;
      if (L.phone) {
        // the v2 world draws itself (layers and code elements)
        v2Ref.current?.frame({
          cam,
          T,
          tx: REDUCE ? 0 : -S.tiltX * TILT_X * L.W * ov,
          ty: REDUCE ? 0 : -S.tiltY * TILT_Y * L.H * ov,
          hero: S.heroShown,
          zoom: REDUCE ? 0 : S.storyZ || 0,
        });
        setFlies(1 - seg(ws, 1.0, 3.5), (C0 - cam) * (L.stageW / M2.data.world.w));
        return;
      }
      const k = L.world.k;
      for (const Ly of WORLD.layers) {
        const el = layerRefs.current[Ly.key];
        if (!el) continue;
        const off = layerOffset(cam, Ly.depth, C0);
        const y = (Ly.y / WORLD.scale - off) * k;
        const dn = (Ly.depth - 0.45) / (1.55 - 0.45);
        const x = REDUCE ? 0 : -S.tiltX * TILT_X * L.W * dn * ov;
        const yy = REDUCE ? 0 : -S.tiltY * TILT_Y * L.H * dn * ov;
        el.style.transform = `translate3d(${x.toFixed(2)}px,${(y + yy).toFixed(2)}px,0)`;
        // off screen? (its box vs the screen, generously)
        const h = (Ly.h / WORLD.scale) * k;
        const topS = L.world.top + y;
        setOff(Ly.key, topS > L.H * 1.1 || topS + h < -L.H * 0.1);
        // its living things: hidden while their band is off screen
        const band = LIVING_BAND[Ly.key];
        if (band) {
          const px = L.world.width / 1920;
          const b0 = topS + (band[0] - Ly.y) * px;
          const b1 = topS + (band[1] - Ly.y) * px;
          const away = b0 > L.H * 1.15 || b1 < -L.H * 0.15;
          if (away !== bandAway[Ly.key]) {
            bandAway[Ly.key] = away;
            const g = el.querySelector("[data-living]");
            if (g) g.classList.toggle("lw-away", away);
            else bandAway[Ly.key] = undefined; // not mounted yet: check again
          }
        }
      }
      // the flight's fireflies hand over to the world's (in with the world's
      // fade), riding with the clearing as the camera drifts
      setFlies(1 - seg(ws, 1.0, 3.5), (C0 - layerOffset(cam, 1.0, C0)) * k);
      // the clouds drift sideways, slowly (solid, no fade)
      const clouds = layerImgRefs.current.clouds;
      if (clouds && !REDUCE) clouds.style.transform = `translate3d(${(Math.sin(T * 0.07) * 0.012 * L.world.width).toFixed(2)}px,0,0)`;
      // the jaguar steps out of the shadows while descending: camera 470 ->
      // 620 of the 180 -> 950 descent, as a share of it, so on a portrait
      // phone (whose whole world is on screen and descends less) it still
      // waits for the scroll; hidden at the landing and through the drift
      const span = WORLD.bottom - WORLD.landing;
      const j = seg(rq, (WORLD.jaguar.from - WORLD.landing) / span, (WORLD.jaguar.to - WORLD.landing) / span);
      const jag = living.current.jaguar;
      if (jag) {
        jag.style.opacity = String(Math.min(1, j * 1.6));
        jag.style.transform = `translate3d(${((1 - j) * WORLD.jaguar.slide) / 10}em,0,0)`;
        if (living.current.jaguarBright) living.current.jaguarBright.style.opacity = String(j);
      }
      S.water?.frame(nowMs);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [S, total, phoneTilt]);

  // the scroller: computers scrub the flight in it; then it's the world's
  useEffect(() => {
    const sc = scrollerRef.current;
    if (phase === "world") {
      sc.scrollTop = 0;
      S.ys = 0;
    }
  }, [phase, S]);
  useEffect(() => {
    if (free) scrollerRef.current?.focus({ preventScroll: true });
  }, [free]);

  // phones: the navbar's wordmark moves over for the music button
  useEffect(() => {
    document.documentElement.classList.toggle("world-phone", !!lay.phone);
    return () => document.documentElement.classList.remove("world-phone");
  }, [lay.phone]);

  // ---- render
  const stageStyle = { left: lay.stageL, top: lay.stageT, width: lay.stageW, height: lay.stageH };
  const layerSrc = (Ly) => (PHONE_ASSETS ? Ly.srcPhone : Ly.src);
  const worldW = lay.world.width;

  return (
    <div ref={rootRef} className="diego-world fixed inset-0 overflow-hidden bg-[var(--sm-black)]" data-phase={phase}>
      {/* the intro stage: portal loop, flight, Diego */}
      {
        <div ref={stageRef} className="pointer-events-none absolute" style={stageStyle}>
          {/* the loop's still, under it: the loop itself stays invisible
              until it is really playing (Burnell's), so a phone that holds
              video back (Low Power Mode) shows this, never a play button */}
          <img ref={posterRef} src={media.loopPoster} alt="" aria-hidden className="absolute inset-0 h-full w-full object-cover" />
          <video
            key={lay.phone ? "phone" : "wide"}
            ref={loopRef}
            className="absolute inset-0 h-full w-full object-cover"
            style={{ opacity: loopShown ? 1 : 0 }}
            onPlaying={(e) =>
              afterFirstFrame(e.currentTarget, () => {
                setLoopShown(true);
                portalPiece("loop");
              })
            }
            muted
            loop
            playsInline
            autoPlay
            preload="auto"
            poster={media.loopPoster}
            aria-hidden
          >
            {NO_H264 ? null : <source src={media.loop} type="video/mp4" />}
            <source src={media.loopWebm} type="video/webm" />
          </video>
          <video ref={flightRef} className="absolute inset-0 h-full w-full object-cover" muted playsInline preload="auto" poster={media.transitionFirst || "/diego-transition-first.webp"} style={{ opacity: 0 }} aria-hidden />
          {/* the rest: the flight's last frame, blurred, over its end */}
          <img ref={flightSoftRef} src={phase === "portal" ? undefined : media.transitionLastSoft} alt="" aria-hidden className="absolute inset-0 h-full w-full" style={{ opacity: 0 }} />
          {/* iOS: a near-invisible layer over playing video keeps it composited */}
          <div className="absolute inset-0" style={{ background: "rgba(0,0,0,0.012)" }} />
          <img ref={landingRef} src={glFailed ? media.landingSoft : undefined} alt="" aria-hidden className="absolute inset-0 h-full w-full" style={{ opacity: 0 }} />
          {/* the guitar-up photo (the frame loop drives its opacity for the
              dissolve; the wrapper only crossfades it in after his face) */}
          <div className="absolute inset-0" style={faceFirst ? { opacity: faceGone ? 1 : 0, transition: `opacity ${FACE_FADE_S}s ease` } : undefined}>
            <img ref={cutoutRef} src={media.cutout} alt="" aria-hidden className="absolute inset-0 h-full w-full select-none" draggable={false} onLoad={() => portalPiece("cutout")} onError={() => portalPiece("cutout")} />
          </div>
          {faceFirst && phase === "portal" && (
            <img
              ref={faceRef}
              src={MEDIA.phone.face}
              alt=""
              aria-hidden
              className="absolute inset-0 h-full w-full select-none"
              draggable={false}
              style={{ opacity: faceGone ? 0 : 1, transition: `opacity ${FACE_FADE_S}s ease` }}
              onLoad={() => portalPiece("face")}
              onError={() => portalPiece("face")}
            />
          )}
        </div>
      }

      {/* the portal fades in from black once its still and Diego are in:
          a black cover fades off it (TREV's rule: nothing that contains a
          video is animated with CSS; animating the stage left a stale
          frame flickering on Android) */}
      {!coverGone && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[var(--sm-black)]"
          style={{ opacity: portalIn >= portalNeed ? 0 : 1, transition: "opacity 0.6s ease" }}
          onTransitionEnd={() => portalIn >= portalNeed && setCoverGone(true)}
        />
      )}

      {/* the painted world (shown at the swap) */}
      <div ref={worldRef} aria-hidden className="pointer-events-none absolute inset-0 origin-top-left" style={{ opacity: 0, willChange: phase === "world" ? "transform, opacity" : undefined }}>
        {lay.phone && <PhoneWorldV2 ref={v2Ref} lay={lay} load={loadLayers} onLoad={onLayerLoad} />}
        {!lay.phone && WORLD.layers.map((Ly) => (
          <div
            key={Ly.key}
            ref={(el) => (layerRefs.current[Ly.key] = el)}
            className={`world-layer absolute layer-${Ly.key}`}
            style={{
              left: lay.world.left,
              top: lay.world.top,
              width: worldW,
              height: (Ly.h / 1920) * worldW,
              fontSize: `${(worldW / 1920) * 10}px`,
              transform: `translate3d(0,${((Ly.y / WORLD.scale - lay.cam.landing) * lay.world.k).toFixed(2)}px,0)`,
            }}
          >
            {loadLayers && (
              <img
                ref={(el) => (layerImgRefs.current[Ly.key] = el)}
                src={layerSrc(Ly)}
                alt=""
                draggable={false}
                decoding="async"
                onLoad={onLayerLoad}
                onError={onLayerLoad}
                className="absolute inset-0 h-full w-full select-none"
              />
            )}
            {Ly.key === "shore" && loadLayers && (
              // the jaguar's two copies count toward "the layers are in"
              <span className="hidden">
                <img src={WORLD.jaguar.src} alt="" onLoad={onLayerLoad} onError={onLayerLoad} />
                <img src={WORLD.jaguar.dark} alt="" onLoad={onLayerLoad} onError={onLayerLoad} />
              </span>
            )}
            <LivingFor layerKey={Ly.key} refs={living} load={phase === "world"} />
          </div>
        ))}
        {/* the forest floor darkens a little more under the story */}
        <div ref={veilRef} className="absolute inset-0 bg-[#03040a]" style={{ opacity: 0 }} />
      </div>

      {/* the reveal's last frame (the landing painting, soft), held over the
          sharp world until the first scroll wakes it */}
      <img ref={landSoftRef} src={media.landingSoft} alt="" aria-hidden className="pointer-events-none absolute max-w-none" style={{ ...stageStyle, opacity: 0 }} />
      {/* phones: the world at the hero camera, blurred, under the hero */}
      {lay.phone && phase === "world" && <img ref={heroSoftRef} src="/world-m2/hero-soft.jpg" alt="" aria-hidden className="pointer-events-none absolute max-w-none" style={{ ...stageStyle, opacity: 0 }} />}

      {/* fireflies over the flight (the clip has none), handed over to the
          world's own after the swap */}
      {!REDUCE && (
        <div ref={fliesRef} aria-hidden className="pointer-events-none absolute" style={{ ...stageStyle, fontSize: `${(lay.world.width / 1920) * 10}px`, opacity: 0, visibility: "hidden" }}>
          <div className="absolute inset-0">
            <IntroFireflies phone={lay.phone} />
          </div>
        </div>
      )}

      {/* the dissolve, the stardust, the star, the reveal */}
      {/* sized to the layout itself (not the frame's CSS height, which iOS
          Safari can report differently from innerHeight): Diego's drawn copy
          lands exactly on his image, so nothing shifts at the tap */}
      <canvas ref={canvasRef} aria-hidden className="pointer-events-none absolute left-0 top-0" style={{ width: lay.W, height: lay.H }} />
      {dbgOn && <pre ref={dbgRef} className="pointer-events-none fixed left-2 top-16 z-[999] whitespace-pre rounded bg-black/80 p-2 text-[10px] leading-tight text-lime-300" />}
      {lay.phone && phase !== "world" && (
        <div className="pointer-events-none absolute left-0 top-0" style={{ width: lay.W, height: lay.H }}>
          <PhoneDust ref={dustRef} src={MEDIA.phone.cutout} />
        </div>
      )}

      {/* the rest's veil: the forest, then the painting, at 40% under the hero */}
      <div ref={dimRef} aria-hidden className="pointer-events-none absolute inset-0 bg-[#03040a]" style={{ opacity: 0, visibility: "hidden" }} />

      {/* the hero (fades in as the flight darkens) */}
      {lay.phone ? (
        // phones: Sierra's phone hero over Burnell's blurred world. Diego's
        // mark sits exactly on the North Star of the hero view (the star's
        // place at the hero camera, sky depth), the title and the short intro
        // under it; the mark wipes in, the words come out of a blur
        (() => {
          const k2 = lay.stageW / M2.data.world.w;
          const starY = lay.stageT + (M2.data.star.y - (M2.C0 + (M2.HERO - M2.C0) * 0.12)) * k2;
          const markW = Math.min(208, lay.W * 0.5, lay.H * 0.24); // Sierra's 13rem, kept clear of the words on short screens
          return (
            <div ref={heroRef} className={`hero-v2 pointer-events-none absolute inset-0 px-4 text-center ${heroOn ? "on" : ""}`} aria-hidden={!heroOn}>
              <div className="v2-mark absolute" style={{ left: "50%", top: starY, width: markW, height: markW, marginLeft: -markW / 2, marginTop: -markW / 2 }}>
                <NorthStarMarkImage className="w-full" />
              </div>
              <div className="v2-copy absolute inset-x-4 flex flex-col items-center" style={{ top: starY + markW / 2 + 32 }}>
                <p className="font-display text-metallic-grad text-[1.8rem] leading-tight">{HERO_TITLE}</p>
                <p className="font-body mt-6 text-[1rem] font-light leading-relaxed text-[var(--sm-gold-light)] text-legible" style={{ maxWidth: "21.5rem", textWrap: "balance" }}>
                  {HERO_INTRO}
                </p>
              </div>
            </div>
          );
        })()
      ) : (
      <div ref={heroRef} className={`world-hero pointer-events-none absolute inset-0 ${heroOn ? "on" : ""}`} aria-hidden={!heroOn}>
        <div className="hero-col absolute left-1/2 top-[56%] flex w-[min(90%,44rem)] -translate-x-1/2 -translate-y-1/2 flex-col items-center text-center">
          <NorthStarMarkImage className="hero-mark w-[clamp(6.5rem,13vw,9.5rem)]" />
          <p className="hero-summary font-display mt-6 text-[clamp(1.25rem,2.3vw,1.85rem)] leading-snug tracking-[0.04em] text-[var(--sm-white)] text-legible">{HERO_SUMMARY}</p>
          <p className="hero-quote font-script mt-3 text-[clamp(1.7rem,3vw,2.5rem)] leading-tight text-[var(--sm-gold-light)] text-legible">“{HERO_QUOTE}”</p>
          <p className="hero-intro font-body mt-5 max-w-[34rem] text-[clamp(1rem,1.25vw,1.15rem)] leading-relaxed text-white/85 text-legible">{HERO_INTRO}</p>
        </div>
      </div>
      )}
      {/* held to the bottom of the screen that is always seen (100svh): the
          frame is 100lvh, which on iPhone runs on under Safari's toolbar */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0" style={{ height: "100svh", paddingBottom: "env(safe-area-inset-bottom)" }}>
        <div className="relative h-full">
          <div ref={hintRef} className={`world-hint pointer-events-none absolute bottom-[5%] left-1/2 flex -translate-x-1/2 flex-col items-center gap-2.5 ${free ? "on" : ""}`}>
            <span className="font-body text-[1.05rem] italic tracking-[0.06em] text-[var(--sm-white)] text-legible">Scroll to explore</span>
            <i className="world-hint-line" />
          </div>
        </div>
      </div>

      {/* the scroller: the world's descent and the story */}
      <div
        ref={scrollerRef}
        tabIndex={-1}
        className="world-scroller absolute inset-0 outline-none"
        style={{ overflowY: free ? "auto" : "hidden" }}
        data-testid="world-scroller"
      >
        {phase !== "world" ? (
          <div aria-hidden style={{ height: "100%" }} />
        ) : (
          <div className="relative">
            <div aria-hidden style={{ height: `${lay.phone ? DESCENT_SVH_PHONE : DESCENT_SVH}svh` }} className="descent-track" />
            {/* one screen of scroll (and a snap stop) per chapter; the
                chapters themselves are held over the world (below) */}
            <div aria-hidden className="world-chapter relative" style={{ height: `${lay.phone ? CHAPTER_LEAD_PHONE * 100 : 100}svh` }} />
            {CHAPTERS.map((s) => (
              <div key={s.id} aria-hidden className="world-chapter relative h-[100svh]" />
            ))}
          </div>
        )}
      </div>

      {/* the story chapters, held in place and faded by scroll position
          (Burnell's): taps reach them only while one is showing */}
      {phase === "world" && (
        <section aria-label={`${ARTIST_NAME}'s story`} className="pointer-events-none absolute inset-0" style={{ height: "100svh" }}>
          {CHAPTERS.map((s, i) => (
            <div key={s.id} ref={(el) => (chapterRefs.current[i] = el)} className="world-chapter-face absolute inset-0 flex items-center justify-center" style={{ opacity: 0, pointerEvents: "none" }}>
              <Chapter s={s} load={free} />
            </div>
          ))}
        </section>
      )}

      {/* computers: Follow the North Star, top right, on one line, with Click
          to enter under it: the portal only (gone as the flight starts) */}
      {DESKTOP && (
        <div ref={titleRef} className="world-title pointer-events-none absolute right-[5%] top-[15%]" style={{ visibility: phase === "world" ? "hidden" : undefined }}>
          <div className="portal-prompt flex flex-col items-end text-right">
            <p className="hero-title-text whitespace-nowrap font-script text-[clamp(2rem,4.2vw,4.6rem)] leading-[1.05] text-[var(--sm-gold-light)]">{HERO_TITLE}</p>
            <div ref={beginRef} className="mt-5 flex flex-col items-center gap-2.5 pr-[0.4em]">
              <span className="font-body text-[1.05rem] italic tracking-[0.06em] text-[var(--sm-white)] text-legible">{PORTAL_PROMPT_DESKTOP}</span>
              <i className="world-hint-line" />
            </div>
          </div>
        </div>
      )}

      {/* the portal's call */}
      <div ref={portalUiRef} className="absolute inset-0 pointer-events-none" style={{ visibility: phase === "world" ? "hidden" : undefined }}>
        {DESKTOP ? (
          // computers: click anywhere on the portal
          <button
            type="button"
            onClick={begin}
            aria-label={`Enter ${ARTIST_NAME}'s world`}
            className="pointer-events-auto absolute inset-0 cursor-pointer bg-transparent outline-none"
            style={{ visibility: phase === "portal" ? undefined : "hidden" }}
            data-testid="portal-start"
          />
        ) : (
          // phones (Burnell's): the whole screen takes the tap; Tap to Enter
          // alone, his size and breathing, between the star and the guitar
          <button
            type="button"
            onClick={begin}
            aria-label={`Enter ${ARTIST_NAME}'s world`}
            className={`portal-tap pointer-events-auto absolute inset-0 flex flex-col items-center bg-transparent outline-none ${faceFirst ? "portal-tap-soon" : ""}`}
            style={{ visibility: phase === "portal" ? undefined : "hidden" }}
            data-testid="portal-start"
          >
            {/* halfway between the North Star (0.2435 of the stage) and the
                top of his guitar (0.346) */}
            {(!faceFirst || faceGone) && (
              <span className="absolute left-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center gap-3 text-[var(--sm-gold-light)]" style={{ top: lay.stageT + lay.stageH * 0.295 }}>
                <span className="flex items-center gap-3" style={{ animation: "breathe 3.2s ease-in-out infinite" }}>
                  <span aria-hidden className="portal-tap-line h-px w-6 bg-gradient-to-r from-transparent to-[var(--sm-gold)]" />
                  <span className="portal-tap-word whitespace-nowrap font-cinzel text-[0.62rem] uppercase tracking-[0.42em] text-legible" style={{ marginRight: "-0.42em" }}>
                    {PORTAL_PROMPT_PHONE}
                  </span>
                  <span aria-hidden className="portal-tap-line h-px w-6 bg-gradient-to-l from-transparent to-[var(--sm-gold)]" />
                </span>
              </span>
            )}
          </button>
        )}
      </div>

      {/* the song (when there is one) and its mute button */}
      {MEDIA.song && <audio ref={songRef} src={MEDIA.song} preload={phase === "portal" ? "metadata" : "auto"} loop playsInline />}
      {/* phones (Burnell's): the music button in the top left corner, the
          wordmark beside it, the menu top right (same size, same inset), from
          the first frame, song or not. Slashed until the music is on */}
      {lay.phone ? (
        <button type="button" onClick={toggleSong} aria-label={songOn ? "Mute music" : "Play music"} aria-pressed={songOn} data-testid="world-music-toggle" className="song-toggle pointer-events-auto fixed left-5 top-4 z-[60] text-[var(--sm-white)]">
          {songOn ? <Volume2 size={24} strokeWidth={1.4} /> : <VolumeOff size={24} strokeWidth={1.4} />}
        </button>
      ) : (
        MEDIA.song &&
        phase !== "portal" && (
          <button type="button" onClick={toggleSong} aria-label={songOn ? "Mute music" : "Play music"} className="song-toggle pointer-events-auto absolute bottom-[4%] left-[4%] z-20 font-label text-[0.7rem] uppercase tracking-[0.28em] text-[var(--sm-gold-light)] opacity-80 hover:opacity-100">
            {songOn ? "Sound on" : "Sound off"}
          </button>
        )
      )}

      <WorldProgress active={free} scrollerRef={scrollerRef} />
    </div>
  );
};

export default DiegoWorld;
