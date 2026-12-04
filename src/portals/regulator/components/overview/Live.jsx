import { useEffect, useRef, useState } from 'react';
import { Activity, Radio } from 'lucide-react';
import { formatNumber } from '@/lib/format';
import { LIVE_BASE, seeded } from '../../data/executive';

/** True when the user asked the system for less motion. */
export function useReducedMotion() {
  const query = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  const [reduced, setReduced] = useState(() => !!query?.matches);
  useEffect(() => {
    if (!query) return undefined;
    const on = () => setReduced(query.matches);
    query.addEventListener?.('change', on);
    return () => query.removeEventListener?.('change', on);
  }, [query]);
  return reduced;
}

/** Animated count-up from 0 to `value` on first render (skipped with reduced motion). */
export function CountUp({ value, format = (v) => formatNumber(Math.round(v)), duration = 900 }) {
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(reduced ? value : 0);
  const done = useRef(false);
  useEffect(() => {
    if (reduced || done.current) { setShown(value); return undefined; }
    let raf;
    const start = performance.now();
    const step = (t) => {
      const p = Math.min(1, (t - start) / duration);
      setShown(value * (1 - (1 - p) ** 3));
      if (p < 1) raf = requestAnimationFrame(step);
      else done.current = true;
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, reduced, duration]);
  return <span className="tabular-nums">{format(shown)}</span>;
}

/** Counter that grows gently every few seconds (deterministic steps); frozen with reduced motion. */
export function useLiveCounter(base, { every = 4000, min = 1, max = 6, seed = 1 } = {}) {
  const reduced = useReducedMotion();
  const [n, setN] = useState(base);
  const rnd = useRef(seeded(seed));
  useEffect(() => { setN(base); }, [base]);
  useEffect(() => {
    if (reduced) return undefined;
    const id = setInterval(() => setN((v) => v + min + Math.floor(rnd.current() * (max - min + 1))), every);
    return () => clearInterval(id);
  }, [reduced, every, min, max]);
  return n;
}

const PHRASES = [
  (s, n) => `${s} reported ${n} new loans`,
  (s, n) => `${s} ran ${n} credit checks`,
  (s, n) => `${s} updated ${n} repayment statuses`,
];

/**
 * "Platform is live" strip: sync time, connected institutions, inquiries today and a rotating feed of
 * aggregated activity per institution (no personal data).
 */
export function LiveStatusStrip({ institutions = [], connected, scopeLabel, share = 1 }) {
  const reduced = useReducedMotion();
  const inquiries = useLiveCounter(Math.round(LIVE_BASE.inquiriesToday * share), { seed: 7, max: 5 });
  const reports = useLiveCounter(Math.round(LIVE_BASE.disbursementsToday * share), { seed: 11, min: 2, max: 9, every: 5000 });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (reduced || institutions.length === 0) return undefined;
    const id = setInterval(() => setTick((t) => t + 1), 3500);
    return () => clearInterval(id);
  }, [reduced, institutions.length]);
  const [syncSec, setSyncSec] = useState(LIVE_BASE.lastSyncMin * 60);
  useEffect(() => {
    const id = setInterval(() => setSyncSec((s) => (s >= 300 ? 20 : s + 10)), 10_000);
    return () => clearInterval(id);
  }, []);
  const inst = institutions[tick % Math.max(1, institutions.length)];
  const n = 3 + Math.floor(seeded(tick + 3)() * 40);
  const event = inst ? PHRASES[tick % PHRASES.length](inst.short ?? inst.name, n) : null;

  return (
    <section aria-label="Platform status" className="mb-5 flex flex-col gap-2 overflow-hidden rounded-xl border border-slate-800 bg-slate-900 px-4 py-2.5 text-xs text-slate-200 shadow-sm md:flex-row md:items-center md:gap-5">
      <p className="flex shrink-0 items-center gap-2 font-semibold text-white">
        <span className="relative flex h-2.5 w-2.5" aria-hidden="true">
          {!reduced && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />}
          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400" />
        </span>
        Live
        <span className="font-normal text-slate-400">· last sync {syncSec < 60 ? `${syncSec} s` : `${Math.round(syncSec / 60)} min`} ago</span>
      </p>
      <dl className="flex flex-wrap gap-x-5 gap-y-1">
        <div className="flex gap-1.5"><dt className="text-slate-400">Institutions connected</dt><dd className="font-semibold tabular-nums text-white">{connected}</dd></div>
        <div className="flex gap-1.5"><dt className="text-slate-400">Credit checks today</dt><dd className="font-semibold tabular-nums text-white" aria-live="off">{formatNumber(inquiries)}</dd></div>
        <div className="flex gap-1.5"><dt className="text-slate-400">New loans reported today</dt><dd className="font-semibold tabular-nums text-white">{formatNumber(reports)}</dd></div>
        {scopeLabel && <div className="flex gap-1.5"><dt className="text-slate-400">Scope</dt><dd className="font-semibold text-white">{scopeLabel}</dd></div>}
      </dl>
      {event && (
        <p className="flex min-w-0 items-center gap-2 text-slate-300 md:ml-auto">
          <Activity className="h-3.5 w-3.5 shrink-0 text-emerald-400" aria-hidden="true" />
          <span key={tick} className={`truncate ${reduced ? '' : 'animate-[fadeIn_.4s_ease-out]'}`}>{event} <span className="text-slate-500">· just now</span></span>
        </p>
      )}
      <style>{'@keyframes fadeIn{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}'}</style>
    </section>
  );
}

/** "Today's briefing": a short narrative written from the figures on the page. */
export function Briefing({ sentences, onKeys }) {
  if (!sentences.length) return null;
  return (
    <section aria-labelledby="briefing-title" className="mb-6 rounded-xl border border-primary-100 bg-gradient-to-br from-primary-50 via-white to-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="briefing-title" className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <Radio className="h-4 w-4 text-primary" aria-hidden="true" /> Today&apos;s briefing
        </h2>
        {onKeys}
      </div>
      <p className="mt-2 max-w-5xl text-sm leading-relaxed text-slate-700">
        {sentences.map((s, i) => <span key={i}>{s}{' '}</span>)}
      </p>
    </section>
  );
}
