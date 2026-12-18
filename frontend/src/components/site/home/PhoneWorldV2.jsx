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
// halo of cloud curls (SVG, drawn in with the hero), the summit glow, the aurora's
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
const easeIO = (x) => 0.5 - 0.5 * Math.cos(Math.PI * x);
// the static clouds settle to their places over the first part of the descent
const PART = 0.55;
// Burnell's parting clouds (his WorldHome.jsx, in his 941-wide canvas units,
// scaled to ours): each parts to its side by (300 + 650 * tier) and rises by
// (250 + 650 * tier) as the camera comes down from the hero to the landing,
// the parting over the first 90% of that
const B = WW / 941;
const PART_RANGE = 0.9;
// the long low banks span the view: each is drawn as two halves, split at the
// middle of the view at the opening, the left half parting left, the right
// half right (every cloud parts to the side it is on)
const SPLIT = (s) => !!(s.part && s.hero && s.key.startsWith("cloud-bank"));
const splitAt = (s) => clamp01((WW / 2 - s.hero.x) / (s.w * s.hero.s));
// a soft cut (not a straight edge): each half thins out across the middle
const SPLIT_FEATHER = 9; // % of the bank's width, each side of the split
const halfMask = (s, half) => {
  const m = splitAt(s) * 100;
  const a = (m - SPLIT_FEATHER).toFixed(1);
  const b = (m + SPLIT_FEATHER).toFixed(1);
  const g = half === "L" ? `linear-gradient(to right, #000 ${a}%, transparent ${b}%)` : `linear-gradient(to right, transparent ${a}%, #000 ${b}%)`;
  return { WebkitMaskImage: g, maskImage: g };
};
// the frame closing in below the landing (world units, by the bottom)
const PALM_IN = 120; // world units each palm comes in from its edge by the bottom
const PALM_DOWN = 170; // ...and sinks
const PALM_GROW = 0.18; // ...and grows (of its size)
const PALM_EDGE = 24; // px: how far off screen each palm's cut outer edge always stays
const PLANTS_UP = 110;
// the story: how much the nearest layer grows over all the chapters (Burnell's .5)
const STORY_ZOOM = 0.5;
// the sky's life: stars that twinkle one by one, and a few shooting stars
const SPARKLES = (() => {
  let seed = 91;
  const r = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  return Array.from({ length: 22 }, () => ({ x: 40 + r() * 1000, y: -260 + r() * 900, s: 5 + r() * 7, d: 2.6 + r() * 4.2, o: -r() * 7 }));
})();
const SHOOTERS = [
  { x: 820, y: -180, dur: 13, delay: -4 },
  { x: 380, y: 60, dur: 19, delay: -12 },
  { x: 960, y: 260, dur: 27, delay: -20 },
];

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

// the fireflies: low, over the stream and the plants (world units, depth 1)
const FLIES = [
  [150, 1270, 12, -9, 0, 17], [300, 1420, -10, -10, -6, 21], [520, 1330, 12, -8, -11, 19], [760, 1460, -12, -7, -3, 23],
  [900, 1300, 10, -11, -9, 18], [640, 1560, -14, -8, -14, 22], [420, 1640, 9, -12, -16, 20], [220, 1600, 11, -8, -5, 24],
  [860, 1640, -9, -10, -12, 19], [700, 1200, 8, -9, -7, 21],
];

// the layer files a screen this wide will ask for (the same choice as below)
export const phoneLayerUrls = (W) => {
  const big = W * Math.min(window.devicePixelRatio || 1, 2) > 800;
  return [...new Set(V2.sprites.map((s) => `/world-m2/${s.key}-${big ? 1080 : 750}.webp`))];
};

export const PhoneWorldV2 = forwardRef(function PhoneWorldV2({ lay, load, onLoad }, ref) {
  const k = lay.stageW / WW; // px per unit
  // 1080-wide sprites where the screen is that sharp (DPR capped at 2), else 750
  const big = lay.W * Math.min(window.devicePixelRatio || 1, 2) > 800;
  const els = useRef({});
  const canvases = useRef({});
  const stars = useRef(null);
  if (!stars.current) stars.current = makeStars();
  const st = useRef({ tf: {}, offs: {}, dpr: 1, skyOn: true, cleared: false, geoOn: false, floor: -1, flies: -1 }).current;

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

  const place = (key, depth, yUnits, cam, tx, ty, h, sc = 1, left = 0, anchorBottom = false) => {
    const el = els.current[key];
    if (!el) return;
    let y = (yUnits - off(cam, depth)) * k;
    // the foreground's bottom edge is a hard cut in the art: never above the
    // screen's bottom (it hugs it once risen), and the story zooms about it
    const screenBottom = lay.H - lay.stageT;
    if (anchorBottom && h != null) y = Math.max(y, screenBottom - h * k * sc);
    if (st.zoom > 0) {
      // the story's zoom (Burnell's): each layer grows about the middle of
      // the stage (the plants about its bottom), the nearest the most
      const g = 1 + (depth / 1.35) * STORY_ZOOM * st.zoom;
      const ax = lay.stageW / 2;
      const ay = anchorBottom ? screenBottom : lay.stageH / 2;
      tx += (left + tx - ax) * (g - 1);
      y += (y - ay) * (g - 1);
      sc *= g;
    }
    // only when it moved: an unchanged write still costs the compositor a commit
    const tf = `translate3d(${tx.toFixed(1)}px,${(y + ty).toFixed(1)}px,0)${sc !== 1 ? ` scale(${sc.toFixed(3)})` : ""}`;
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
    frame({ cam, T, tx, ty, hero, zoom = 0 }) {
      st.zoom = zoom;
      const tilt = (d) => (REDUCE ? 0 : ((d - 0.12) / (1.35 - 0.12)));
      // the palms frame the world from the first frame: above the landing
      // they hold their place on screen (their painted tops are cut, so they
      // never ride down); below it, plain parallax
      const one = (s, key, dir) => {
        let dx = 0;
        let c = cam;
        if ((s.layer.startsWith("cloud") || s.part) && !REDUCE) dx = Math.sin(T * 0.05 + s.depth * 9) * 14 * k; // drift
        let y = s.y;
        let sc = 1;
        if (s.part) {
          // in stage space, as Burnell's: from its opening place, to its side and up
          const q = REDUCE ? 1.2 : (cam - M2.HERO) / (C0 - M2.HERO);
          const e = easeIO(clamp01(q / PART_RANGE));
          const sx = s.hero.x + dir * (300 + 650 * s.part.tier) * B * e;
          const sy = s.hero.y - off(M2.HERO, s.depth) - Math.max(0, q) * (250 + 650 * s.part.tier) * B;
          dx += (sx - s.x) * k;
          y = sy + off(cam, s.depth);
          sc = s.hero.s;
        } else if (s.hero) {
          // the static clouds: in their opening places at the hero camera,
          // settling to their own as the camera comes down
          const p = REDUCE ? 1 : easeIO(seg(cam, M2.HERO, M2.HERO + (C0 - 60 - M2.HERO) * PART));
          dx += (s.hero.x + (s.x - s.hero.x) * p - s.x) * k;
          y = s.hero.y + (s.y - s.hero.y) * p;
          sc = s.hero.s + (1 - s.hero.s) * p;
        }
        if (s.layer === "palms") {
          // the palms frame you all the way down: from the first scroll they
          // slowly grow, sink and come further into frame from their edges
          // (each grows about its outer top corner), never riding up
          c = C0;
          if (!REDUCE) {
            const u = seg(cam, M2.HERO, M2.BOTTOM);
            const e = 1 - (1 - u) * (1 - u); // under way from the first scroll
            const left = s.x < WW / 2;
            sc = 1 + PALM_GROW * e;
            y += PALM_DOWN * e;
            dx += (left ? 1 : -1) * PALM_IN * e * k;
            if (!left) dx -= s.w * k * (sc - 1);
          }
        }
        // below the landing the plants rise further into view
        if (cam > C0 && !REDUCE && s.layer === "plants") y -= PLANTS_UP * easeIO(seg(cam, C0, M2.BOTTOM));
        let hx = tx * tilt(s.depth) + dx;
        if (s.layer === "palms") {
          // each palm's outer edge is a hard cut in the art: keep it off
          // screen, whatever the phone's width, the tilt or the drift in
          const x0 = lay.stageL + s.x * k;
          if (s.x < WW / 2) hx = Math.min(hx, -PALM_EDGE - x0);
          else hx = Math.max(hx, lay.W + PALM_EDGE - (x0 + s.w * k * sc));
        }
        place(key, s.depth, y, c, hx, ty * tilt(s.depth), s.h, sc, s.x * k, s.layer === "plants");
      };
      for (const s of V2.sprites) {
        if (SPLIT(s)) {
          // each half of a bank parts to its own side
          one(s, s.key + "L", -1);
          one(s, s.key + "R", 1);
        } else one(s, s.key, s.part ? s.part.dir : 0);
      }
      place("star", STAR_DEPTH, STAR.y, cam, tx * tilt(STAR_DEPTH), ty * tilt(STAR_DEPTH), null, 1, STAR.x * k);
      place("skyfx", STAR_DEPTH, 0, cam, tx * tilt(STAR_DEPTH), ty * tilt(STAR_DEPTH));
      place("summit", V2.summit.depth, V2.summit.y, cam, tx * tilt(V2.summit.depth), ty * tilt(V2.summit.depth), null, 1, V2.summit.x * k);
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

  // half: "L" / "R" for a bank split down the middle of the view (SPLIT)
  const sprite = (s, half) => (
    <div
      key={s.key + (half || "")}
      ref={(el) => (els.current[s.key + (half || "")] = el)}
      className={`world-layer m2-layer absolute m2-${s.layer}`}
      style={{ ...box(s.x, s.w, s.h), ...(half ? halfMask(s, half) : null) }}
    >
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
            <div ref={(el) => (els.current.skyfx = el)} aria-hidden className="m2-layer absolute" style={{ left: 0, top: 0 }}>
              {SPARKLES.map((p, j) => (
                <i key={j} className="m2-sparkle" style={{ left: p.x * k, top: p.y * k, width: p.s * k, height: p.s * k, animationDuration: `${p.d.toFixed(2)}s`, animationDelay: `${p.o.toFixed(2)}s` }} />
              ))}
              {SHOOTERS.map((p, j) => (
                <i key={`s${j}`} className="m2-shooter" style={{ left: p.x * k, top: p.y * k, width: 170 * k, animationDuration: `${p.dur}s`, animationDelay: `${p.delay}s` }} />
              ))}
            </div>
          )}
          {i === firstCloud && (
            <div ref={(el) => (els.current.star = el)} className="m2-layer m2-star absolute" style={{ left: STAR.x * k, top: 0 }}>
              <i className="m2-star-glow" style={{ width: 520 * k, height: 520 * k }} />
              <i className="m2-star-rays" style={{ width: 360 * k, height: 360 * k }} />
              <i className="m2-star-core" style={{ width: 46 * k, height: 46 * k }} />
            </div>
          )}
          {SPLIT(s) ? (
            <>
              {sprite(s, "L")}
              {sprite(s, "R")}
            </>
          ) : (
            sprite(s)
          )}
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
