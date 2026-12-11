// The living world: few, slow things, each rendered INSIDE the layer it
// belongs to (so it moves exactly with that layer), all from
// world-map.json's living_elements and the masks. Transform and opacity
// only; glows are pre-rendered images crossfaded, never animated filters.
// Everything here is still for prefers-reduced-motion (index.css), and a
// layer's living things pause while that layer is off screen
// (.is-offscreen, toggled by DiegoWorld's frame loop).
//
// Units: inside a layer, 1em = 10 canvas px (the 1920-wide layer files);
// DiegoWorld sets each layer's font-size from its drawn width. Positions
// are % of the layer's cropped box.
import { WORLD } from "@/data/site";

const W1920 = 1920;
const layerOf = (key) => WORLD.layers.find((L) => L.key === key);

// a box in canvas px -> % of the layer's box
export const at = (key, x, y, w, h) => {
  const L = layerOf(key);
  const s = { left: `${(x / W1920) * 100}%`, top: `${((y - L.y) / L.h) * 100}%` };
  if (w != null) s.width = `${(w / W1920) * 100}%`;
  if (h != null) s.height = `${(h / L.h) * 100}%`;
  return s;
};

// Where each layer's living things are (canvas px rows): DiegoWorld hides
// a group entirely (not drawn, not composited) while its band is off screen.
export const LIVING_BAND = {
  sky: [180, 1220],
  mountains: [1300, 1700],
  lake: [1504, 1860],
  shore: [1600, 2120],
  clearing: [1960, 2460],
  trunk: [2220, 2620],
  foreground: [2249, 2878],
};

// ---------------------------------------------------------------- pieces
const Twinkle = ({ layer, x, y, size = 1.6, delay = 0, dur = 5, color = "255,246,228" }) => (
  <span
    className="lw-twinkle absolute"
    style={{
      ...at(layer, x, y),
      width: `${size}em`,
      height: `${size}em`,
      marginLeft: `${-size / 2}em`,
      marginTop: `${-size / 2}em`,
      background: `radial-gradient(circle, rgba(${color},0.95) 0%, rgba(${color},0.35) 22%, rgba(${color},0) 62%)`,
      animationDelay: `${delay}s`,
      animationDuration: `${dur}s`,
    }}
  />
);

const Firefly = ({ layer, x, y, fx, fy, delay, dur }) => (
  <span
    className="lw-firefly absolute"
    style={{ ...at(layer, x, y), "--fx": `${fx}em`, "--fy": `${fy}em`, animationDelay: `${delay}s`, animationDuration: `${dur}s` }}
  />
);

// a moth: two wings flapping (scaleX), wandering a small loop
const Moth = ({ layer, x, y, delay = 0, dur = 9, size = 2.2, flip }) => (
  <span className="lw-moth-path absolute" style={{ ...at(layer, x, y), animationDelay: `${delay}s`, animationDuration: `${dur}s` }}>
    <svg viewBox="-12 -8 24 16" className="lw-moth" style={{ width: `${size}em`, transform: flip ? "scaleX(-1)" : undefined }} aria-hidden>
      <g fill="#0c0f1c" opacity="0.85">
        <path d="M0 0 C-3 -6 -10 -7 -11 -2 C-11 2 -5 3 0 1 Z" />
        <path d="M0 0 C3 -6 10 -7 11 -2 C11 2 5 3 0 1 Z" />
        <path d="M0 1 C-2 3 -6 7 -8 5 C-7 3 -3 2 0 1 Z" />
        <path d="M0 1 C2 3 6 7 8 5 C7 3 3 2 0 1 Z" />
        <ellipse cx="0" cy="1" rx="0.9" ry="3.2" />
      </g>
    </svg>
  </span>
);

const Bird = ({ x = 0, y = 0, size = 1.4, flap = 0.5, delay = 0 }) => (
  <svg viewBox="-10 -5 20 10" className="lw-bird absolute" style={{ left: `${x}em`, top: `${y}em`, width: `${size}em`, animationDuration: `${flap}s`, animationDelay: `${delay}s` }} aria-hidden>
    <path d="M-9 -1 C-6 -4 -3 -3 0 1 C3 -3 6 -4 9 -1 C6 -2 3 -1 0 2.4 C-3 -1 -6 -2 -9 -1 Z" fill="#0a0d18" opacity="0.8" />
  </svg>
);

const Leaf = ({ x, delay, dur, size = 2.6, hue = 0 }) => (
  <span className="lw-leaf-fall absolute" style={{ left: `${x}%`, top: "-25%", animationDelay: `${delay}s`, animationDuration: `${dur}s` }}>
    <svg viewBox="-6 -10 12 20" className="lw-leaf-spin" style={{ width: `${size}em`, animationDelay: `${delay}s` }} aria-hidden>
      <path d="M0 -9 C5 -5 5 4 0 9 C-5 4 -5 -5 0 -9 Z" fill={hue ? "#5b4a2c" : "#2f4a33"} opacity="0.9" />
      <path d="M0 -8 L0 9" stroke="#1b2a1f" strokeWidth="0.6" />
    </svg>
  </span>
);

const Mist = ({ layer, x, y, w, src, dur = 60, delay = 0, op = 0.55, reverse }) => (
  <img
    src={src}
    alt=""
    aria-hidden
    className="lw-mist absolute max-w-none select-none"
    style={{ ...at(layer, x, y), width: `${w / 10}em`, opacity: op, animationDuration: `${dur}s`, animationDelay: `${delay}s`, animationDirection: reverse ? "alternate-reverse" : "alternate" }}
  />
);

// two pre-blurred glows: the bright one breathes over the soft one
const Glow = ({ g, delay, dur }) => (
  <span className="absolute" style={at(g.layer, g.x, g.y, g.w, g.h)}>
    <img src={`/diego-glow-${g.name}-soft.webp`} alt="" aria-hidden className="absolute inset-0 h-full w-full select-none" />
    <img
      src={`/diego-glow-${g.name}-bright.webp`}
      alt=""
      aria-hidden
      className="lw-breathe absolute inset-0 h-full w-full select-none"
      style={{ animationDelay: `${delay}s`, animationDuration: `${dur}s` }}
    />
  </span>
);
const GLOW_PHASE = { clearing: [0, 7.5], reishi: [-2.6, 9], lakeshrooms: [-4.9, 8] };

// ---------------------------------------------------------------- per layer
// `refs` collects the elements DiegoWorld drives every frame (the jaguar,
// the water canvases).
export function LivingFor({ layerKey, refs, load }) {
  if (!load) return null;
  switch (layerKey) {
    case "sky":
      return (
        <div className="lw-group absolute inset-0" data-living="sky">
          {/* the North Star's own soft halo, breathing (static gradient, opacity only) */}
          <span className="lw-star-halo absolute" style={{ ...at("sky", 961, 868), width: "14em", height: "14em", marginLeft: "-7em", marginTop: "-7em" }} />
          {WORLD.stars.filter((_, i) => i % 2 === 0).map((s, i) => (
            <Twinkle key={i} layer="sky" x={s.x} y={s.y} size={i % 3 === 0 ? 2.4 : 1.8} delay={-(i * 1.37) % 6} dur={4 + ((i * 0.83) % 3.5)} />
          ))}
          {/* an occasional shooting star across the high sky */}
          <span className="lw-shooting absolute" style={at("sky", 1180, 260)} />
          <span className="lw-shooting lw-shooting-2 absolute" style={at("sky", 520, 420)} />
          {/* birds crossing the far sky, rarely (every ~17s) */}
          <span className="lw-flock absolute" style={at("sky", 0, 760)}>
            <Bird x={0} y={0} size={1.5} flap={0.48} />
            <Bird x={-3.2} y={-1.4} size={1.2} flap={0.52} delay={-0.2} />
            <Bird x={-3.6} y={1.5} size={1.15} flap={0.45} delay={-0.1} />
          </span>
        </div>
      );
    case "clouds":
      return null; // the cloud layer itself drifts (its <img>, .lw-clouds-drift)
    case "mountains": {
      const w = WORLD.water.waterfall;
      return (
        <div className="lw-group absolute inset-0" data-living="mountains">
          {/* the waterfall: painted streaks flowing down inside its mask */}
          <canvas ref={(el) => (refs.current.waterfall = el)} className="absolute" style={at("mountains", w.x, w.y, w.w, w.h)} aria-hidden />
          {/* soft mist rising at its base */}
          <span className="lw-falls-mist absolute" style={{ ...at("mountains", 432, 1552), width: "16em", height: "7em", marginLeft: "-8em", marginTop: "-4.5em" }} />
          <span className="lw-falls-mist lw-falls-mist-2 absolute" style={{ ...at("mountains", 452, 1556), width: "12em", height: "5em", marginLeft: "-6em", marginTop: "-3.5em" }} />
          {/* mist between the mountains and the lake, uneven */}
          <Mist layer="mountains" x={1020} y={1440} w={900} src="/diego-mist-a.webp" dur={70} op={0.5} />
        </div>
      );
    }
    case "lake": {
      const w = WORLD.water.lake;
      return (
        <div className="lw-group absolute inset-0" data-living="lake">
          {/* the reflections' shimmer (same strength as the reveal's: a 0.001-uv sine) */}
          <canvas ref={(el) => (refs.current.lake = el)} className="absolute" style={at("lake", 0, w.y, W1920, 330)} aria-hidden />
          {/* the star's gold path glinting softly */}
          {[1580, 1660, 1750].map((y, i) => (
            <Twinkle key={y} layer="lake" x={950 + ((i * 37) % 30)} y={y} size={1.3} delay={-i * 0.9} dur={3.2 + (i % 3)} color="255,226,160" />
          ))}
        </div>
      );
    }
    case "shore": {
      const j = WORLD.jaguar;
      const g = WORLD.glows.find((x) => x.name === "lakeshrooms");
      return (
        <div className="lw-group absolute inset-0" data-living="shore">
          <Glow g={g} delay={GLOW_PHASE.lakeshrooms[0]} dur={GLOW_PHASE.lakeshrooms[1]} />
          {/* the jaguar steps out of the shadows (driven per frame: opacity,
              the dark copy under the bright one, a short slide) */}
          <span ref={(el) => (refs.current.jaguar = el)} className="absolute" style={{ ...at("shore", j.x, j.y, j.w, j.h), opacity: 0, willChange: "transform, opacity" }}>
            <img src={j.dark} alt="" aria-hidden className="absolute inset-0 h-full w-full select-none" />
            <img ref={(el) => (refs.current.jaguarBright = el)} src={j.src} alt="" aria-hidden className="absolute inset-0 h-full w-full select-none" style={{ opacity: 0 }} />
          </span>
          <Moth layer="shore" x={250} y={1740} delay={-2} dur={11} />
          <Moth layer="shore" x={160} y={1790} delay={-6} dur={13} size={1.8} flip />
          <Firefly layer="shore" x={420} y={1900} fx={14} fy={-8} delay={0} dur={19} />
          <Firefly layer="shore" x={1180} y={1870} fx={-12} fy={-10} delay={-7} dur={23} />
          <Firefly layer="shore" x={1700} y={1960} fx={-10} fy={-6} delay={-13} dur={21} />
          <Mist layer="shore" x={300} y={1890} w={1100} src="/diego-mist-c.webp" dur={76} delay={-12} op={0.32} />
        </div>
      );
    }
    case "clearing": {
      const w = WORLD.water.stream;
      const g = WORLD.glows.find((x) => x.name === "clearing");
      return (
        <div className="lw-group absolute inset-0" data-living="clearing">
          <canvas ref={(el) => (refs.current.stream = el)} className="absolute" style={at("clearing", w.x, w.y, w.w, w.h)} aria-hidden />
          {/* sparkles at the little cascades */}
          {[
            [985, 2060],
            [958, 2150],
            [902, 2218],
          ].map(([x, y], i) => (
            <Twinkle key={i} layer="clearing" x={x} y={y} size={1.5} delay={-i * 1.3} dur={2.6 + i * 0.7} color="236,240,255" />
          ))}
          <Glow g={g} delay={GLOW_PHASE.clearing[0]} dur={GLOW_PHASE.clearing[1]} />
          <Moth layer="clearing" x={1640} y={1990} delay={-1} dur={10} />
          <Moth layer="clearing" x={1760} y={2040} delay={-5} dur={12} size={1.9} flip />
          <Firefly layer="clearing" x={560} y={2140} fx={16} fy={-9} delay={-3} dur={22} />
          <Firefly layer="clearing" x={1300} y={2200} fx={-14} fy={-12} delay={-11} dur={18} />
          <Firefly layer="clearing" x={1500} y={2080} fx={9} fy={-14} delay={-16} dur={24} />
          <Mist layer="clearing" x={1100} y={2120} w={760} src="/diego-mist-b.webp" dur={64} delay={-20} op={0.28} reverse />
        </div>
      );
    }
    case "trunk": {
      const g = WORLD.glows.find((x) => x.name === "reishi");
      return (
        <div className="lw-group absolute inset-0" data-living="trunk">
          <Glow g={g} delay={GLOW_PHASE.reishi[0]} dur={GLOW_PHASE.reishi[1]} />
          <Moth layer="trunk" x={1450} y={2330} delay={-3} dur={12} size={2} />
          <Firefly layer="trunk" x={300} y={2470} fx={12} fy={-10} delay={-5} dur={20} />
          <Firefly layer="trunk" x={1100} y={2560} fx={-16} fy={-8} delay={-9} dur={25} />
          <Firefly layer="trunk" x={1720} y={2500} fx={-10} fy={-12} delay={-1} dur={21} />
        </div>
      );
    }
    case "foreground":
      return (
        <div className="lw-group absolute inset-0 overflow-visible" data-living="foreground">
          <Leaf x={22} delay={-4} dur={19} />
          <Leaf x={71} delay={-13} dur={27} size={2.2} hue={1} />
        </div>
      );
    default:
      return null;
  }
}

// ---------------------------------------------------------------- water
// Three small 2D canvases, drawn ~30 times a second only while their layer
// is on screen: the lake's shimmer (the reveal shader's exact formula, so
// the swap from the reveal is seamless), the stream's flowing shimmer and
// glints, and the waterfall's streaks.
const smooth = (a, b, x) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function streakTexture(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const x = c.getContext("2d");
  for (let i = 0; i < Math.round(w / 2.2); i++) {
    const sx = Math.random() * w;
    const len = h * (0.15 + Math.random() * 0.5);
    const sy = Math.random() * h;
    const g = x.createLinearGradient(0, sy, 0, sy + len);
    const warm = Math.random() < 0.45;
    const col = warm ? "255,226,160" : "226,236,255";
    const a = 0.12 + Math.random() * 0.4;
    g.addColorStop(0, `rgba(${col},0)`);
    g.addColorStop(0.5, `rgba(${col},${a})`);
    g.addColorStop(1, `rgba(${col},0)`);
    x.fillStyle = g;
    const lw = 0.6 + Math.random() * 1.8;
    // drawn twice (wrapping), so the scroll loops seamlessly
    x.fillRect(sx, sy, lw, len);
    x.fillRect(sx, sy - h, lw, len);
  }
  return c;
}

function glintTexture(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const x = c.getContext("2d");
  for (let i = 0; i < (w * h) / 900; i++) {
    const px = Math.random() * w;
    const py = Math.random() * h;
    const r = 1 + Math.random() * 3.5;
    const g = x.createRadialGradient(px, py, 0, px, py, r * 3);
    g.addColorStop(0, `rgba(236,242,255,${0.25 + Math.random() * 0.5})`);
    g.addColorStop(1, "rgba(236,242,255,0)");
    x.fillStyle = g;
    // stretched along the flow
    x.save();
    x.translate(px, py);
    x.scale(1, 2.2);
    x.translate(-px, -py);
    x.fillRect(px - r * 3, py - r * 3, r * 6, r * 6);
    x.restore();
  }
  return c;
}

const loadImg = (src) =>
  new Promise((res) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = () => res(null);
    i.src = src;
  });

export class WaterFX {
  constructor({ refs, layerImgs, phone }) {
    this.refs = refs;
    this.layerImgs = layerImgs; // key -> <img> (the drawn layers: their pixels shimmer)
    this.scale = phone ? 1080 / 1920 : 1;
    this.masks = {};
    this.last = 0;
    this.visible = { lake: true, stream: true, waterfall: true };
    this.ready = false;
    this.reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  async init() {
    const [wf, st] = await Promise.all([loadImg("/diego-mask-waterfall.png"), loadImg("/diego-mask-stream.png")]);
    this.masks = { waterfall: wf, stream: st };
    const s = this.scale;
    const W = WORLD.water;
    this.streaks = streakTexture(Math.round(W.waterfall.w * s), Math.round(W.waterfall.h * s));
    this.glints = glintTexture(Math.round(W.stream.w * s), Math.round(W.stream.h * s));
    this.ready = true;
  }

  frame(now) {
    if (!this.ready || this.reduce) return;
    if (now - this.last < 33) return;
    this.last = now;
    const T = now / 1000; // the same clock as the reveal shader's `time`
    const r = this.refs.current;
    const s = this.scale;
    // the canvases mount with the world (after init may have run): size each
    // one the first time it's drawn, or it draws stretched at 300x150
    const W = WORLD.water;
    const fit = (el, w, h) => {
      if (!el) return;
      const cw = Math.max(1, Math.round(w * s));
      const ch = Math.max(1, Math.round(h * s));
      if (el.width !== cw || el.height !== ch) {
        el.width = cw;
        el.height = ch;
      }
    };
    fit(r.lake, W1920, 330);
    fit(r.stream, W.stream.w, W.stream.h);
    fit(r.waterfall, W.waterfall.w, W.waterfall.h);
    // ---- lake: the reveal's shimmer, row by row (2px bands)
    const lakeImg = this.layerImgs.lake;
    if (r.lake && this.visible.lake && lakeImg && lakeImg.complete && lakeImg.naturalWidth) {
      const c = r.lake.getContext("2d");
      const L = WORLD.layers.find((x) => x.key === "lake");
      const iw = lakeImg.naturalWidth;
      const k = iw / W1920; // image px per canvas px
      const y0 = WORLD.water.lake.y; // canvas px
      const landingTopPx = WORLD.landing * WORLD.scale; // 778.6
      c.clearRect(0, 0, r.lake.width, r.lake.height);
      const band = 2;
      for (let yy = 0; yy < 330; yy += band) {
        const Y = y0 + yy;
        const uvy = (Y - landingTopPx) / 1080;
        const wgt = smooth(0.6, 0.7, uvy) * smooth(0.95, 0.85, uvy);
        if (wgt < 0.01) continue;
        // shader: q.x += water*.001*sin(uv.y*140+time*1.6), in stage uv
        const dx = -wgt * 0.001 * W1920 * Math.sin(uvy * 140 + T * 1.6);
        const sy = (Y - L.y) * k;
        c.drawImage(lakeImg, 0, sy, iw, band * k, dx * s, yy * s, W1920 * s, band * s);
      }
    }
    // ---- stream: a flowing shimmer of its own pixels, glints riding down it
    const clrImg = this.layerImgs.clearing;
    const st = WORLD.water.stream;
    if (r.stream && this.visible.stream && clrImg && clrImg.complete && clrImg.naturalWidth && this.masks.stream) {
      const c = r.stream.getContext("2d");
      const L = WORLD.layers.find((x) => x.key === "clearing");
      const k = clrImg.naturalWidth / W1920;
      const cw = r.stream.width;
      const ch = r.stream.height;
      c.globalCompositeOperation = "source-over";
      c.clearRect(0, 0, cw, ch);
      const band = 3;
      for (let yy = 0; yy < st.h; yy += band) {
        const dx = 1.6 * Math.sin(yy * 0.09 - T * 2.4) + 0.8 * Math.sin(yy * 0.23 - T * 3.1);
        c.drawImage(clrImg, st.x * k, (st.y - L.y + yy) * k, st.w * k, band * k, dx * s, yy * s, st.w * s, band * s);
      }
      // glints flowing downstream (the texture scrolls, wrapping)
      const gh = this.glints.height;
      const off = ((T * 18 * s) % gh + gh) % gh;
      c.globalAlpha = 0.5;
      c.drawImage(this.glints, 0, off - gh);
      c.drawImage(this.glints, 0, off);
      c.globalAlpha = 1;
      c.globalCompositeOperation = "destination-in";
      c.drawImage(this.masks.stream, 0, 0, cw, ch);
      c.globalCompositeOperation = "source-over";
    }
    // ---- waterfall: streaks falling inside the mask
    if (r.waterfall && this.visible.waterfall && this.masks.waterfall) {
      const c = r.waterfall.getContext("2d");
      const cw = r.waterfall.width;
      const ch = r.waterfall.height;
      c.globalCompositeOperation = "source-over";
      c.clearRect(0, 0, cw, ch);
      const off = ((T * 70 * s) % ch + ch) % ch;
      c.globalAlpha = 0.55;
      c.drawImage(this.streaks, 0, off - ch);
      c.drawImage(this.streaks, 0, off);
      c.globalAlpha = 1;
      c.globalCompositeOperation = "destination-in";
      c.drawImage(this.masks.waterfall, 0, 0, cw, ch);
      c.globalCompositeOperation = "source-over";
    }
  }
}
