import { Link } from 'react-router-dom';
import { ArrowRight, ClipboardList } from 'lucide-react';
import { Badge, StatCard } from '@/components/ui';
import { LICENCE_SLA_DAYS, licenceStatusTone } from '@/data/licensing';
import { useGovAccess } from '@/portals/government/lib/access';
import { slaOf, useLicensingStats } from '../../lib/licensing';
import { TODAY } from '../../lib/util';

/** Status badge for a licence application, coloured by the shared contract. */
export function LicenceStatusBadge({ status }) {
  return <Badge tone={licenceStatusTone(status)}>{status}</Badge>;
}

/** Working days elapsed against the 60-day service standard, with a small bar. */
export function SlaBar({ app }) {
  const s = slaOf(app);
  const bar = { green: 'bg-emerald-500', amber: 'bg-amber-500', red: 'bg-red-500', slate: 'bg-slate-400' }[s.tone];
  return (
    <div className="min-w-[110px]">
      <p className="text-xs tabular-nums text-slate-700"><b className={s.over ? 'text-red-700' : 'text-slate-900'}>{s.days}</b> / {LICENCE_SLA_DAYS} working days</p>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-label={`${s.days} of ${LICENCE_SLA_DAYS} working days used`} aria-valuenow={Math.min(100, s.pct)} aria-valuemin={0} aria-valuemax={100}>
        <div className={`h-full rounded-full ${bar}`} style={{ width: `${Math.min(100, s.pct)}%` }} />
      </div>
    </div>
  );
}

/** Four KPI cards for the licensing pipeline (MFI management overview, licence list). */
export function LicensingKpis({ className = 'mb-6' }) {
  const s = useLicensingStats();
  return (
    <div className={`grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4 ${className}`}>
      <StatCard label="Applications open" value={s.open} icon={ClipboardList} tone="navy" note={s.overSla ? `${s.overSla} past the ${LICENCE_SLA_DAYS}-day standard` : `All within the ${LICENCE_SLA_DAYS}-day standard`}
        definition="Licence applications submitted and not yet decided or withdrawn" asOf={TODAY} />
      <StatCard label="Average days open" value={`${s.avgDays} d`} tone="warm" definition={`Average working days since submission of the open applications (service standard ${LICENCE_SLA_DAYS} working days)`} asOf={TODAY} />
      <StatCard label="Awaiting decision" value={s.recommended} tone="violet" definition="Applications recommended by the licensing officer and waiting for the Director FRD / Governor" asOf={TODAY} />
      <StatCard label="Decisions in 2026" value={s.decisions} tone="green" note={`${s.issued} licences issued · ${s.rejected} rejected`} definition="Licence applications approved or rejected this calendar year" asOf={TODAY} />
    </div>
  );
}

/** One-line link from the institution register to the application pipeline. */
export function ApplicationsInProgressLink() {
  const { can } = useGovAccess();
  const s = useLicensingStats();
  if (!can('gov.institutions', 'read')) return null;
  return (
    <Link to="/gov/licensing" className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-primary-100 bg-primary-50 px-4 py-2.5 text-sm text-slate-700 hover:border-primary-300">
      <ClipboardList className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
      <span>New licence applications in progress: <b className="text-slate-900">{s.open}</b></span>
      {s.recommended > 0 && <Badge tone="violet">{s.recommended} awaiting decision</Badge>}
      <span className="ml-auto inline-flex items-center gap-1 font-medium text-primary">Open licence applications <ArrowRight className="h-4 w-4" aria-hidden="true" /></span>
    </Link>
  );
}
