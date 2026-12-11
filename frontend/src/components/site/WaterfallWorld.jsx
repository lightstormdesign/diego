import { useEffect, useRef } from "react";

// WaterfallWorld: a brighter dawn version of Diego's world, drawn in code
// (Soleil's DesertSunset.jsx, for him), fixed behind the Music page and
// others. Ocean on the horizon, jungle and mountains, a waterfall whose mist
// catches the first light (a faint Flower of Life turning in it, and a
// subtle Om), a colibri at the flowers, dragonflies over the ferns, a hawk
// circling high, a bear on the far ridge, glowing mushrooms and sprouts at
// the edges. Blues, purples, gold, white and pink, painted soft. The middle
// stays open for the page's words.
//
// Scrolling the page brings the dawn on (the stars fade, the light warms)
// and the layers part slowly (parallax). All motion is transform/opacity;
// still for prefers-reduced-motion. `mood` sets where the dawn starts.

const W = 1600;
const H = 1000;

// a hand-wobbled ridge line through points (x, y), closed to the bottom
const ridge = (pts, bottom = H) => {
  let d = `M${pts[0][0]},${bottom} L${pts[0][0]},${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    const mx = (x0 + x1) / 2;
    d += ` Q${x0 + (mx - x0) * 0.9},${y0} ${mx},${(y0 + y1) / 2} T${x1},${y1}`;
  }
  return `${d} L${pts[pts.length - 1][0]},${bottom} Z`;
};

const FAR = ridge([[0, 560], [120, 520], [260, 470], [380, 500], [520, 455], [640, 500], [760, 520], [900, 470], [1040, 430], [1180, 470], [1300, 450], [1440, 500], [1600, 480]]);
const MID = ridge([[0, 700], [160, 690], [300, 712], [470, 735], [620, 748], [800, 752], [980, 745], [1120, 728], [1260, 705], [1420, 712], [1600, 695]], 1400);
// the cliff the waterfall pours from (left)
const CLIFF = "M0,1000 L0,250 C60,240 130,262 190,270 C250,278 300,300 342,312 C352,380 350,520 360,640 C372,760 420,860 470,1000 Z";
const CLIFF_LIGHT = "M300,300 C330,305 342,312 342,312 C352,380 350,520 360,640 C364,690 376,740 392,786";

// the Flower of Life (19 circles), for the light in the mist
const FOL = (() => {
  const r = 1;
  const c = [[0, 0]];
  for (let ring = 1; ring <= 2; ring++) {
    for (let k = 0; k < 6 * ring; k++) {
      const side = Math.floor(k / ring);
      const step = k % ring;
      const a0 = (side * Math.PI) / 3;
      const a1 = ((side + 1) * Math.PI) / 3;
      const x = ring * r * Math.cos(a0) + step * r * (Math.cos(a1) - Math.cos(a0));
      const y = ring * r * Math.sin(a0) + step * r * (Math.sin(a1) - Math.sin(a0));
      c.push([x, y]);
    }
  }
  return c;
})();

const Fern = ({ x, y, s = 1, flip, color = "#16241c" }) => (
  <g transform={`translate(${x},${y}) scale(${flip ? -s : s},${s})`} fill={color}>
    <path d="M0,0 C-10,-60 -4,-140 30,-210 C18,-140 16,-70 8,0 Z" />
    {Array.from({ length: 9 }, (_, i) => {
      const t = i / 9;
      const px = 6 + t * 18;
      const py = -20 - t * 175;
      const len = 46 - t * 30;
      return <path key={i} d={`M${px},${py} C${px + len * 0.5},${py - 14} ${px + len},${py - 6} ${px + len * 1.1},${py + 6} C${px + len * 0.6},${py + 2} ${px + len * 0.3},${py + 4} ${px},${py + 6} Z`} />;
    })}
    {Array.from({ length: 8 }, (_, i) => {
      const t = i / 8;
      const px = 4 + t * 16;
      const py = -30 - t * 160;
      const len = 40 - t * 26;
      return <path key={`l${i}`} d={`M${px},${py} C${px - len * 0.5},${py - 14} ${px - len},${py - 4} ${px - len * 1.05},${py + 8} C${px - len * 0.6},${py + 3} ${px - len * 0.3},${py + 5} ${px},${py + 6} Z`} />;
    })}
  </g>
);

const Palm = ({ x, y, s = 1, color = "#121d1a" }) => (
  <g transform={`translate(${x},${y}) scale(${s})`} fill={color}>
    <path d="M-6,0 C-2,-120 4,-240 18,-330 L26,-328 C14,-240 10,-120 8,0 Z" />
    {[-150, -115, -80, -40, -5, 30, 70, 110, 150].map((a, i) => (
      <path key={i} transform={`translate(22,-330) rotate(${a})`} d="M0,0 C40,-14 100,-10 150,22 C100,4 50,8 0,10 Z" />
    ))}
  </g>
);

const Mushroom = ({ x, y, s = 1, cap = "#f3d28b" }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <ellipse cx="0" cy="-26" rx="40" ry="24" fill={cap} opacity="0.18" className="ww-glow" />
    <path d="M-5,0 C-4,-10 -3,-20 -2,-26 L3,-26 C4,-20 5,-10 6,0 Z" fill="#e9dcc6" opacity="0.85" />
    <path d="M-20,-24 C-18,-40 18,-40 20,-24 C10,-20 -10,-20 -20,-24 Z" fill={cap} />
    <circle cx="-7" cy="-30" r="2" fill="#fff6e4" opacity="0.8" />
    <circle cx="6" cy="-33" r="1.6" fill="#fff6e4" opacity="0.8" />
  </g>
);

const Sprout = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`} fill="none" stroke="#7fb08a" strokeWidth="2.2" strokeLinecap="round">
    <path d="M0,0 C0,-14 1,-26 0,-36" />
    <path d="M0,-28 C-10,-36 -20,-34 -24,-26 C-16,-22 -6,-24 0,-28 Z" fill="#5c8f6a" stroke="none" />
    <path d="M0,-34 C8,-44 20,-44 24,-36 C16,-31 6,-31 0,-34 Z" fill="#6ea37b" stroke="none" />
  </g>
);

const Colibri = () => (
  <g fill="#1d2440">
    <path d="M-38,-2 L-12,0" stroke="#1d2440" strokeWidth="2" />
    <path d="M-12,0 C-8,-8 4,-9 9,-3 C15,3 18,10 30,16 C20,16 10,12 2,8 C-6,6 -12,4 -12,0 Z" />
    <path d="M30,16 L44,22 L34,24 Z" />
    <g className="ww-wing">
      <path d="M2,-4 C10,-30 30,-44 52,-50 C42,-30 24,-14 8,-2 Z" fill="#3a4370" opacity="0.85" />
    </g>
    <circle cx="-6" cy="-3" r="1.4" fill="#f6efe3" />
  </g>
);

const Dragonfly = () => (
  <g>
    <g className="ww-wing-fast" fill="#dff3f6" opacity="0.55">
      <ellipse cx="-14" cy="-4" rx="16" ry="4" transform="rotate(-12)" />
      <ellipse cx="14" cy="-4" rx="16" ry="4" transform="rotate(12)" />
      <ellipse cx="-12" cy="4" rx="13" ry="3.5" transform="rotate(14)" />
      <ellipse cx="12" cy="4" rx="13" ry="3.5" transform="rotate(-14)" />
    </g>
    <path d="M0,-8 L1.4,30 L-1.4,30 Z" fill="#2c6f7a" />
    <circle cx="0" cy="-8" r="3" fill="#2c6f7a" />
  </g>
);

const Hawk = () => (
  <path
    d="M0,0 C-14,-8 -36,-10 -62,-2 C-48,-2 -40,2 -34,6 C-26,3 -18,4 -12,8 C-8,12 -4,14 0,22 C4,14 8,12 12,8 C18,4 26,3 34,6 C40,2 48,-2 62,-2 C36,-10 14,-8 0,0 Z"
    fill="#1b1f3a"
    opacity="0.85"
  />
);

const Bear = () => (
  <path
    d="M0,0 C2,-6 8,-9 13,-8 C16,-13 26,-17 38,-16 C52,-15 62,-11 68,-4 C72,0 72,6 70,10 L70,18 L65,18 L64,11 C60,13 54,13 50,12 L49,18 L44,18 L44,12 C36,13 28,12 22,10 L21,18 L16,18 L16,9 C12,7 8,5 5,4 C2,4 0,2 0,0 Z"
    fill="#26254d"
  />
);

const OM_PATH =
  "M4.2 9.6 C5 7.9 7.4 7.6 8.6 8.9 C9.8 10.2 9 12.2 7.1 12.4 C9.6 12.2 11.2 14.2 10.4 16.3 C9.5 18.6 6 19 4.4 17.1 M7.4 12.4 C9.6 12.1 11.7 11.8 13.2 12.9 C14.6 13.9 14.6 16.6 15.8 17.9 C17.3 19.6 20.4 18.6 20.2 15.8 C20 13.7 18 13.2 16.6 14 M13.5 9.6 C15.4 8.9 17.6 9.4 19.4 10.8 M14.2 5.6 C15.4 6.6 17.6 6.5 18.6 5.2";

const STARS = Array.from({ length: 46 }, (_, i) => {
  const r = (n) => {
    const x = Math.sin(i * 127.1 + n * 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  return { x: r(1) * W, y: r(2) * 330, s: 0.6 + r(3) * 1.6, d: r(4) * 6, k: 3 + r(5) * 4 };
});

// one painted layer, moved as a whole by the parallax
const Layer = ({ depth, children, layerRef }) => (
  <svg ref={layerRef} data-depth={depth} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" className="absolute inset-0 h-full w-full" style={{ willChange: "transform", overflow: "visible" }} aria-hidden>
    {children}
  </svg>
);

export const WaterfallWorld = ({ mood = 0.35 }) => {
  const rootRef = useRef(null);
  const layers = useRef([]);
  const dawnRef = useRef(null);
  const starsRef = useRef(null);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let max = 1;
    const measure = () => {
      max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    };
    const apply = () => {
      raf = 0;
      const p = Math.min(1, Math.max(0, window.scrollY / max));
      const dawn = Math.min(1, mood + p * (1 - mood));
      if (dawnRef.current) dawnRef.current.style.opacity = String(0.15 + dawn * 0.85);
      if (starsRef.current) starsRef.current.style.opacity = String(1 - dawn * 0.85);
      if (reduce) return;
      const hpx = window.innerHeight;
      layers.current.forEach((el) => {
        if (!el) return;
        const d = parseFloat(el.dataset.depth);
        el.style.transform = `translate3d(0,${(-p * d * hpx * 0.12).toFixed(1)}px,0)`;
      });
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(apply);
    };
    measure();
    apply();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", measure);
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => (measure(), onScroll())) : null;
    ro?.observe(document.body);
    // offscreen tab: nothing to animate
    const onVis = () => rootRef.current?.classList.toggle("is-offscreen", document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", measure);
      document.removeEventListener("visibilitychange", onVis);
      ro?.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [mood]);

  const L = (i) => (el) => (layers.current[i] = el);

  return (
    <div ref={rootRef} aria-hidden className="waterfall-world pointer-events-none fixed inset-0 z-0 overflow-hidden" style={{ height: "max(100lvh, 100vh)" }}>
      {/* the sky: night above, dawn rising at the horizon */}
      <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, #0b1026 0%, #1b1f4d 26%, #3b3478 46%, #6b4f9c 58%, #b07ab0 68%, #e2a5b4 75%, #f3d28b 82%, #f6efe3 86%)" }} />
      <div ref={dawnRef} className="absolute inset-0" style={{ background: "radial-gradient(ellipse 60% 38% at 58% 84%, rgba(255,240,200,0.9) 0%, rgba(243,210,139,0.55) 30%, rgba(217,160,184,0.25) 60%, transparent 80%)", opacity: 0.4 }} />
      <div ref={starsRef} className="absolute inset-0">
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" className="h-full w-full">
          {STARS.map((s, i) => (
            <circle key={i} cx={s.x} cy={s.y} r={s.s} fill="#fff8ea" className="ww-twinkle" style={{ animationDelay: `${-s.d}s`, animationDuration: `${s.k}s` }} />
          ))}
        </svg>
      </div>

      <Layer depth={0.15} layerRef={L(0)}>
        <path d={FAR} fill="url(#ww-far)" />
        <path d={FAR.replace(/ L1600,1000 Z$/, "").replace(/^M0,1000 L/, "M")} fill="none" stroke="#f8e6bd" strokeOpacity="0.28" strokeWidth="2" />
        {/* the bear, walking the far ridge */}
        <g transform="translate(1080,423) scale(0.9)">
          <Bear />
        </g>
        {/* the first light, rising behind the sea */}
        <ellipse cx="900" cy="575" rx="620" ry="190" fill="url(#ww-sun)" />
        {/* the ocean at the horizon, gold light on it */}
        <rect x="0" y="560" width={W} height="840" fill="url(#ww-sea)" />
        <g className="ww-shimmer" stroke="#fff3d2" strokeWidth="1.6" strokeLinecap="round" opacity="0.75">
          {[580, 592, 606, 622, 640].map((y, i) => (
            <path key={y} d={`M${760 + i * 14},${y} L${1060 - i * 10},${y}`} strokeDasharray={`${18 - i * 2} ${14 + i * 4}`} />
          ))}
        </g>
        <defs>
          <radialGradient id="ww-sun">
            <stop offset="0" stopColor="#fff6dc" stopOpacity="0.95" />
            <stop offset="0.3" stopColor="#f3d28b" stopOpacity="0.6" />
            <stop offset="0.65" stopColor="#d9a0b8" stopOpacity="0.25" />
            <stop offset="1" stopColor="#d9a0b8" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="ww-sea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f2c7b4" />
            <stop offset="0.06" stopColor="#d9a0b8" />
            <stop offset="0.16" stopColor="#8f7bbd" />
            <stop offset="0.4" stopColor="#3f467c" />
            <stop offset="1" stopColor="#1b2448" />
          </linearGradient>
          <linearGradient id="ww-far" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#8a78c0" />
            <stop offset="1" stopColor="#5b5799" />
          </linearGradient>
        </defs>
      </Layer>

      <Layer depth={0.35} layerRef={L(1)}>
        <path d={MID} fill="url(#ww-mid)" />
        {/* the hawk, circling high */}
        <g transform="translate(1180,170)">
          <g className="ww-circle">
            <g transform="translate(70,0) scale(0.7)">
              <Hawk />
            </g>
          </g>
        </g>
        <defs>
          <linearGradient id="ww-mid" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#2b4a5a" />
            <stop offset="0.3" stopColor="#1d2f45" />
            <stop offset="1" stopColor="#111a30" />
          </linearGradient>
        </defs>
      </Layer>

      <Layer depth={0.6} layerRef={L(2)}>
        {/* the cliff and its waterfall */}
        <ellipse cx="350" cy="560" rx="90" ry="300" fill="url(#ww-mist)" opacity="0.35" />
        <path d={CLIFF} fill="url(#ww-cliff)" />
        <path d="M0,998 L470,998 L560,1400 L0,1400 Z" fill="#141a36" />
        <path d={CLIFF_LIGHT} fill="none" stroke="#f3d28b" strokeOpacity="0.25" strokeWidth="3" />
        <clipPath id="ww-fall-clip">
          <path d="M318,306 C332,306 346,310 352,316 C356,420 360,560 372,680 C380,740 392,780 404,812 L322,812 C318,760 316,700 316,640 C314,520 314,400 318,306 Z" />
        </clipPath>
        <path d="M318,306 C332,306 346,310 352,316 C356,420 360,560 372,680 C380,740 392,780 404,812 L322,812 C318,760 316,700 316,640 C314,520 314,400 318,306 Z" fill="url(#ww-water)" />
        <g clipPath="url(#ww-fall-clip)">
          <g className="ww-fall" stroke="#ffffff" strokeLinecap="round" opacity="0.5">
            {Array.from({ length: 22 }, (_, i) => (
              <path key={i} d={`M${318 + (i * 37) % 80},${(i * 53) % 500} l${2 + (i % 3)},${60 + (i * 17) % 90}`} strokeWidth={0.8 + (i % 3) * 0.6} />
            ))}
            {Array.from({ length: 22 }, (_, i) => (
              <path key={`b${i}`} d={`M${318 + (i * 37) % 80},${500 + ((i * 53) % 500)} l${2 + (i % 3)},${60 + (i * 17) % 90}`} strokeWidth={0.8 + (i % 3) * 0.6} />
            ))}
          </g>
        </g>
        {/* the mist at its foot, catching the light: the Flower of Life and Om in it */}
        <g transform="translate(372,800)">
          <ellipse rx="190" ry="70" fill="url(#ww-mist)" className="ww-mist" />
          <ellipse cx="60" cy="-30" rx="140" ry="54" fill="url(#ww-mist)" className="ww-mist ww-mist-2" />
          <g className="ww-fol" opacity="0.32">
            <g transform="scale(26)" fill="none" stroke="#fff3d2" strokeWidth="0.03">
              {FOL.map(([x, y], i) => (
                <circle key={i} cx={x} cy={y} r="1" />
              ))}
              <circle r="3" />
            </g>
          </g>
          <g transform="translate(150,-110) scale(2.4)" fill="none" stroke="#fff3d2" strokeWidth="0.9" strokeLinecap="round">
            <g className="ww-om">
              <path d={OM_PATH} />
              <circle cx="16.4" cy="3.3" r="0.65" fill="#fff3d2" stroke="none" />
            </g>
          </g>
        </g>
        <defs>
          <linearGradient id="ww-cliff" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#232c55" />
            <stop offset="1" stopColor="#141a36" />
          </linearGradient>
          <linearGradient id="ww-water" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#c9d6ff" stopOpacity="0.45" />
            <stop offset="0.5" stopColor="#a9bbf0" stopOpacity="0.5" />
            <stop offset="1" stopColor="#f4f1ff" stopOpacity="0.8" />
          </linearGradient>
          <radialGradient id="ww-mist">
            <stop offset="0" stopColor="#ffffff" stopOpacity="0.75" />
            <stop offset="0.5" stopColor="#e9e2ff" stopOpacity="0.3" />
            <stop offset="1" stopColor="#e9e2ff" stopOpacity="0" />
          </radialGradient>
        </defs>
      </Layer>

      <Layer depth={1} layerRef={L(3)}>
        {/* the jungle (right) */}
        <Palm x={1380} y={1000} s={1.25} />
        <Palm x={1500} y={1000} s={1} color="#0f1816" />
        <Palm x={1250} y={1010} s={0.85} color="#17231f" />
        <path d="M1100,1000 C1150,900 1260,860 1600,820 L1600,1400 L1100,1400 Z" fill="#0f1a17" />
        <Fern x={1160} y={1000} s={0.9} />
        <Fern x={1560} y={1000} s={1.1} flip />
        {/* the colibri at a flower */}
        <g transform="translate(1210,720)">
          <path d="M0,0 C6,-20 22,-26 30,-14 C24,-4 10,0 0,0 Z" fill="#d9a0b8" />
          <path d="M0,0 C-4,30 -2,90 4,160" stroke="#1b2a1f" strokeWidth="3" fill="none" />
          <g transform="translate(-58,-24)">
            <g className="ww-hover">
              <Colibri />
            </g>
          </g>
        </g>
        {/* left edge: ferns, mushrooms, sprouts */}
        <Fern x={60} y={1000} s={1} flip color="#101b16" />
        <Fern x={190} y={1000} s={0.75} color="#13201a" />
        <Mushroom x={250} y={985} s={1.2} />
        <Mushroom x={290} y={990} s={0.8} cap="#d9a0b8" />
        <Mushroom x={1330} y={980} s={1} cap="#8a6ad8" />
        <Sprout x={330} y={990} s={1.1} />
        <Sprout x={1080} y={995} s={0.9} />
        {/* dragonflies */}
        <g transform="translate(520,860)">
          <g className="ww-dart">
            <Dragonfly />
          </g>
        </g>
        <g transform="translate(1040,880) scale(0.8)">
          <g className="ww-dart ww-dart-2">
            <Dragonfly />
          </g>
        </g>
      </Layer>
      {/* a soft painterly grain and a dark foot for legibility */}
      <div className="absolute inset-0 opacity-[0.22]" style={{ backgroundImage: "url(/diego-grain.webp)", backgroundSize: "200px" }} />
      <div className="absolute inset-0" style={{ background: "radial-gradient(ellipse 50% 60% at 50% 42%, rgba(5,7,13,0.32), transparent 70%), linear-gradient(180deg, rgba(5,7,13,0.3), rgba(5,7,13,0) 30%, rgba(5,7,13,0) 70%, rgba(5,7,13,0.55))" }} />
    </div>
  );
};

export default WaterfallWorld;
