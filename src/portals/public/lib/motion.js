import { useEffect, useRef, useState } from 'react';

/** True when the visitor asked the OS for reduced motion. */
export const prefersReducedMotion = () => {
  try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return true; }
};

/**
 * Counts from 0 up to `target` once the element scrolls into view (ease-out, ~1.2 s).
 * With reduced motion, or without IntersectionObserver, it shows the final value straight away.
 */
export function useCountUp(target, { duration = 1200 } = {}) {
  const ref = useRef(null);
  const [value, setValue] = useState(() => (prefersReducedMotion() ? target : 0));
  useEffect(() => {
    if (prefersReducedMotion() || typeof IntersectionObserver === 'undefined') { setValue(target); return undefined; }
    let raf = 0;
    let started = false;
    const run = () => {
      if (started) return;
      started = true;
      const start = performance.now();
      const tick = (now) => {
        const p = Math.min(1, (now - start) / duration);
        setValue(Math.round(target * (1 - (1 - p) ** 3)));
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { run(); io.disconnect(); } }, { threshold: 0.3 });
    if (ref.current) io.observe(ref.current); else run();
    // Never leave a figure at 0: if it has not scrolled into view after 2.5 s, count up anyway.
    const fallback = setTimeout(run, 2500);
    return () => { io.disconnect(); clearTimeout(fallback); cancelAnimationFrame(raf); };
  }, [target, duration]);
  return [ref, value];
}
