// Phones: the stardust drawn as plain page elements, not WebGL.
// On real phones (iPhone Safari, Android Chrome) the WebGL canvas over the
// playing clip drew nothing at the tap: Diego's photo was hidden and no
// specks or star flare showed. So on phones Diego's own photo fades itself
// (DiegoWorld) and this draws the 109 specks and the star's flare with the
// shader's own numbers: same births, paths, sizes, twinkle and glow.
import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { seedParticles } from "@/components/site/home/introGL";

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const fract = (x) => x - Math.floor(x);
const smooth = (a, b, x) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

// the shader's star glow, by distance in stage heights (its alpha; the
// colour is (1, .95, .86))
const glowAt = (d) => Math.sqrt(clamp01(Math.exp(-d / 0.009) * 0.85 + Math.exp(-d / 0.026) * 0.3 + Math.exp(-d / 0.06) * 0.08));
const GLOW_R = 0.3; // stage heights: the glow is under 2% past this
const GLOW_BG = (() => {
  const stops = [0, 0.01, 0.025, 0.05, 0.08, 0.12, 0.17, 0.23, 0.3].map((d) => `rgba(255,242,219,${glowAt(d).toFixed(3)}) ${((d / GLOW_R) * 100).toFixed(1)}%`);
  return `radial-gradient(circle closest-side, ${stops.join(", ")}, rgba(255,242,219,0) 100%)`;
})();

const PhoneDust = forwardRef(function PhoneDust({ src }, ref) {
  const boxRef = useRef(null);
  const glowRef = useRef(null);
  const st = useRef({ parts: null, els: [], shown: false });

  // seed the specks from Diego's cutout (the same picks the GL makes)
  useEffect(() => {
    let alive = true;
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      if (!alive || !boxRef.current) return;
      const { arr, N } = seedParticles(img);
      const box = boxRef.current;
      const els = [];
      for (let m = 0; m < N; m++) {
        const seed = arr[m * 7 + 6];
        const size = 2.2 + fract(seed * 5.1) * 2.2;
        const w = fract(seed * 13);
        const r = 255;
        const g = Math.round((0.93 + 0.04 * w) * 255);
        const b = Math.round((0.86 + 0.09 * w) * 255);
        const el = document.createElement("span");
        el.style.cssText = `position:absolute;left:0;top:0;width:${size}px;height:${size}px;margin:${-size / 2}px 0 0 ${-size / 2}px;border-radius:50%;opacity:0;will-change:transform,opacity;background:radial-gradient(circle closest-side, rgb(${r},${g},${b}) 0%, rgb(${r},${g},${b}) 40%, rgba(${r},${g},${b},0.45) 70%, rgba(${r},${g},${b},0) 100%)`;
        box.appendChild(el);
        els.push(el);
      }
      st.current.parts = arr;
      st.current.els = els;
    };
    img.src = src;
    return () => {
      alive = false;
      st.current.els.forEach((el) => el.remove());
      st.current.els = [];
      st.current.parts = null;
    };
  }, [src]);

  useImperativeHandle(
    ref,
    () => ({
      debug() {
        const s = st.current;
        const lit = s.els.filter((el) => el.style.opacity !== "0").length;
        return `${s.els.length} specks, ${lit} lit, box ${boxRef.current ? boxRef.current.style.visibility || "?" : "-"}`;
      },
      // t: seconds since the tap; glow: the timeline's star glow;
      // win: the screen's window onto the stage (uv); W, H: the screen;
      // T: wall time (twinkle); P: the phone TIMING
      render({ t, glow, win, W, H, T, P }) {
        const s = st.current;
        const peak = P.dissolve * 0.9 + P.travel;
        const on = t > 0 && t < peak + P.flareFade;
        const box = boxRef.current;
        if (!box) return;
        if (on !== s.shown) {
          s.shown = on;
          box.style.visibility = on ? "visible" : "hidden";
        }
        if (!on) return;
        const [u0x, u0y] = win.u0;
        const [usx, usy] = win.us;
        const toX = (u) => ((u - u0x) / usx) * W;
        const toY = (v) => ((v - u0y) / usy) * H;
        const [sx, sy] = P.star;
        // the star's flare
        const g = glowRef.current;
        if (g) {
          const stageH = H / usy;
          const r = GLOW_R * stageH;
          g.style.width = g.style.height = `${(r * 2).toFixed(1)}px`;
          g.style.transform = `translate3d(${(toX(sx) - r).toFixed(1)}px,${(toY(sy) - r).toFixed(1)}px,0)`;
          g.style.opacity = String(Math.round(clamp01(glow) * 1000) / 1000);
        }
        // the specks (the vertex shader, line for line)
        const a = s.parts;
        if (!a) return;
        const dust = t < peak;
        for (let m = 0; m < s.els.length; m++) {
          const el = s.els[m];
          const o = m * 7;
          const th = a[o + 2];
          const seed = a[o + 6];
          const born = th * P.dissolve * 0.9;
          const u = clamp01((t - born) / P.travel);
          const alive = dust && t >= born && u < 1;
          if (!alive) {
            if (el.style.opacity !== "0") el.style.opacity = "0";
            continue;
          }
          const k = Math.pow(u, 1.35);
          const ang = seed * 6.2831853;
          const jr = (0.015 + 0.03 * fract(seed * 7.3)) * Math.sin(Math.PI * u);
          const px = a[o] + (sx - a[o]) * k + Math.cos(ang) * jr;
          const py = a[o + 1] + (sy - a[o + 1]) * k + Math.sin(ang) * jr;
          const pop = smooth(0, 0.06, u);
          const tw = 0.82 + 0.18 * Math.sin(seed * 91 + T * (5 + seed * 4));
          const fade = 1 - smooth(0.9, 1, u);
          el.style.opacity = String(Math.round(pop * fade * tw * 1000) / 1000);
          el.style.transform = `translate3d(${toX(px).toFixed(1)}px,${toY(py).toFixed(1)}px,0)`;
        }
      },
    }),
    []
  );

  return (
    <div ref={boxRef} aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden" style={{ visibility: "hidden" }}>
      <div ref={glowRef} className="absolute left-0 top-0" style={{ background: GLOW_BG, opacity: 0, willChange: "transform, opacity" }} />
    </div>
  );
});

export default PhoneDust;
