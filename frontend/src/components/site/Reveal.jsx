import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";

// Scroll-reveal wrapper. Drives its own IntersectionObserver (rather than
// relying on framer-motion's `whileInView`, which depends on the browser's
// visibility/focus state) plus a timeout safety net — some environments
// (backgrounded/hidden tabs, certain automation contexts) throttle or never
// fire IntersectionObserver callbacks at all, which left content stuck
// permanently invisible with the previous whileInView-only approach.
export const Reveal = ({ children, delay = 0, y = 28, className = "", ...rest }) => {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    let done = false;
    const reveal = () => {
      if (done) return;
      done = true;
      setShown(true);
    };
    // reached: on screen, or already scrolled past
    const reached = () => {
      const el = ref.current;
      if (!el) return true;
      return el.getBoundingClientRect().top < window.innerHeight * 0.92;
    };
    const io = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) reveal();
    }, { rootMargin: "0px 0px -8% 0px" });
    if (ref.current) io.observe(ref.current);
    // the safety net (where IntersectionObserver is throttled or never
    // fires): checks the position itself, after a moment and as they scroll,
    // so what's further down still eases in when they reach it rather than
    // appearing on its own after a second
    const check = () => reached() && reveal();
    const fallback = setTimeout(check, 1000);
    window.addEventListener("scroll", check, { passive: true });
    return () => {
      io.disconnect();
      clearTimeout(fallback);
      window.removeEventListener("scroll", check);
    };
  }, []);

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y }}
      animate={shown ? { opacity: 1, y: 0 } : { opacity: 0, y }}
      transition={{ duration: 1.1, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
      {...rest}
    >
      {children}
    </motion.div>
  );
};
