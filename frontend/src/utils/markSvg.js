// Diego's mark as an SVG string (see components/site/NorthStarMark.jsx).
// Plain JavaScript, no imports: tools/render-mark.js renders it to images.
const pts = (r, a, n = 1) => [r * Math.sin(a), -r * Math.cos(a)].map((v) => +(v * n).toFixed(2));

function compassPoint(angle, len, half) {
  // a faceted point: the light half and the shaded half, like an engraved rose
  const tip = pts(len, angle);
  const l = pts(half, angle - Math.PI / 2);
  const r = pts(half, angle + Math.PI / 2);
  return [
    `<path d="M0 0 L${l[0]} ${l[1]} L${tip[0]} ${tip[1]} Z" fill="url(#ns-light)"/>`,
    `<path d="M0 0 L${r[0]} ${r[1]} L${tip[0]} ${tip[1]} Z" fill="url(#ns-shade)"/>`,
  ].join("");
}

function spiralPath() {
  // a golden (log) spiral, r = a·e^(bθ), b = ln(φ)/(π/2)
  const b = Math.log(1.618034) / (Math.PI / 2);
  const a = 2.2;
  let d = "";
  for (let i = 0; i <= 220; i++) {
    const th = (i / 220) * Math.PI * 3.6;
    const r = a * Math.exp(b * th);
    const x = r * Math.cos(th - 1.1);
    const y = r * Math.sin(th - 1.1);
    d += `${i ? "L" : "M"}${x.toFixed(2)} ${y.toFixed(2)}`;
  }
  return d;
}

export function markSvg({ size = 512, wobble = false } = {}) {
  const rays = [];
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    const long = i % 4 === 0;
    const mid = i % 2 === 0;
    const r0 = long ? 26 : mid ? 34 : 40;
    const r1 = long ? 84 : mid ? 76 : 66;
    const p0 = pts(r0, a);
    const p1 = pts(r1, a);
    rays.push(`<line x1="${p0[0]}" y1="${p0[1]}" x2="${p1[0]}" y2="${p1[1]}" stroke-width="${long ? 0.9 : 0.55}" opacity="${long ? 0.75 : mid ? 0.5 : 0.32}"/>`);
  }
  const dots = [];
  for (let i = 0; i < 8; i++) {
    const p = pts(89, (i / 8) * Math.PI * 2);
    dots.push(`<circle cx="${p[0]}" cy="${p[1]}" r="${i % 2 ? 1.3 : 2.1}" fill="#fff4dc"/>`);
  }
  const petals = [];
  // six-fold petals (the seed of life's arcs) around the heart, very faint
  for (let i = 0; i < 6; i++) {
    const c = pts(11, (i / 6) * Math.PI * 2);
    petals.push(`<circle cx="${c[0]}" cy="${c[1]}" r="11" stroke-width="0.5" opacity="0.4"/>`);
  }
  const big = [0, 1, 2, 3].map((i) => compassPoint((i * Math.PI) / 2, i === 0 ? 98 : 92, 9.5)).join("");
  const small = [0, 1, 2, 3].map((i) => compassPoint(Math.PI / 4 + (i * Math.PI) / 2, 58, 6.5)).join("");
  const tiny = [];
  for (let i = 0; i < 8; i++) tiny.push(compassPoint(Math.PI / 8 + (i * Math.PI) / 4, 36, 3.2));
  const filter = wobble
    ? `<filter id="ns-hand" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="7" result="w"/><feDisplacementMap in="SourceGraphic" in2="w" scale="1.6" result="d"/><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="3" result="g"/><feColorMatrix in="g" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 -1.1 1.45" result="ga"/><feComposite in="d" in2="ga" operator="in"/></filter>`
    : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-104 -104 208 208" width="${size}" height="${size}">
<defs>
<radialGradient id="ns-light" cx="0" cy="0" r="100" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fffaf0"/><stop offset=".45" stop-color="#f8e3b0"/><stop offset="1" stop-color="#f3d28b"/></radialGradient>
<radialGradient id="ns-shade" cx="0" cy="0" r="100" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#f6dca2"/><stop offset=".5" stop-color="#d9b06a"/><stop offset="1" stop-color="#b98a45"/></radialGradient>
<radialGradient id="ns-line" cx="0" cy="0" r="100" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff6e4"/><stop offset="1" stop-color="#f0cb82"/></radialGradient>
${filter}
</defs>
<g ${wobble ? 'filter="url(#ns-hand)"' : ""}>
<g fill="none" stroke="url(#ns-line)" stroke-linecap="round">
<circle r="92" stroke-width="1.5" opacity=".85"/>
<circle r="86.5" stroke-width=".6" stroke-dasharray="0.6 3.2" opacity=".7"/>
<circle r="70" stroke-width=".6" opacity=".38"/>
<circle r="44" stroke-width=".7" opacity=".5"/>
<circle r="22" stroke-width=".8" opacity=".65"/>
${rays.join("")}
${petals.join("")}
<path d="${spiralPath()}" stroke-width="1.15" opacity=".8"/>
<path d="${spiralPath()}" stroke-width="3.2" opacity=".12"/>
</g>
${tiny.join("")}
${small}
${big}
<circle r="5.2" fill="#fffaf0"/>
<circle r="2.4" fill="#ffffff"/>
${dots.join("")}
</g>
</svg>`;
}

