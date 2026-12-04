import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Cell, Legend, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ArrowRight, Banknote, Plug, Radio } from 'lucide-react';
import clsx from 'clsx';
import { AS_OF } from '@/data/kpis';
import { formatNumber } from '@/lib/format';
import { Badge, Card, CardBody, CardHeader, Term } from '@/components/ui';
import ChartCard from '@/portals/government/components/ChartCard';
import { C, axis, axisLabel, legend, tooltip } from '../../lib/chart';
import { GRANULARITY_NOTE, REPORTING_STATUS } from '../../data/executive';
import { PeriodToggle } from './DashboardCharts';
import { CountUp } from './Live';

const mmkM = (v) => `${(v / 1e6).toLocaleString(undefined, { maximumFractionDigits: 1 })} M`;
const mmkBn = (v) => `${(v / 1e9).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} bn`;

/** GOV-3: state revenue (fees collected by CIC) against the annual target. */
export function RevenuePanel({ monthly, ytd, target, byInst, billableYtd, elapsed }) {
  const pct = target ? Math.round((ytd / target.target) * 100) : null;
  const pace = Math.round(elapsed * 100);
  const onPace = pct != null && pct >= pace;
  const monthlyTarget = target ? target.target / 12 : null;
  const max = Math.max(...byInst.map((r) => r.revenue), 1);
  return (
    <Card id="revenue" className="scroll-mt-24">
      <CardHeader
        icon={Banknote}
        title={<Term id="revenue">Revenue collected</Term>}
        subtitle={`Fees paid by institutions for credit reports, financial year 2026 · as of ${AS_OF}`}
        action={<Badge tone="green">Verified · invoiced</Badge>}
      />
      <CardBody>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,240px)_minmax(0,1fr)_minmax(0,280px)]">
          <div>
            <p className="text-xs font-medium text-slate-500">Collected so far this year</p>
            <p className="mt-1 text-3xl font-bold tracking-tight text-slate-900"><CountUp value={ytd} format={(v) => mmkBn(v)} /> <span className="text-sm font-medium text-slate-500">MMK</span></p>
            {target && (
              <>
                <div className="mt-3 flex items-center justify-between text-xs">
                  <span className="text-slate-500">Annual target {mmkBn(target.target)} MMK</span>
                  <span className="font-semibold text-slate-900">{pct}%</span>
                </div>
                <div className="relative mt-1.5 h-2.5 rounded-full bg-slate-100" role="progressbar" aria-label="Revenue achieved against annual target" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
                  <div className={clsx('h-full rounded-full', onPace ? 'bg-emerald-500' : 'bg-amber-500')} style={{ width: `${Math.min(100, pct)}%` }} />
                  <span className="absolute -top-1 w-0.5 bg-slate-700" style={{ left: `${pace}%`, height: 18 }} aria-hidden="true" />
                </div>
                <p className={clsx('mt-2 text-xs font-medium', onPace ? 'text-emerald-700' : 'text-amber-700')}>
                  {onPace ? 'On track' : 'Behind plan'}: {pace}% of the year has passed (black mark).
                  {!onPace && ` About ${mmkBn(target.target * elapsed - ytd)} MMK below the expected level.`}
                </p>
              </>
            )}
            <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-3 text-xs">
              <div><dt className="text-slate-500"><Term id="inquiries">Billable checks</Term></dt><dd className="mt-0.5 text-sm font-semibold text-slate-900">{formatNumber(billableYtd)}</dd></div>
              <div><dt className="text-slate-500">Average per check</dt><dd className="mt-0.5 text-sm font-semibold text-slate-900">{formatNumber(Math.round(ytd / Math.max(1, billableYtd)))} MMK</dd></div>
            </dl>
          </div>

          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500">Revenue per month, MMK millions · dashed line = monthly share of the target</p>
            <div className="mt-2 h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthly} margin={{ top: 8, right: 8, left: 0, bottom: 16 }}>
                  <CartesianGrid stroke={C.grid} vertical={false} />
                  <XAxis dataKey="month" {...axis} interval={1} label={axisLabel('Month')} />
                  <YAxis {...axis} width={48} tickFormatter={(v) => Math.round(v / 1e6)} label={axisLabel('MMK M', true)} />
                  <Tooltip {...tooltip} formatter={(v) => [`${mmkM(v)} MMK`, 'Revenue']} />
                  {monthlyTarget && <ReferenceLine y={monthlyTarget} stroke={C.slate} strokeDasharray="4 4" />}
                  <Bar dataKey="revenue" radius={[4, 4, 0, 0]} maxBarSize={26}>
                    {monthly.map((m) => <Cell key={m.month} fill={m.fy2026 ? C.navy : '#cbd5e1'} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <p className="text-[11px] text-slate-500">Grey bars: previous financial year. Source: CIC billing ledger.</p>
          </div>

          <div>
            <p className="text-xs font-medium text-slate-500">Top paying institutions (this year)</p>
            <ul className="mt-2 space-y-2.5">
              {byInst.slice(0, 6).map((r) => (
                <li key={r.id}>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="min-w-0 truncate font-medium text-slate-800">{r.short} <span className="font-normal text-slate-500">· {r.tier}</span></span>
                    <span className="shrink-0 tabular-nums text-slate-700">{mmkM(r.revenue)} · <b className="text-slate-900">{Math.round(r.share * 100)}%</b></span>
                  </div>
                  <div className="mt-1 h-1.5 rounded-full bg-slate-100" aria-hidden="true"><div className="h-1.5 rounded-full bg-teal" style={{ width: `${(r.revenue / max) * 100}%` }} /></div>
                </li>
              ))}
            </ul>
            {byInst.length > 6 && <p className="mt-2 text-[11px] text-slate-500">+ {byInst.length - 6} more institutions</p>}
          </div>
        </div>
      </CardBody>
    </Card>
  );
}

/** GOV-4: inquiry & reporting activity — who uses the registry and who is late reporting new loans. */
export function InquiryActivity({ getSeries, lagging, apiPct, noHit, reporting24h }) {
  const [g, setG] = useState('day');
  const data = getSeries(g);
  return (
    <Card id="activity" className="scroll-mt-24">
      <CardHeader
        icon={Radio}
        title="Credit checks & reporting activity"
        subtitle={`Credit checks by channel and new-loan reporting · ${GRANULARITY_NOTE[g]}`}
        action={<PeriodToggle value={g} onChange={setG} label="Activity period" />}
      />
      <CardBody>
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
          <div className="min-w-0">
            <dl className="mb-3 grid grid-cols-3 gap-3 text-xs">
              <div className="rounded-lg bg-slate-50 p-3"><dt className="text-slate-500">Checks by system link (API)</dt><dd className="mt-0.5 text-lg font-bold text-slate-900">{apiPct}%</dd></div>
              <div className="rounded-lg bg-slate-50 p-3"><dt className="text-slate-500"><Term id="noHit">No-hit rate</Term></dt><dd className="mt-0.5 text-lg font-bold text-slate-900">{noHit}%</dd></div>
              <div className="rounded-lg bg-slate-50 p-3"><dt className="text-slate-500"><Term id="reporting24h">Reported &lt; 24 h</Term></dt><dd className="mt-0.5 text-lg font-bold text-slate-900">{reporting24h}%</dd></div>
            </dl>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data} margin={{ top: 4, right: 8, left: 0, bottom: 16 }}>
                  <CartesianGrid stroke={C.grid} vertical={false} />
                  <XAxis dataKey="label" {...axis} interval={g === 'day' ? 4 : g === 'week' ? 1 : 0} label={axisLabel(g === 'day' ? 'Day' : g === 'week' ? 'Week' : 'Month')} />
                  <YAxis {...axis} width={48} tickFormatter={(v) => (v >= 1000 ? `${Math.round(v / 100) / 10}k` : v)} label={axisLabel('Checks', true)} />
                  <Tooltip {...tooltip} formatter={(v, n) => [formatNumber(v), n]} />
                  <Legend {...legend} verticalAlign="top" height={24} />
                  <Bar dataKey="api" name="System link (API)" stackId="a" fill={C.navy} maxBarSize={22} />
                  <Bar dataKey="portal" name="Web portal" stackId="a" fill={C.teal} radius={[3, 3, 0, 0]} maxBarSize={22} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <p className="mt-1 text-right text-[11px] text-slate-500">Source: CIC inquiry log · aggregated, no personal data</p>
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-700">Not reporting new loans within 24 hours</p>
            <p className="text-[11px] text-slate-500">Share of last month&apos;s new loans reported on time · Estimate</p>
            {lagging.length === 0 ? (
              <p className="mt-3 rounded-lg bg-emerald-50 p-3 text-xs text-emerald-800">All institutions in view report within 24 hours.</p>
            ) : (
              <ul className="mt-2 divide-y divide-slate-100">
                {lagging.map((r) => (
                  <li key={r.id}>
                    <Link to={`/gov/mfi/${r.id}`} className="flex items-center justify-between gap-2 rounded px-1 py-2 text-xs hover:bg-slate-50">
                      <span className="flex min-w-0 items-center gap-2">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: REPORTING_STATUS[r.status].bg }} aria-hidden="true" />
                        <span className="truncate font-medium text-slate-800">{r.short}</span>
                        <span className="text-slate-500">{r.channel === 'API' ? 'API' : 'Batch files'}</span>
                      </span>
                      <span className="shrink-0 font-semibold tabular-nums text-slate-900">{r.within24h}%</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <Link to="/gov/compliance" className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">Reporting compliance <ArrowRight className="h-3 w-3" /></Link>
          </div>
        </div>
      </CardBody>
    </Card>
  );
}

/** Secondary "Risk indicators" strip below the headline tiles. items: [{ label, termId, value, note, tone, to }] */
export function RiskStrip({ items }) {
  if (!items.length) return null;
  return (
    <section aria-label="Risk indicators" className="mt-4 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <p className="shrink-0 text-[11px] font-semibold uppercase tracking-wide text-slate-500">Risk indicators</p>
        <ul className="grid flex-1 grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3 lg:flex lg:flex-wrap lg:gap-x-12">
          {items.map((it) => {
            const inner = (
              <>
                <span className="block text-[11px] text-slate-500">{it.termId ? <Term id={it.termId}>{it.label}</Term> : it.label}</span>
                <span className="flex items-baseline gap-1.5">
                  <span className={clsx('text-base font-bold tabular-nums', it.tone === 'bad' ? 'text-red-700' : it.tone === 'warn' ? 'text-amber-700' : 'text-slate-900')}>{it.value}</span>
                  {it.note && <span className="text-[11px] text-slate-500">{it.note}</span>}
                </span>
              </>
            );
            return <li key={it.label} className="min-w-0">{it.to ? <Link to={it.to} className="block rounded-md px-1 hover:bg-slate-50">{inner}</Link> : <div className="px-1">{inner}</div>}</li>;
          })}
        </ul>
      </div>
    </section>
  );
}

/** Legend + institution list for the "Reporting status" map layer (GOV-5). */
export function ReportingPanel({ institutions }) {
  return (
    <div className="flex flex-col gap-4 text-sm">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">What the colours mean</p>
        <ul className="mt-2 space-y-1.5 text-[11px] text-slate-600">
          {Object.entries(REPORTING_STATUS).map(([k, s]) => (
            <li key={k} className="flex items-start gap-2"><span className="mt-0.5 h-3 w-3 shrink-0 rounded-sm" style={{ background: s.bg }} aria-hidden="true" /><span><b className="text-slate-800">{s.label}</b> — {s.text}</span></li>
          ))}
        </ul>
      </div>
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Institutions</p>
        <ul className="mt-2 max-h-64 space-y-1 overflow-y-auto pr-1">
          {institutions.map((r) => (
            <li key={r.id}>
              <Link to={`/gov/mfi/${r.id}`} className="flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-xs hover:bg-white">
                <span className="flex min-w-0 items-center gap-1.5 font-medium text-slate-800">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: REPORTING_STATUS[r.status].bg }} aria-hidden="true" />
                  <span className="truncate">{r.short}</span>
                  <Plug className={clsx('h-3 w-3 shrink-0', r.channel === 'API' ? 'text-emerald-600' : 'text-slate-300')} aria-label={r.channel === 'API' ? 'Connected by API' : 'Batch files'} />
                </span>
                <span className="shrink-0 tabular-nums text-slate-600">{r.within24h}% &lt; 24 h</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <p className="text-[11px] text-slate-500">Estimate from ingestion timestamps · Source: CIC data warehouse · As of {AS_OF}</p>
    </div>
  );
}
