import clsx from 'clsx';
import { Link } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { Card } from '@/components/ui';
import { Reveal } from './live';

const DOT = { red: 'bg-red-500', amber: 'bg-amber-500', green: 'bg-emerald-500' };

/**
 * "Your day": a short summary written from the user's own data — what is due and what changed.
 * lines: [{ tone: 'red'|'amber'|'green', text, to? }]
 */
export default function YourDay({ lines, className }) {
  return (
    <Card className={clsx('flex flex-col p-4 sm:p-5', className)}>
      <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
        <span className="rounded-lg bg-warm/20 p-1.5 text-amber-700"><Sparkles className="h-4 w-4" aria-hidden="true" /></span>Your day
      </h2>
      <p className="mt-0.5 text-[11px] text-slate-500">Written from your own work queue — updates as things change.</p>
      <ul className="mt-3 flex-1 space-y-2.5">
        {lines.map((l, i) => (
          <li key={l.text}>
            <Reveal delay={i * 90}>
              <div className="flex items-start gap-2.5 text-sm text-slate-700">
                <span className={clsx('mt-1.5 h-2 w-2 shrink-0 rounded-full', DOT[l.tone] ?? DOT.green)} aria-hidden="true" />
                <span>{l.to ? <Link to={l.to} className="hover:text-primary hover:underline">{l.text}</Link> : l.text}</span>
              </div>
            </Reveal>
          </li>
        ))}
      </ul>
    </Card>
  );
}
