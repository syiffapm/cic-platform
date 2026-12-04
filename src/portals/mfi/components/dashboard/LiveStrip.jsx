import { useEffect, useState } from 'react';
import { PulseDot } from './live';

const SYNC_EVERY_MIN = 5;

/**
 * Live connection strip: "Connected to CIC · API healthy · last sync 3 min ago".
 * The sync time ticks on its own and refreshes every few minutes, like the real nightly/real-time feeds.
 * `facts` are short role-specific facts appended after the status.
 */
export default function LiveStrip({ facts = [], healthy = true }) {
  const [syncedAt, setSyncedAt] = useState(() => Date.now() - 3 * 60_000);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => {
      const n = Date.now();
      setNow(n);
      setSyncedAt((s) => (n - s > SYNC_EVERY_MIN * 60_000 ? n : s));
    }, 20_000);
    return () => clearInterval(t);
  }, []);
  const mins = Math.max(0, Math.floor((now - syncedAt) / 60_000));

  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-500" aria-live="off">
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-800">
        <PulseDot tone={healthy ? 'green' : 'amber'} />Connected to CIC
      </span>
      <span>{healthy ? 'API healthy' : 'API slower than usual'}</span>
      <span aria-hidden="true">·</span>
      <span>last sync {mins === 0 ? 'just now' : `${mins} min ago`}</span>
      {facts.map((f) => (<span key={f} className="contents"><span aria-hidden="true">·</span><span>{f}</span></span>))}
    </p>
  );
}
