import { useEffect, useState } from 'react';

/**
 * One clock and one calendar for the whole MFI workspace so every page reads the same:
 * the demo day is 24 Nov 2026 (the same "now" used for SLA counting), monthly data is as of 31 Oct 2026,
 * the current reporting period is Oct 2026 and its cut-off is 07 Dec 2026.
 */
export const DEMO_NOW = new Date('2026-11-24T10:00:00');
export const PERIOD = { id: '2026-10', label: 'Oct 2026', monthEnd: '31 Oct 2026', cutoff: '2026-12-07', cutoffLabel: '07 Dec 2026' };
export const WORK_MONTH = { id: '2026-11', label: 'November 2026', short: 'Nov 2026', prev: 'Oct' };
export const DATA_AS_OF_LABEL = '31 Oct 2026';

const toDate = (s) => (s instanceof Date ? s : new Date(String(s).replace(' ', 'T')));

/** Whole days from the demo day to a date (negative = passed). */
export const daysUntil = (date) => Math.ceil((toDate(date) - DEMO_NOW) / 86400000);

/** Hours between a timestamp and the demo "now" (records added live are measured against the real clock). */
export function hoursSince(stamp) {
  const d = toDate(stamp);
  const ref = d > DEMO_NOW ? new Date() : DEMO_NOW;
  return Math.max(0, (ref - d) / 3600000);
}

/** "just now", "35 min ago", "5 hours ago", "2 days ago", "3 weeks ago". */
export function relTime(stamp) {
  if (!stamp) return '';
  const h = hoursSince(stamp);
  const m = Math.round(h * 60);
  if (m < 1) return 'just now';
  if (m < 60) return `${m} min ago`;
  if (h < 24) { const n = Math.floor(h); return `${n} hour${n === 1 ? '' : 's'} ago`; }
  const d = Math.floor(h / 24);
  if (d < 14) return d === 1 ? 'yesterday' : `${d} days ago`;
  if (d < 60) return `${Math.floor(d / 7)} weeks ago`;
  return `${Math.floor(d / 30)} months ago`;
}

/** Initials-style masking for borrower names where the role does not need the full name. */
export const maskName = (name = '') => name.split(' ').map((w, i, all) => (i === 0 || all.length === 1 ? w : `${w[0]}.`)).join(' ');

export function usePrefersReducedMotion() {
  const query = '(prefers-reduced-motion: reduce)';
  const [reduce, setReduce] = useState(() => typeof window !== 'undefined' && window.matchMedia?.(query).matches);
  useEffect(() => {
    const mq = window.matchMedia?.(query);
    if (!mq) return undefined;
    const on = () => setReduce(mq.matches);
    mq.addEventListener?.('change', on);
    return () => mq.removeEventListener?.('change', on);
  }, []);
  return reduce;
}

/** Eases a number from 0 to `target` once (skipped when the user prefers reduced motion). */
export function useCountUp(target, duration = 900) {
  const reduce = usePrefersReducedMotion();
  const [v, setV] = useState(reduce ? target : 0);
  useEffect(() => {
    if (reduce || typeof target !== 'number') { setV(target); return undefined; }
    let raf;
    const start = performance.now();
    const tick = (t) => {
      const p = Math.min(1, (t - start) / duration);
      setV(target * (1 - (1 - p) ** 3));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration, reduce]);
  return v;
}

/** Animated number for KPI tiles: <CountUp value={98.6} decimals={1} suffix="%" />. */
export function CountUp({ value, decimals = 0, prefix = '', suffix = '' }) {
  const v = useCountUp(value);
  const text = Number(v).toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  return <span aria-label={`${prefix}${Number(value).toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}${suffix}`}><span aria-hidden="true">{prefix}{text}{suffix}</span></span>;
}

/** Fades and lifts its children in on mount (instant with reduced motion). */
export function Reveal({ children, delay = 0, className = '' }) {
  const [shown, setShown] = useState(false);
  useEffect(() => { const t = setTimeout(() => setShown(true), 20 + delay); return () => clearTimeout(t); }, [delay]);
  return (
    <div className={`transition duration-500 ease-out motion-reduce:transition-none ${shown ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0 motion-reduce:translate-y-0 motion-reduce:opacity-100'} ${className}`}>
      {children}
    </div>
  );
}

/** Small pulsing status dot (static with reduced motion). tone: green | amber | red. */
export function PulseDot({ tone = 'green' }) {
  const c = { green: 'bg-emerald-500', amber: 'bg-amber-500', red: 'bg-red-500' }[tone];
  return (
    <span className="relative inline-flex h-2.5 w-2.5 shrink-0" aria-hidden="true">
      <span className={`absolute inline-flex h-full w-full rounded-full opacity-60 motion-safe:animate-ping ${c}`} />
      <span className={`relative inline-flex h-2.5 w-2.5 rounded-full ${c}`} />
    </span>
  );
}
