// The night sky coming alive (SoleilWorld.jsx): glittering stars and the
// odd shooting star, drawn on one screen-space canvas over the painted night
// sky. Stars sit in the upper part of the screen, "at infinity" (they don't
// move with the climb), and fade out toward the bottom so they never sit on
// the butte. Shown only as the sky turns to night (`opacity`).

const STARS = 90;
const GLINTS = 0.16; // share of stars that are bigger, four-pointed glints
const TOP = 0.74; // stars fill the top 74% of the screen
const SHOOT_EVERY = [2.6, 6.5]; // s between shooting stars
const COLORS = [
  [255, 246, 228],
  [255, 226, 180],
  [236, 222, 255],
  [255, 236, 206],
];
const rand = (a, b) => a + Math.random() * (b - a);

export class NightSky {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.stars = Array.from({ length: STARS }, () => {
      const glint = Math.random() < GLINTS;
      return {
        u: Math.random(),
        v: Math.pow(Math.random(), 1.3) * TOP,
        r: glint ? rand(1.1, 1.8) : rand(0.5, 1.2),
        glint,
        base: rand(0.45, 0.95),
        rate: rand(0.6, 2.2),
        phase: rand(0, Math.PI * 2),
        c: COLORS[(Math.random() * COLORS.length) | 0],
      };
    });
    this.shooters = [];
    this.nextShoot = null;
    this.W = 0;
    this.H = 0;
  }

  resize(W, H) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.W = W;
    this.H = H;
    this.dpr = dpr;
    this.canvas.width = Math.round(W * dpr);
    this.canvas.height = Math.round(H * dpr);
    this.blank = false; // resizing clears it; the next frame hides it if it's day
  }

  spawnShooter(now) {
    const { W, H } = this;
    const dir = Math.random() < 0.5 ? -1 : 1;
    const angle = rand(0.3, 0.6); // radians below horizontal
    const speed = rand(650, 950);
    this.shooters.push({
      x: dir > 0 ? rand(0.05, 0.55) * W : rand(0.45, 0.95) * W,
      y: rand(0.04, 0.4) * H,
      vx: Math.cos(angle) * speed * dir,
      vy: Math.sin(angle) * speed,
      len: rand(110, 190),
      born: now,
      life: rand(0.55, 0.85),
    });
  }

  // opacity: how much it's night (0..1)
  frame(now, opacity) {
    const { ctx, canvas, W, H, dpr } = this;
    if (opacity < 0.01 || !W) {
      // daytime: clear once, then do nothing (no per-frame canvas work
      // while they scroll through the day)
      if (!this.blank) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        this.blank = true;
        // and off the screen entirely, so the browser isn't layering an
        // empty full-screen canvas into every frame of the climb
        canvas.style.display = "none";
      }
      this.nextShoot = null;
      return;
    }
    if (this.blank) canvas.style.display = "";
    this.blank = false;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = "lighter";
    const t = now / 1000;

    for (const s of this.stars) {
      const tw = this.reduce ? 1 : 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(t * s.rate + s.phase), 2);
      // fade toward the bottom of the starfield
      const fall = Math.min(1, (TOP - s.v) / 0.18);
      const a = s.base * tw * fall * opacity;
      if (a < 0.02) continue;
      const x = s.u * W;
      const y = s.v * H;
      const [r, g, b] = s.c;
      // soft glow
      const halo = ctx.createRadialGradient(x, y, 0, x, y, s.r * 5);
      halo.addColorStop(0, `rgba(${r},${g},${b},${a * 0.5})`);
      halo.addColorStop(1, `rgba(${r},${g},${b},0)`);
      ctx.fillStyle = halo;
      ctx.fillRect(x - s.r * 5, y - s.r * 5, s.r * 10, s.r * 10);
      ctx.fillStyle = `rgba(${r},${g},${b},${a})`;
      ctx.beginPath();
      ctx.arc(x, y, s.r * 0.6, 0, Math.PI * 2);
      ctx.fill();
      if (s.glint) {
        // four-pointed glint, its rays breathing with the twinkle
        const L = s.r * (4 + 4 * tw);
        ctx.strokeStyle = `rgba(${r},${g},${b},${a * 0.8})`;
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(x - L, y);
        ctx.lineTo(x + L, y);
        ctx.moveTo(x, y - L);
        ctx.lineTo(x, y + L);
        ctx.stroke();
      }
    }

    if (!this.reduce) {
      if (this.nextShoot == null) this.nextShoot = now + rand(0.8, 2.5) * 1000;
      if (now >= this.nextShoot && opacity > 0.6) {
        this.spawnShooter(now);
        this.nextShoot = now + rand(SHOOT_EVERY[0], SHOOT_EVERY[1]) * 1000;
      }
      this.shooters = this.shooters.filter((q) => (now - q.born) / 1000 < q.life);
      for (const q of this.shooters) {
        const age = (now - q.born) / 1000;
        const k = age / q.life;
        const x = q.x + q.vx * age;
        const y = q.y + q.vy * age;
        const sp = Math.hypot(q.vx, q.vy);
        const tx = x - (q.vx / sp) * q.len;
        const ty = y - (q.vy / sp) * q.len;
        // in fast, out slow
        const a = Math.min(1, k / 0.15) * (1 - k) * opacity;
        const grad = ctx.createLinearGradient(x, y, tx, ty);
        grad.addColorStop(0, `rgba(255,244,224,${a})`);
        grad.addColorStop(0.25, `rgba(255,214,170,${a * 0.5})`);
        grad.addColorStop(1, "rgba(255,200,160,0)");
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.6;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(tx, ty);
        ctx.stroke();
        const head = ctx.createRadialGradient(x, y, 0, x, y, 6);
        head.addColorStop(0, `rgba(255,248,236,${a})`);
        head.addColorStop(1, "rgba(255,248,236,0)");
        ctx.fillStyle = head;
        ctx.fillRect(x - 6, y - 6, 12, 12);
      }
    }
    ctx.globalCompositeOperation = "source-over";
  }
}
