import { useEffect, useRef } from "react";
import { ChevronDown } from "lucide-react";

// A thin line along the bottom of the Home world that fills from
// left to right as you scroll, with a glowing bead riding its leading edge,
// so it's clear there's more below and how far along you are. If they stop
// partway, "Keep scrolling" rises above it after a moment. Ported from
// Burnell's site; used by DiegoWorld.
const IDLE_MS = 2200;

export const WorldProgress = ({ active, scrollerRef }) => {
  const fillRef = useRef(null);
  const dropRef = useRef(null);
  const hintRef = useRef(null);

  useEffect(() => {
    if (!active) return;
    let idle = 0;
    let raf = 0;
    // sizes measured once, and again only when they change (read in the
    // frame, after the world had moved, each read made the phone lay the
    // whole page out again); the scroll position is read in the scroll
    // event itself, before anything is written
    let max = 0;
    let barW = 0;
    let pos = 0;
    let shown = -1;
    const sc = scrollerRef.current;
    const bar = fillRef.current ? fillRef.current.parentElement : null;
    const measure = () => {
      max = sc ? sc.scrollHeight - sc.clientHeight : 0;
      barW = bar ? bar.clientWidth : 0;
      pos = sc ? sc.scrollTop : 0;
      shown = -1;
      onScroll();
    };
    const update = () => {
      raf = 0;
      const p = max > 0 ? Math.min(1, Math.max(0, pos / max)) : 0;
      if (Math.abs(p - shown) < 0.0005) return;
      shown = p;
      if (fillRef.current) fillRef.current.style.transform = `scaleX(${p.toFixed(4)})`;
      if (dropRef.current) dropRef.current.style.transform = `translate3d(${(p * barW).toFixed(1)}px, 0, 0) translate(-50%, -50%)`;
      if (hintRef.current && hintRef.current.style.opacity !== "0") hintRef.current.style.opacity = "0";
      clearTimeout(idle);
      // the landing has its own Scroll to Explore cue; the end needs none
      if (p > 0.02 && p < 0.97) idle = setTimeout(() => hintRef.current && (hintRef.current.style.opacity = "1"), IDLE_MS);
    };
    function onScroll() {
      if (sc) pos = sc.scrollTop;
      if (!raf) raf = requestAnimationFrame(update);
    }
    measure();
    // the world scrolls in its own frame (DiegoWorld), not the page
    sc?.addEventListener("scroll", onScroll, { passive: true });
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    if (ro) {
      if (sc) ro.observe(sc);
      if (sc && sc.firstElementChild) ro.observe(sc.firstElementChild);
      if (bar) ro.observe(bar);
    }
    window.addEventListener("resize", measure);
    return () => {
      sc?.removeEventListener("scroll", onScroll);
      ro?.disconnect();
      window.removeEventListener("resize", measure);
      cancelAnimationFrame(raf);
      clearTimeout(idle);
    };
  }, [active, scrollerRef]);

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-x-0 top-0 z-[45] flex flex-col justify-end"
      // the bottom of the screen that is always seen (100svh), not the
      // layout viewport's, which on iPhone sits under Safari's toolbar
      style={{ height: "100svh", opacity: active ? 1 : 0, transition: "opacity 1.2s ease 1.5s", paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      {/* a soft shadow along the bottom, so the line reads over the bright world */}
      <div className="absolute inset-x-0 bottom-0 h-10" style={{ background: "linear-gradient(to top, rgba(0,0,0,0.5), transparent)" }} />
      <div ref={hintRef} className="absolute inset-x-0 bottom-8 flex flex-col items-center text-[var(--sm-gold-light)]" style={{ opacity: 0, transition: "opacity 0.8s ease" }}>
        <div className="animate-cue-bob relative flex flex-col items-center">
          <div className="absolute left-1/2 top-1/2 -z-10 h-[260%] w-[180%] -translate-x-1/2 -translate-y-1/2" style={{ background: "radial-gradient(ellipse at center, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0.3) 50%, transparent 75%)", filter: "blur(8px)" }} />
          <span className="font-label text-[0.7rem] uppercase tracking-[0.34em] text-legible" style={{ marginRight: "-0.34em" }}>
            Keep scrolling
          </span>
          <ChevronDown size={15} className="chevron-cascade mt-1" />
        </div>
      </div>
      <div className="world-progress relative h-[4px] w-full">
        <div ref={fillRef} className="world-progress-fill absolute inset-0 origin-left" style={{ transform: "scaleX(0)" }} />
        <div ref={dropRef} className="world-progress-drop absolute left-0 top-1/2" style={{ willChange: "transform" }} />
      </div>
    </div>
  );
};

export default WorldProgress;
