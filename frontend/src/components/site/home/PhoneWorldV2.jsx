// Diego's phone world, v2 (docs/MOBILE_WORLD_V2.md): a visionary night world
// on Burnell's parallax engine. The camera starts high in the night sky,
// where the hero lives, and descends past the North Star, the mountain and
// the lake, down the stream into the plants. Desktop keeps WORLD (site.js).
//
// World units: 1080 wide (the 9:16 stage's width), y down from the top of
// the approved master. scripts/process_mobile_world_v2.py writes every
// sprite's place, size and depth to worldMobileV2.json. A layer of depth d
// sits at screen y = (y - off) * k with off = C0 + (cam - C0) * d, so at the
// landing camera C0 every layer lines up into the master's framing and the
// North Star is at (0.5, 0.2435) of the stage, where the transition lands.
//
// The painted layers are WebPs; the rest is code, drawn by the same frame
// loop (transform and opacity writes only): the stars (a canvas, three
// depths, crisp at any DPR), the North Star (glow, rays, pulse) and its
// sacred geometry (SVG, drawn in with the hero), the summit glow, the aurora's
// shimmer, the waterfalls' flow and mist, the fireflies, the sway of the
// plants and palms. prefers-reduced-motion: all of it still.
import { Fragment, forwardRef, useImperativeHandle, useLayoutEffect, useRef } from "react";
import V2 from "@/data/worldMobileV2.json";

export const M2 = {
  data: V2,
  C0: V2.camera.landing,
  HERO: V2.camera.hero,
  BOTTOM: V2.camera.bottom,
  count: V2.sprites.length,
};

const REDUCE = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const WW = V2.world.w;
const C0 = V2.camera.landing;
const STAR = V2.star;
const STAR_DEPTH = 0.12; // the sky's
const off = (cam, d) => C0 + (cam - C0) * d;
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const seg = (p, a, b) => clamp01((p - a) / (b - a));

// seeded random (the same sky every visit)
const rng = (seed) => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

// the code stars: three depths; each band covers the sky from the hero
// camera down to the ridges, kept off the North Star's heart
const STAR_LAYERS = [
  { depth: 0.1, n: 120, r: [0.45, 0.9], a: [0.35, 0.75] },
  { depth: 0.18, n: 70, r: [0.6, 1.15], a: [0.45, 0.9] },
  { depth: 0.26, n: 34, r: [0.8, 1.5], a: [0.6, 1] },
];
export const STAR_BANDS = STAR_LAYERS.map((Ls) => ({
  depth: Ls.depth,
  y0: off(V2.camera.hero, Ls.depth) - 40,
  y1: off(C0, Ls.depth) + 980, // the ridges' line at the landing
}));
const makeStars = () => {
  const R = rng(20261214);
  const out = [];
  for (const [li, Ls] of STAR_LAYERS.entries()) {
    const { y0, y1 } = STAR_BANDS[li];
    for (let i = 0; i < Ls.n; i++) {
      const x = R() * WW;
      const y = y0 + R() * (y1 - y0);
      const dx = x - STAR.x;
      const dy = y - STAR.y;
      if (dx * dx + dy * dy < 120 * 120) continue;
      const big = R() > 0.93;
      out.push({
        li,
        g: out.length % 2, // two twinkle groups per depth
        x,
        y,
        d: Ls.depth,
        r: Ls.r[0] + R() * (Ls.r[1] - Ls.r[0]) + (big ? 0.6 : 0),
        a: Ls.a[0] + R() * (Ls.a[1] - Ls.a[0]),
        w: 0.6 + R() * 1.8, // twinkle speed
        p: R() * Math.PI * 2,
        warm: R() > 0.8, // a few starlight-gold, the rest moonlight white-blue
        big,
      });
    }
  }
  return out;
};

// Diego's North Star mark, as fine gold sacred geometry (utils/markSvg.js's
// rings, rays and points), centred on the star, ~300 units across
const geoPaths = (() => {
  const P = (r, a) => [r * Math.sin(a), -r * Math.cos(a)];
  const f = (v) => v.toFixed(1);
  const lines = [];
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    const long = i % 4 === 0;
    const mid = i % 2 === 0;
    const [x0, y0] = P(long ? 70 : mid ? 96 : 112, a);
    const [x1, y1] = P(long ? 300 : mid ? 214 : 176, a);
    lines.push({ d: `M${f(x0)} ${f(y0)}L${f(x1)} ${f(y1)}`, o: long ? 0.8 : mid ? 0.5 : 0.32 });
  }
  // the eight-point star's outline (four long points, four short)
  let star = "";
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const r = i % 2 ? 30 : i % 4 === 0 ? 204 : 126;
    const [x, y] = P(r, a);
    star += `${i ? "L" : "M"}${f(x)} ${f(y)}`;
  }
  star += "Z";
  // seed of life: six petals round the heart, then twelve on a wider ring
  const petals = [];
  for (let i = 0; i < 6; i++) {
    const [x, y] = P(58, (i / 6) * Math.PI * 2);
    petals.push({ cx: x, cy: y, r: 58 });
  }
  const lotus = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const [x0, y0] = P(124, a - Math.PI / 12);
    const [x1, y1] = P(124, a + Math.PI / 12);
    const [cx, cy] = P(206, a);
    lotus.push(`M${f(x0)} ${f(y0)}Q${f(cx)} ${f(cy)} ${f(x1)} ${f(y1)}`);
  }
  return { lines, star, petals, lotus: lotus.join("") };
})();

const SW = 2.2; // the stage shows the geometry at ~0.45 scale: lines ~1px
// Two SVGs, each turned as a whole by its own box (a composited transform: the
// lines are drawn once, never repainted while they turn): the rings and petals
// one way, the star and its rays the other.
const GEO_DEFS = (id) => (
  <defs>
    <radialGradient id={id} cx="0" cy="0" r="320" gradientUnits="userSpaceOnUse">
      <stop offset="0" stopColor="#fff6e2" />
      <stop offset="0.5" stopColor="#f3d28b" />
      <stop offset="1" stopColor="#c99a4e" />
    </radialGradient>
  </defs>
);
const SacredGeometry = () => (
  <>
    <div className="m2-geo-part m2-geo-spin">
      <svg viewBox="-320 -320 640 640" className="m2-geo-svg" aria-hidden>
        {GEO_DEFS("m2-gold-a")}
        <g fill="none" stroke="url(#m2-gold-a)" strokeLinecap="round">
          <circle className="m2-draw" pathLength="1" r="292" strokeWidth={1.1 * SW} opacity="0.75" />
          <circle className="m2-fade" r="280" strokeWidth={0.6 * SW} opacity="0.45" strokeDasharray="2 7" />
          <circle className="m2-draw" pathLength="1" r="232" strokeWidth={0.7 * SW} opacity="0.5" />
          <path className="m2-draw" pathLength="1" d={geoPaths.lotus} strokeWidth={0.8 * SW} opacity="0.62" />
          <circle className="m2-draw" pathLength="1" r="124" strokeWidth={0.8 * SW} opacity="0.6" />
          {geoPaths.petals.map((p, i) => (
            <circle key={i} className="m2-draw" pathLength="1" cx={p.cx} cy={p.cy} r={p.r} strokeWidth={0.6 * SW} opacity="0.42" />
          ))}
        </g>
      </svg>
    </div>
    <div className="m2-geo-part m2-geo-spin-r">
      <svg viewBox="-320 -320 640 640" className="m2-geo-svg" aria-hidden>
        {GEO_DEFS("m2-gold-b")}
        <g fill="none" stroke="url(#m2-gold-b)" strokeLinecap="round">
          <path className="m2-draw" pathLength="1" d={geoPaths.star} strokeWidth={0.8 * SW} opacity="0.6" />
          {geoPaths.lines.map((l, i) => (
            <path key={i} className="m2-draw" pathLength="1" d={l.d} strokeWidth={0.7 * SW} opacity={l.o} />
          ))}
        </g>
      </svg>
    </div>
  </>
);

// the fireflies: low, over the stream and the plants (world units, depth 1)
const FLIES = [
  [150, 1270, 12, -9, 0, 17], [300, 1420, -10, -10, -6, 21], [520, 1330, 12, -8, -11, 19], [760, 1460, -12, -7, -3, 23],
  [900, 1300, 10, -11, -9, 18], [640, 1560, -14, -8, -14, 22], [420, 1640, 9, -12, -16, 20], [220, 1600, 11, -8, -5, 24],
  [860, 1640, -9, -10, -12, 19], [700, 1200, 8, -9, -7, 21],
];

export const PhoneWorldV2 = forwardRef(function PhoneWorldV2({ lay, load, onLoad }, ref) {
  const k = lay.stageW / WW; // px per unit
  // 1080-wide sprites where the screen is that sharp (DPR capped at 2), else 750
  const big = lay.W * Math.min(window.devicePixelRatio || 1, 2) > 800;
  const els = useRef({});
  const canvases = useRef({});
  const stars = useRef(null);
  if (!stars.current) stars.current = makeStars();
  const st = useRef({ tf: {}, offs: {}, dpr: 1, skyOn: true, cleared: false, geoOn: false, palms: -1, floor: -1, flies: -1 }).current;

  // the stars: drawn once per layout into six canvases (three depths, two
  // twinkle groups), which then only move and fade (composited: no per-frame
  // drawing). DPR capped at 2, so they stay crisp.
  useLayoutEffect(() => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    STAR_BANDS.forEach((band, li) => {
      for (let g = 0; g < 2; g++) {
        const c = canvases.current[`stars${li}${g}`];
        if (!c) continue;
        c.width = Math.round(WW * k * dpr);
        c.height = Math.round((band.y1 - band.y0) * k * dpr);
        const ctx = c.getContext("2d");
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        for (const s of stars.current) {
          if (s.li !== li || s.g !== g) continue;
          const sx = s.x * k;
          const sy = (s.y - band.y0) * k;
          const r = Math.max(0.5, s.r * Math.max(0.75, k * 1.6));
          ctx.globalAlpha = s.a;
          ctx.fillStyle = s.warm ? "#ffe7b8" : "#e8efff";
          ctx.beginPath();
          ctx.arc(sx, sy, r, 0, Math.PI * 2);
          ctx.fill();
          if (s.big) {
            // a faint cross of light on the brightest
            ctx.globalAlpha = s.a * 0.35;
            ctx.fillRect(sx - r * 4, sy - 0.25, r * 8, 0.5);
            ctx.fillRect(sx - 0.25, sy - r * 4, 0.5, r * 8);
          }
        }
      }
    });
  }, [k]);

  const place = (key, depth, yUnits, cam, tx, ty, h) => {
    const el = els.current[key];
    if (!el) return;
    const y = (yUnits - off(cam, depth)) * k;
    // only when it moved: an unchanged write still costs the compositor a commit
    const tf = `translate3d(${tx.toFixed(1)}px,${(y + ty).toFixed(1)}px,0)`;
    if (st.tf[key] !== tf) {
      st.tf[key] = tf;
      el.style.transform = tf;
    }
    if (h != null) {
      const top = lay.stageT + y;
      const away = top > lay.H * 1.1 || top + h * k < -lay.H * 0.1;
      if (st.offs[key] !== away) {
        st.offs[key] = away;
        el.classList.toggle("is-offscreen", away);
        el.style.visibility = away ? "hidden" : "";
      }
    }
  };

  useImperativeHandle(ref, () => ({
    // cam: world units; T: seconds; tx, ty: the tilt (px, nearest layer); hero: geometry on
    frame({ cam, T, tx, ty, hero }) {
      const tilt = (d) => (REDUCE ? 0 : ((d - 0.12) / (1.35 - 0.12)));
      for (const s of V2.sprites) {
        let dx = 0;
        if (s.layer.startsWith("cloud") && !REDUCE) dx = Math.sin(T * 0.05 + s.depth * 9) * 14 * k; // drift
        place(s.key, s.depth, s.y, cam, tx * tilt(s.depth) + dx, ty * tilt(s.depth), s.h);
      }
      // the palms: their painted tops are cut, so they fade as the camera climbs
      const po = Math.round(seg(cam, C0 - 460, C0 - 140) * 100) / 100;
      if (po !== st.palms) {
        st.palms = po;
        for (const key of ["palms", "palms-2"]) if (els.current[key]) els.current[key].style.opacity = String(po);
      }
      place("star", STAR_DEPTH, STAR.y, cam, tx * tilt(STAR_DEPTH), ty * tilt(STAR_DEPTH));
      place("summit", V2.summit.depth, V2.summit.y, cam, tx * tilt(V2.summit.depth), ty * tilt(V2.summit.depth));
      V2.falls.forEach((f, i) => place(`fall${i}`, f.depth, f.y0, cam, tx * tilt(f.depth), ty * tilt(f.depth)));
      place("flies", 1.0, 0, cam, tx * tilt(1), ty * tilt(1));
      if (hero !== st.geoOn) {
        st.geoOn = hero;
        els.current.star?.classList.toggle("geo-on", hero);
      }
      // the dark floor rises from the bottom of the screen near the end
      const fl = Math.round(seg(cam, M2.BOTTOM - 260, M2.BOTTOM) * 100) / 100;
      if (fl !== st.floor && els.current.floor) {
        st.floor = fl;
        els.current.floor.style.opacity = String(fl);
      }
      STAR_BANDS.forEach((band, li) => {
        for (let g = 0; g < 2; g++) place(`stars${li}${g}`, band.depth, band.y0, cam, tx * tilt(band.depth), ty * tilt(band.depth), band.y1 - band.y0);
      });
    },
  }));

  const srcOf = (s) => `/world-m2/${s.key}-${big ? 1080 : 750}.webp`;
  const box = (x, w, h) => ({ left: x * k, top: 0, width: w * k, height: h * k });
  const firstCloud = V2.sprites.findIndex((s) => s.layer.startsWith("cloud"));
  const summitIdx = V2.sprites.findIndex((s) => s.layer === "mountain");
  const lakeIdx = V2.sprites.findIndex((s) => s.layer === "lake");
  const streamIdx = V2.sprites.findIndex((s) => s.layer === "stream");

  const sprite = (s) => (
    <div key={s.key} ref={(el) => (els.current[s.key] = el)} className={`world-layer m2-layer absolute m2-${s.layer}`} style={box(s.x, s.w, s.h)}>
      {load && (
        <img
          src={srcOf(s)}
          alt=""
          draggable={false}
          decoding="async"
          onLoad={onLoad}
          onError={onLoad}
          className={`absolute inset-0 h-full w-full select-none ${s.layer === "aurora" ? "m2-shimmer" : ""} ${s.layer === "palms" ? (s.x < WW / 2 ? "m2-sway-l" : "m2-sway-r") : ""} ${s.layer === "plants" ? "m2-sway-p" : ""}`}
        />
      )}
    </div>
  );

  const fall = (f, i) => (
    <div key={`fall${i}`} ref={(el) => (els.current[`fall${i}`] = el)} className="m2-layer absolute" style={{ left: 0, top: 0, width: WW * k, height: 0 }}>
      <div className="m2-fall absolute" style={{ left: f.x0 * k, top: 0, width: (f.x1 - f.x0) * k, height: (f.y1 - f.y0) * k }}>
        <i className="m2-fall-flow" style={{ animationDuration: `${(1.2 + (i % 3) * 0.35).toFixed(2)}s` }} />
      </div>
      {f.mist && (
        <>
          <i className="m2-mist absolute" style={{ left: ((f.x0 + f.x1) / 2 - (f.x1 - f.x0) * 1.6) * k, top: ((f.y1 - f.y0) - 34) * k, width: (f.x1 - f.x0) * 3.2 * k, height: 70 * k }} />
          <i className="m2-mist m2-mist-2 absolute" style={{ left: ((f.x0 + f.x1) / 2 - (f.x1 - f.x0) * 1.1) * k, top: ((f.y1 - f.y0) - 52) * k, width: (f.x1 - f.x0) * 2.2 * k, height: 60 * k }} />
          {[0, 1, 2, 3, 4].map((j) => (
            <i
              key={j}
              className="m2-spray absolute"
              style={{ left: (f.x0 + ((f.x1 - f.x0) * (j + 0.5)) / 5) * k, top: ((f.y1 - f.y0) - 8) * k, animationDelay: `${(-j * 0.37).toFixed(2)}s`, "--sx": `${(j - 2) * 5}px` }}
            />
          ))}
        </>
      )}
    </div>
  );

  return (
    <div className="m2-world absolute" style={{ left: lay.stageL, top: lay.stageT, width: lay.stageW, height: lay.stageH, fontSize: `${k * 10}px` }}>
      {V2.sprites.map((s, i) => (
        <Fragment key={s.key}>
          {i === 1 &&
            STAR_BANDS.map((band, li) =>
              [0, 1].map((g) => (
                <canvas
                  key={`stars${li}${g}`}
                  ref={(el) => {
                    canvases.current[`stars${li}${g}`] = el;
                    els.current[`stars${li}${g}`] = el;
                  }}
                  aria-hidden
                  className={`m2-layer m2-stars m2-tw-${g ? "b" : "a"} absolute`}
                  style={{ left: 0, top: 0, width: WW * k, height: (band.y1 - band.y0) * k, animationDelay: `${-li * 1.7}s` }}
                />
              ))
            )}
          {i === firstCloud && (
            <div ref={(el) => (els.current.star = el)} className="m2-layer m2-star absolute" style={{ left: STAR.x * k, top: 0 }}>
              <div className="m2-geo" style={{ width: 640 * k, height: 640 * k }}>
                <SacredGeometry />
              </div>
              <i className="m2-star-glow" style={{ width: 520 * k, height: 520 * k }} />
              <i className="m2-star-rays" style={{ width: 360 * k, height: 360 * k }} />
              <i className="m2-star-core" style={{ width: 46 * k, height: 46 * k }} />
            </div>
          )}
          {sprite(s)}
          {i === summitIdx && (
            <div ref={(el) => (els.current.summit = el)} className="m2-layer absolute" style={{ left: V2.summit.x * k, top: 0 }}>
              <i className="m2-summit" style={{ width: 260 * k, height: 150 * k }} />
            </div>
          )}
          {i === summitIdx && V2.falls.map((f, j) => (f.depth === V2.sprites[summitIdx].depth ? fall(f, j) : null))}
          {i === lakeIdx && V2.falls.map((f, j) => (f.depth === V2.sprites[lakeIdx].depth ? fall(f, j) : null))}
          {i === streamIdx && !REDUCE && (
            <div ref={(el) => (els.current.flies = el)} className="m2-layer absolute" style={{ left: 0, top: 0, width: WW * k, height: 0 }}>
              {FLIES.map(([x, y, fx, fy, delay, dur], j) => (
                <span
                  key={j}
                  className="lw-firefly absolute"
                  style={{ left: x * k, top: y * k, marginLeft: "-0.275em", marginTop: "-0.275em", "--fx": `${fx}em`, "--fy": `${fy}em`, animationDelay: `${delay}s`, animationDuration: `${dur}s` }}
                />
              ))}
            </div>
          )}
        </Fragment>
      ))}
      <i ref={(el) => (els.current.floor = el)} className="m2-floor" style={{ left: -lay.stageL, width: lay.W, top: lay.H - lay.stageT - lay.H * 0.6, height: lay.H * 0.6 + 2 }} />
    </div>
  );
});


export default PhoneWorldV2;
