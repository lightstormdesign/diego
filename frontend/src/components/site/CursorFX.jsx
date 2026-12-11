import { useEffect, useRef } from "react";

// Computers only (a real mouse), and never with reduced motion:
// - stardust: a few tiny warm-gold sparks drift off the cursor as it moves
//   and fade within a second (his portal's stardust, the specks that drift into the North Star). The canvas only draws
//   while there are sparks, then sleeps.
// - magnetic buttons: a pill button leans a few pixels toward the cursor
//   while it's over it, and settles back when it leaves (CSS `translate`, so
//   it adds to whatever transform the button already has).
// (The small star that glints beside text links on hover is CSS only:
// index.css.)
const MAGNET = "a.rounded-full, button.rounded-full, [data-magnet]";
const MAGNET_PULL = 0.2; // of the cursor's distance from the button's center
const MAGNET_MAX = 6; // px
const MAGNET_MAX_W = 380; // wider than this (a full-width form button): no pull
const SPARK_EVERY = 7; // px of cursor travel per spark
const SPARK_COLORS = [
  [255, 244, 220], // starlight
  [243, 210, 139], // gold
  [206, 192, 255], // a little aurora violet
];

export const CursorFX = () => {
  const canvasRef = useRef(null);

  useEffect(() => {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const canvas = canvasRef.current;
    if (!fine || still || !canvas) return;
    const ctx = canvas.getContext("2d");
    let dpr = 1;
    const size = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(window.innerWidth * dpr);
      canvas.height = Math.round(window.innerHeight * dpr);
    };
    size();

    // ---- stardust ----
    const sparks = [];
    let raf = 0;
    let last = null;
    let travel = 0;
    const draw = (now) => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = "lighter";
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        const a = (now - s.born) / 1000;
        if (a > s.life) {
          sparks.splice(i, 1);
          continue;
        }
        const k = a / s.life;
        const x = s.x + s.vx * a;
        const y = s.y + s.vy * a - 10 * a * a;
        const o = Math.min(1, a / 0.08) * (1 - k) * (1 - k) * 0.9;
        const [r, g, b] = s.c;
        ctx.fillStyle = `rgba(${r},${g},${b},${o.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(x, y, s.r * (1 - k * 0.4), 0, Math.PI * 2);
        ctx.fill();
        if (s.r > 1.6) {
          ctx.fillStyle = `rgba(${r},${g},${b},${(o * 0.18).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(x, y, s.r * 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalCompositeOperation = "source-over";
      raf = sparks.length ? requestAnimationFrame(draw) : 0;
      if (!raf) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    };
    const spark = (x, y, now) => {
      sparks.push({
        x: x + (Math.random() - 0.5) * 6,
        y: y + (Math.random() - 0.5) * 6,
        vx: (Math.random() - 0.5) * 18,
        vy: -(6 + Math.random() * 16),
        r: 0.7 + Math.random() * 1.6,
        life: 0.55 + Math.random() * 0.5,
        born: now,
        c: SPARK_COLORS[(Math.random() * SPARK_COLORS.length) | 0],
      });
      if (sparks.length > 70) sparks.shift();
    };

    // ---- magnetic buttons ----
    let held = null;
    const release = () => {
      if (!held) return;
      held.style.translate = "";
      const el = held;
      held = null;
      setTimeout(() => el !== held && el.classList.remove("is-magnet"), 400);
    };

    const onMove = (e) => {
      const now = performance.now();
      if (last) {
        travel += Math.hypot(e.clientX - last.x, e.clientY - last.y);
        while (travel >= SPARK_EVERY) {
          travel -= SPARK_EVERY;
          spark(e.clientX, e.clientY, now);
        }
      }
      last = { x: e.clientX, y: e.clientY };
      if (sparks.length && !raf) raf = requestAnimationFrame(draw);

      const t = e.target instanceof Element ? e.target.closest(MAGNET) : null;
      if (t !== held) release();
      if (!t) return;
      const r = t.getBoundingClientRect();
      if (r.width > MAGNET_MAX_W) return;
      held = t;
      t.classList.add("is-magnet");
      const clamp = (v) => Math.max(-MAGNET_MAX, Math.min(MAGNET_MAX, v));
      const dx = clamp((e.clientX - (r.left + r.width / 2)) * MAGNET_PULL);
      const dy = clamp((e.clientY - (r.top + r.height / 2)) * MAGNET_PULL);
      t.style.translate = `${dx.toFixed(1)}px ${dy.toFixed(1)}px`;
    };
    const onLeave = () => {
      last = null;
      release();
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    document.addEventListener("mouseleave", onLeave);
    window.addEventListener("blur", onLeave);
    window.addEventListener("resize", size);
    return () => {
      cancelAnimationFrame(raf);
      release();
      window.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseleave", onLeave);
      window.removeEventListener("blur", onLeave);
      window.removeEventListener("resize", size);
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden className="pointer-events-none fixed inset-0 z-[8999] h-full w-full" />;
};

export default CursorFX;
