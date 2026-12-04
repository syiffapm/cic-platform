import clsx from 'clsx';

/** Row of toggle buttons used as a status filter. Counts show in brackets when above zero. */
export default function FilterChips({ options, value, onChange, label }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => {
        const on = value === o.id;
        return (
          <button
            key={o.id}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(o.id)}
            className={clsx('rounded-lg border px-3.5 py-2 text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm',
              on ? 'border-primary bg-primary text-white shadow-sm' : 'border-slate-200 bg-white text-slate-700 hover:border-primary-300 hover:text-primary')}
          >
            {o.label}{o.count ? ` (${o.count})` : ''}
          </button>
        );
      })}
    </div>
  );
}
