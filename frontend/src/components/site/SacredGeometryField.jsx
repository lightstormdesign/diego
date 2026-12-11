import { useLocation } from "react-router-dom";

// Diego's sacred-geometry watermark behind every page but Home: the North
// Star's compass rose (four long points, four short, rings, fine rays) with a
// golden spiral winding out from its heart ("the true north star is found
// within... where all directions meet", his intake). Very faint, slowly
// turning, at the four corners and the center. Not on Home: the painted
// world covers the whole screen there.
const PHI_SPIRAL = (() => {
  // a logarithmic spiral, sampled (a = 0.28, b = 0.18 per radian)
  const pts = [];
  for (let i = 0; i <= 160; i++) {
    const th = (i / 160) * Math.PI * 4.2;
    const r = 0.28 * Math.exp(0.18 * th);
    pts.push(`${(r * Math.cos(th)).toFixed(3)},${(r * Math.sin(th)).toFixed(3)}`);
  }
  return `M${pts.join(" L")}`;
})();
const RAYS = Array.from({ length: 32 }, (_, i) => {
  const a = (i / 32) * Math.PI * 2;
  const r0 = i % 2 ? 3.6 : 3.2;
  return `M${(r0 * Math.cos(a)).toFixed(3)},${(r0 * Math.sin(a)).toFixed(3)} L${(4.15 * Math.cos(a)).toFixed(3)},${(4.15 * Math.sin(a)).toFixed(3)}`;
}).join(" ");

const Compass = ({ opacity, strokeWidth }) => (
  <svg viewBox="-5 -5 10 10" className="h-full w-full" aria-hidden>
    <g fill="none" stroke="var(--sm-gold-light)" strokeOpacity={opacity} strokeWidth={strokeWidth * 3} strokeLinecap="round">
      <circle r={4.4} />
      <circle r={4.4 * 0.94} strokeDasharray="0.06 0.3" />
      <circle r={2.6} />
      <circle r={1.1} />
      <path d={RAYS} />
      <path d="M0,-4 L0.45,-0.45 L4,0 L0.45,0.45 L0,4 L-0.45,0.45 L-4,0 L-0.45,-0.45 Z" />
      <path d="M0,-2.3 L0.3,-0.3 L2.3,0 L0.3,0.3 L0,2.3 L-0.3,0.3 L-2.3,0 L-0.3,-0.3 Z" transform="rotate(45)" />
      <path d={PHI_SPIRAL} strokeOpacity={opacity * 1.3} />
    </g>
  </svg>
);

const LAYOUT = [
  { x: "9%", y: "12%" },
  { x: "91%", y: "12%" },
  { x: "9%", y: "90%" },
  { x: "91%", y: "90%" },
  { x: "50%", y: "50%" },
];

export const SacredGeometryField = () => {
  const { pathname } = useLocation();
  if (pathname === "/") return null;
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {LAYOUT.map((pos, i) => (
        <div
          key={i}
          className="sacred-geometry-spin absolute aspect-square -translate-x-1/2 -translate-y-1/2"
          style={{ left: pos.x, top: pos.y, width: "34vmax", animationDirection: i % 2 ? "reverse" : "normal", "--spin": `${220 + i * 30}s` }}
        >
          <Compass opacity={0.05} strokeWidth={0.011} />
        </div>
      ))}
    </div>
  );
};

export default SacredGeometryField;
