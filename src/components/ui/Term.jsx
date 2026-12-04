import { HelpCircle } from 'lucide-react';
import { gloss } from '@/data/glossary';

/** A technical term with a "?" tooltip from the shared glossary. Falls back to plain text. */
export default function Term({ id, children, className }) {
  const g = gloss(id);
  const label = children ?? g?.term ?? id;
  if (!g) return <span className={className}>{label}</span>;
  return (
    <span className={`inline-flex items-center gap-1 ${className ?? ''}`}>
      {label}
      <span className="group relative inline-flex">
        <HelpCircle className="h-3.5 w-3.5 cursor-help text-slate-400 hover:text-primary" tabIndex={0} aria-label={`${g.term}: ${g.text}`} />
        <span role="tooltip" className="pointer-events-none absolute left-1/2 top-5 z-40 hidden w-60 -translate-x-1/2 rounded-lg bg-slate-900 p-2.5 text-left text-[11px] font-normal normal-case leading-snug tracking-normal text-white shadow-lg group-hover:block group-focus-within:block">
          <b className="block font-semibold">{g.term}</b>{g.text}
        </span>
      </span>
    </span>
  );
}
