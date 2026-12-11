import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Keyboard } from 'lucide-react';
import { AS_OF, kpi, SECTOR_TREND } from '@/data/kpis';
import { achievement } from '@/data/kpiTargets';
import { useStore } from '@/context/StoreContext';
import { formatMMK, formatNumber } from '@/lib/format';
import { Card, CardBody, CardHeader, KpiTile, Term } from '@/components/ui';
import { MyWorkStrip } from '@/portals/government/components/MyWork';
import { useGovAccess, useRegionScope } from '@/portals/government/lib/access';
import FilterBar from '../../components/overview/FilterBar';
import useExecutiveData, { DEFAULT_FILTERS } from '../../components/overview/useExecutiveData';
import { AlertSummary, DisputeSla, Par30Chart, TopRiskList, TrendChart } from '../../components/overview/DashboardCharts';
import { InquiryActivity, ReportingPanel, RevenuePanel, RiskStrip } from '../../components/overview/ExecutivePanels';
import { Briefing, CountUp, LiveStatusStrip } from '../../components/overview/Live';
import RegionMap from '../../components/RegionMap';
import RegionalPanel from '../../components/overview/RegionalPanel';
import { TOWNSHIP_REGIONS, TOWNSHIP_STATS } from '../../data/townships';
import {
  BILLABLE_YTD, COVERAGE_TREND, FY_ELAPSED, INSTITUTION_REPORTING, MONTHLY, REPORTING24H_TREND, REPORTING_STATUS,
  REVENUE_MONTHLY, REVENUE_SHARE, regionReporting, reportingStatus, seriesFor,
} from '../../data/executive';
import { ExportButtons } from '../../components/common';
import { par30Tone } from '../../lib/chart';
import { downloadCsv, round } from '../../lib/util';
import { dashboardProfile } from '../../components/overview/profile';
import { CitizenActivity, GovernmentAttention } from '../../components/overview/SectorPanels';

const pctChange = (a, b) => (b ? Math.round(((a - b) / b) * 1000) / 10 : null);
const greeting = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };
const TODAY = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

export default function ExecutiveDashboard() {
  const { user, role, can } = useGovAccess();
  const { logAudit, kpiTargets = [], institutions = [] } = useStore();
  const { regions: scopeRegions, label: scopeLabel } = useRegionScope();
  const profile = dashboardProfile(role?.id, can);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [selected, setSelected] = useState(null);
  const [layer, setLayer] = useState('par30');
  const d = useExecutiveData(filters, scopeRegions);
  const k = d.kpis;
  const target = useCallback((id) => kpiTargets.find((t) => t.id === id), [kpiTargets]);
  const navigate = useNavigate();
  const location = useLocation();

  // Jump to a panel when a tile links to "#revenue", "#map" … (and on first load with a hash).
  useEffect(() => {
    if (!location.hash) return;
    const id = location.hash.slice(1);
    if (id === 'map-reporting') setLayer('reporting');
    const el = document.getElementById(id === 'map-reporting' ? 'map' : id);
    if (el) el.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  }, [location.hash, location.key]);

  /* ---------- derived figures ---------- */
  const scopeIds = d.scopeIds;
  const revShare = useMemo(() => [...scopeIds].reduce((s, id) => s + (REVENUE_SHARE[id] ?? 0), 0), [scopeIds]);
  const revenueMonthly = useMemo(() => REVENUE_MONTHLY.map((m) => ({ ...m, revenue: Math.round(m.revenue * revShare) })), [revShare]);
  const revenueYtd = revenueMonthly.filter((m) => m.fy2026).reduce((s, m) => s + m.revenue, 0);
  const revenueByInst = useMemo(() => {
    const ytdAll = REVENUE_MONTHLY.filter((m) => m.fy2026).reduce((s, m) => s + m.revenue, 0);
    return d.scopeInst.filter((i) => REVENUE_SHARE[i.id]).map((i) => ({ id: i.id, short: i.short, tier: i.tier, revenue: Math.round(ytdAll * REVENUE_SHARE[i.id]), share: REVENUE_SHARE[i.id] / (revShare || 1) }))
      .sort((a, b) => b.revenue - a.revenue);
  }, [d.scopeInst, revShare]);

  const reportingRows = useMemo(() => d.scopeInst.filter((i) => INSTITUTION_REPORTING[i.id]).map((i) => {
    const r = INSTITUTION_REPORTING[i.id];
    return { id: i.id, short: i.short, name: i.name, portfolio: i.portfolio, ...r, status: reportingStatus(r) };
  }).sort((a, b) => a.within24h - b.within24h), [d.scopeInst]);
  // Simple average over institutions that are allowed to lend (suspended / revoked excluded).
  const rep24 = (() => {
    const active = reportingRows.filter((r) => d.scopeInst.find((i) => i.id === r.id)?.status !== 'Suspended');
    return active.length ? round(active.reduce((s, r) => s + r.within24h, 0) / active.length) : 0;
  })();
  const lagging = reportingRows.filter((r) => r.status !== 'green');
  const connected = reportingRows.filter((r) => r.channel === 'API').length;

  const inqNow = Math.round(kpi('inquiries').value * d.share);
  const inqSpark = SECTOR_TREND.map((m) => Math.round(m.inquiries * 1000 * d.share));
  const borrowerSpark = SECTOR_TREND.map((m) => Math.round(m.borrowers * 1000 * d.share));
  const oiSpark = Array.from({ length: 12 }, (_, i) => Math.round(k.overIndebted * (1 - 0.011 * (11 - i))));
  const repSpark = REPORTING24H_TREND.map((v) => round(v + (rep24 - REPORTING24H_TREND[11])));
  const covSpark = COVERAGE_TREND.map((v) => Math.max(0, Math.round(v * (k.licensed / 11))));
  const parSpark = d.trend.length >= 2 ? SECTOR_TREND.map((m) => round(m.par30 + (k.par30 - kpi('par30').value))) : null;
  const last = MONTHLY[MONTHLY.length - 1];
  const apiPct = Math.round((last.api / last.inquiries) * 100);

  const getSeries = useCallback((g) => {
    const offset = k.par30 - kpi('par30').value;
    if (g === 'month') {
      const months = d.trend.length;
      return MONTHLY.slice(-months).map((m) => ({ ...m, portfolio: Math.round(m.portfolio * d.share), par30: round(Math.max(0.3, m.par30 + offset)), api: Math.round(m.api * d.share), portal: Math.round(m.portal * d.share) }));
    }
    return seriesFor(g).map((m) => ({ ...m, portfolio: Math.round(m.portfolio * d.share), par30: round(Math.max(0.3, m.par30 + offset)), api: Math.round(m.api * d.share), portal: Math.round(m.portal * d.share) }));
  }, [d.share, d.trend.length, k.par30]);

  /* ---------- headline tiles (GOV-1) ---------- */
  const tileDefs = {
    revenue: () => {
      const t = target('revenue');
      const m = revenueMonthly;
      return {
        label: 'Revenue collected (this year)', termId: 'revenue', value: <CountUp value={revenueYtd / 1e9} format={(v) => v.toFixed(2)} />, unit: 'bn MMK',
        target: t ? `${(t.target / 1e9).toFixed(2)} bn` : null, pct: achievement(revenueYtd, t), delta: pctChange(m[11].revenue, m[10].revenue), deltaLabel: 'Oct vs Sep',
        spark: m.map((x) => x.revenue), meaning: `Fees institutions paid for credit reports; ${Math.round(FY_ELAPSED * 100)}% of the year has passed`, status: 'verified', to: '#revenue',
      };
    },
    inquiries: () => {
      const t = target('inquiries');
      return {
        label: 'Credit checks this month', termId: 'inquiries', value: <CountUp value={inqNow} />, target: t ? formatNumber(Math.round(t.target * d.share)) : null,
        pct: t ? achievement(inqNow, { ...t, target: t.target * d.share }) : null, delta: pctChange(inqSpark[11], inqSpark[10]), deltaLabel: 'vs Sep',
        spark: inqSpark, meaning: 'Lenders looking up a borrower before lending (October)', status: 'verified', to: '#activity',
      };
    },
    coverage: () => {
      // Same definition as the public site: licensed institutions that are not revoked and hold an
      // active portfolio, against the coverage target ("11 of 14"). On-time reporting is shown separately.
      const t = target('coverage');
      const filtered = !!(scopeRegions || filters.region || filters.tier || filters.product);
      return {
        label: 'Licensed institutions reporting', termId: 'coverage',
        value: <><CountUp value={k.licensed} />{!filtered && t && <span className="text-base font-semibold text-slate-400"> of {t.target}</span>}</>,
        target: !filtered && t ? `${t.target}` : null, pct: !filtered ? achievement(k.licensed, t) : null,
        delta: pctChange(covSpark[11], covSpark[5]), deltaLabel: 'vs 6 months ago', spark: covSpark,
        meaning: `Reporting on time: ${k.reporting} of ${k.licensed}${filtered && t ? ` · national target ${t.target}` : ''}`, status: 'verified', to: '/gov/compliance',
      };
    },
    borrowers: () => {
      const t = target('borrowers');
      return {
        label: 'Borrowers covered', termId: 'borrowers', value: <CountUp value={k.borrowers} />, target: t ? formatNumber(Math.round(t.target * d.share)) : null,
        pct: t ? achievement(k.borrowers, { ...t, target: t.target * d.share }) : null, delta: pctChange(borrowerSpark[11], borrowerSpark[10]), deltaLabel: 'vs Sep',
        spark: borrowerSpark, meaning: 'People with at least one active loan on record', status: 'verified', to: '/gov/census',
      };
    },
    overIndebted: () => {
      const t = target('overIndebted');
      const scaledT = t ? { ...t, target: Math.round(t.target * (d.share < 0.999 ? d.share : 1)) } : null;
      return {
        label: 'Over-indebted borrowers', termId: 'overIndebted', value: <CountUp value={k.overIndebted} />, target: scaledT ? `≤ ${formatNumber(scaledT.target)}` : null,
        pct: achievement(k.overIndebted, scaledT), direction: 'down', delta: pctChange(oiSpark[11], oiSpark[10]), deltaLabel: 'vs Sep',
        spark: oiSpark, meaning: 'Lower is better: 3+ loans or repayments above half of income', status: 'verified', to: '/gov/over-indebtedness',
      };
    },
    reporting24h: () => {
      const t = target('reporting24h');
      return {
        label: 'New loans reported within 24 h', termId: 'reporting24h', value: <CountUp value={rep24} format={(v) => v.toFixed(1)} />, unit: '%', target: t ? `${t.target}%` : null,
        pct: achievement(rep24, t), delta: pctChange(repSpark[11], repSpark[10]), deltaLabel: 'vs Sep',
        spark: repSpark, meaning: `${lagging.length} institution${lagging.length === 1 ? '' : 's'} still late or batch-only`, status: 'estimate', to: '#map-reporting',
      };
    },
    par30: () => {
      const t = target('par30');
      return {
        label: 'PAR30', termId: 'par30', value: <CountUp value={k.par30} format={(v) => v.toFixed(1)} />, unit: '%', target: t ? `≤ ${t.target}%` : null,
        pct: achievement(k.par30, t), direction: 'down', delta: parSpark ? pctChange(parSpark[11], parSpark[10]) : null, deltaLabel: 'vs Sep',
        spark: parSpark, meaning: 'Lower is better: share of money lent 30+ days late', status: 'verified', to: '/gov/prudential',
      };
    },
    disputeSla: () => {
      const t = target('disputeSla');
      const v = kpi('disputeSla').value;
      return {
        label: 'Disputes closed on time', termId: 'disputeSla', value: <CountUp value={v} format={(x) => x.toFixed(1)} />, unit: '%', target: t ? `${t.target}%` : null,
        pct: achievement(v, t), delta: 1.2, deltaLabel: 'vs Sep', spark: [86.1, 86.9, 87.4, 88.0, 88.2, 88.9, 89.3, 89.8, 90.1, 90.4, 90.3, v],
        meaning: `${k.disputesOpen} disputes open now`, status: 'verified', to: '/gov/disputes',
      };
    },
  };
  const tiles = profile.tiles.map((id) => ({ id, ...tileDefs[id]() }));

  const riskItems = [
    { id: 'par30', label: 'PAR30', termId: 'par30', value: `${k.par30}%`, note: 'ceiling 3%', tone: k.par30 > 5 ? 'bad' : k.par30 > 3 ? 'warn' : null, to: '/gov/prudential' },
    { id: 'npl', label: 'NPL ratio', termId: 'npl', value: `${k.npl}%`, note: 'seriously late', tone: k.npl > 3 ? 'warn' : null, to: '/gov/prudential' },
    { id: 'portfolio', label: 'Gross portfolio', termId: 'portfolio', value: formatMMK(k.portfolio, { compact: true }), to: '/gov/prudential' },
    { id: 'ews', label: 'Early-warning alerts open', termId: 'ews', value: formatNumber(d.alertsOpen), note: 'awaiting triage', tone: d.alertsOpen > 5 ? 'warn' : null, to: '/gov/ews' },
    { id: 'disputes', label: 'Disputes open', termId: 'disputeSla', value: formatNumber(k.disputesOpen), to: '/gov/disputes' },
    { id: 'disputeSla', label: 'Closed on time', termId: 'disputeSla', value: `${kpi('disputeSla').value}%`, note: 'target 95%', tone: 'warn', to: '/gov/disputes' },
  ].filter((r) => profile.risk.includes(r.id));

  /* ---------- briefing ---------- */
  const briefing = useMemo(() => {
    if (!profile.briefing) return [];
    const out = [];
    const t = target('revenue');
    if (profile.tiles.includes('revenue') && t) {
      const pct = achievement(revenueYtd, t);
      out.push(`Revenue has reached ${(revenueYtd / 1e9).toFixed(2)} bn MMK, ${pct}% of the annual target with ${Math.round(FY_ELAPSED * 100)}% of the year gone — ${pct >= FY_ELAPSED * 100 ? 'on track' : 'behind plan'}.`);
    }
    out.push(`Credit checks grew ${pctChange(inqSpark[11], inqSpark[10])}% in October to ${formatNumber(inqNow)}, and ${formatNumber(k.borrowers)} borrowers are now covered${scopeRegions ? ` in ${scopeLabel}` : ''}.`);
    if (lagging.length) out.push(`${lagging.filter((r) => r.status === 'red').map((r) => r.short).join(', ') || lagging[0].short} ${lagging.filter((r) => r.status === 'red').length > 1 ? 'are' : 'is'} late reporting new loans (sector ${rep24}% within 24 h against ${target('reporting24h')?.target ?? 95}%).`);
    const worst = d.topRisk[0];
    if (worst) out.push(`Highest risk: ${worst.short ?? worst.name} with PAR30 at ${worst.par30}%; sector PAR30 is ${k.par30}% and ${k.overIndebted > (target('overIndebted')?.target ?? Infinity) ? 'over-indebtedness is above its ceiling' : 'over-indebtedness is within its ceiling'}.`);
    return out;
  }, [profile, target, revenueYtd, inqSpark, inqNow, k, lagging, rep24, d.topRisk, scopeRegions, scopeLabel]);

  /* ---------- export & shortcuts ---------- */
  const exportCsv = () => {
    const rows = [
      ...tiles.map((t) => ({ section: 'KPI', item: t.label, value: t.id === 'revenue' ? revenueYtd : t.id === 'inquiries' ? inqNow : t.id === 'coverage' ? `${k.licensed} of ${target('coverage')?.target ?? '—'} (on time ${k.reporting})` : t.id === 'borrowers' ? k.borrowers : t.id === 'overIndebted' ? k.overIndebted : t.id === 'reporting24h' ? rep24 : t.id === 'par30' ? k.par30 : kpi('disputeSla').value, target: t.target ?? '', asOf: AS_OF })),
      ...d.trend.map((m) => ({ section: 'Trend', item: m.month, value: `portfolio ${m.portfolio} bn; PAR30 ${m.par30}%`, target: '', asOf: AS_OF })),
      ...d.byArea.map((r) => ({ section: 'By area', item: r.name, value: `${r.portfolio} bn; PAR30 ${r.par30}%`, target: '', asOf: AS_OF })),
    ];
    downloadCsv(`executive-dashboard-${AS_OF.replace(/ /g, '')}.csv`, rows);
    logAudit({ actor: user.name, role: user.role, tenant: 'CBM', action: 'REPORT_EXPORT', module: 'Executive dashboard', target: JSON.stringify(filters), outcome: 'Success' });
  };

  const shortcuts = [profile.revenue && ['R', 'revenue', 'Revenue'], !profile.noTrends && ['T', 'trend', 'Trend'], ['M', 'map', 'Map'], profile.activity && ['A', 'activity', 'Activity']].filter(Boolean);
  useEffect(() => {
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || /input|select|textarea/i.test(e.target.tagName) || e.target.isContentEditable) return;
      const hit = shortcuts.find(([key]) => key.toLowerCase() === e.key.toLowerCase());
      if (hit) { e.preventDefault(); navigate({ hash: hit[1] }); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const sel = TOWNSHIP_STATS.find((t) => t.code === selected);
  const dimmed = useCallback((t) => (!!filters.region && t.region !== filters.region) || (!!scopeRegions && !scopeRegions.includes(t.region)), [filters.region, scopeRegions]);
  const keysHint = (
    <p className="hidden items-center gap-1.5 text-[11px] text-slate-500 md:flex">
      <Keyboard className="h-3.5 w-3.5" aria-hidden="true" /> Jump to:
      {shortcuts.map(([key, , label]) => <span key={key}><kbd className="rounded border border-slate-300 bg-white px-1 font-mono text-[10px] text-slate-700">{key}</kbd> {label}</span>)}
    </p>
  );

  return (
    <div>
      {/* 1 · Title & greeting first */}
      <header className="mb-5 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-teal-700">{TODAY} · monthly data as of {AS_OF}</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Executive dashboard</h1>
          <p className="mt-1 max-w-3xl text-sm text-slate-500">
            {greeting()}, {user?.name?.split(' ').slice(0, 3).join(' ')}. {profile.intro}{scopeRegions ? ` Showing your regions only: ${scopeLabel}.` : ''}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2"><ExportButtons onCsv={exportCsv} /></div>
      </header>

      <LiveStatusStrip institutions={d.scopeInst} connected={`${connected} of ${reportingRows.length}`} scopeLabel={scopeRegions ? scopeLabel : null} share={d.share} />

      {profile.briefing && <Briefing sentences={briefing} onKeys={keysHint} />}

      <FilterBar value={filters} onChange={setFilters} share={d.share} regions={scopeRegions ?? TOWNSHIP_REGIONS} />

      {/* 2 · Headline KPIs vs target */}
      <section aria-labelledby="kpi-title">
        <h2 id="kpi-title" className="sr-only">Headline indicators against target</h2>
        <div className={`grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 ${tiles.length >= 6 ? 'lg:grid-cols-3 2xl:grid-cols-6' : 'lg:grid-cols-3'}`}>
          {tiles.map(({ id, ...t }) => (
            <KpiTile key={id} {...t} asOf={undefined} className="h-full" />
          ))}
        </div>
      </section>
      <RiskStrip items={riskItems} />

      {profile.myWork && <MyWorkStrip title={profile.myWorkTitle} />}

      {(profile.attention || profile.citizen) && (
        <section className="mt-8">
          <SectionTitle title={profile.attention ? 'Decisions & citizen activity' : 'Citizen & sector activity'} note={profile.attention ? 'What is waiting for a decision, and how citizens use the registry' : 'How citizens use the registry themselves'} />
          <div className={`grid grid-cols-1 gap-6 ${profile.attention && profile.citizen ? 'xl:grid-cols-2' : ''}`}>
            {profile.attention && <GovernmentAttention />}
            {profile.citizen && <CitizenActivity />}
          </div>
        </section>
      )}

      {/* 3 · Revenue */}
      {profile.revenue && (
        <section className="mt-8">
          <SectionTitle title="State revenue" note="Is CIC on track to meet its revenue target?" />
          <RevenuePanel monthly={revenueMonthly} ytd={revenueYtd} target={target('revenue')} byInst={revenueByInst} billableYtd={Math.round(BILLABLE_YTD * revShare)} elapsed={FY_ELAPSED} />
        </section>
      )}

      {/* 4 · Trends */}
      {!profile.noTrends && <section id="trend" className="mt-8 scroll-mt-24">
        <SectionTitle title="Trends" note="Is the sector growing safely?" />
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <TrendChart getSeries={getSeries} />
          <Par30Chart getSeries={getSeries} />
        </div>
      </section>}

      {profile.activity && (
        <section className="mt-8">
          <SectionTitle title="Credit checks & reporting" note="Are institutions using the registry and reporting new loans on time?" />
          <InquiryActivity getSeries={getSeries} lagging={lagging} apiPct={apiPct} noHit={last.noHit} reporting24h={rep24} />
        </section>
      )}

      {/* 5 · Map & who is lagging */}
      <section className="mt-8">
        <SectionTitle title="Regions & institutions" note="Where is risk building, and who is lagging?" />
        <div className={`grid grid-cols-1 gap-6 ${profile.topRisk ? 'xl:grid-cols-3' : ''}`}>
          <Card id="map" className={`scroll-mt-24 ${profile.topRisk ? 'xl:col-span-2' : ''}`}>
            <CardHeader
              title={layer === 'par30' ? <>Regional map — <Term id="par30">PAR30</Term></> : <>Regional map — <Term id="reporting24h">reporting status</Term></>}
              subtitle={layer === 'par30' ? 'States and regions shaded by PAR30. Select a region to see its townships.' : 'Green = connected by API and reporting within 24 hours · amber = batch files only · red = late.'}
              action={!profile.noReportingLayer && (
                <div role="group" aria-label="Map layer" className="flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs">
                  {[['par30', 'PAR30'], ['reporting', 'Reporting status']].map(([id, text]) => (
                    <button key={id} type="button" aria-pressed={layer === id} onClick={() => setLayer(id)}
                      className={`whitespace-nowrap rounded-md px-2.5 py-1 font-medium ${layer === id ? 'bg-primary text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'}`}>{text}</button>
                  ))}
                </div>
              )}
            />
            <CardBody>
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_280px]">
                <div className="min-w-0">
                  <RegionMap
                    townships={TOWNSHIP_STATS}
                    dimmed={dimmed}
                    styleKey={layer}
                    height={480}
                    regionTone={(r) => (layer === 'par30' ? par30Tone(r.par30) : REPORTING_STATUS[regionReporting(r.region)?.status] ?? { bg: '#e2e8f0' })}
                    regionMetric={(r) => {
                      if (layer === 'par30') return `PAR30 ${r.par30}% · portfolio ${r.portfolio} bn MMK`;
                      const rr = regionReporting(r.region);
                      return rr ? `${REPORTING_STATUS[rr.status].label} · ${rr.within24h}% of new loans reported within 24 h · ${rr.apiShare}% by API` : 'No reporting data';
                    }}
                    onRegionSelect={(region) => { const r = region === 'Mandalay' && filters.region === 'Nay Pyi Taw' ? 'Nay Pyi Taw' : region; if (!TOWNSHIP_REGIONS.includes(r) || (scopeRegions && !scopeRegions.includes(r))) return; setFilters((f) => ({ ...f, region: f.region === r ? '' : r })); setSelected(null); }}
                    selectedRegion={filters.region}
                  />
                  {sel && layer === 'par30' && (
                    <div className="mt-3 rounded-lg border border-slate-200 bg-white p-3 text-xs">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <p className="text-sm font-semibold text-slate-900">{sel.name} <span className="font-normal text-slate-500">· {sel.region}</span></p>
                        <button type="button" onClick={() => setSelected(null)} className="text-[11px] text-slate-500 hover:text-primary">Clear</button>
                      </div>
                      <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5 sm:grid-cols-5">
                        {[['PAR30', `${sel.par30}% · ${par30Tone(sel.par30).label}`], ['Borrowers', formatNumber(sel.borrowers)], ['Portfolio', `${sel.portfolio} bn MMK`], ['3+ active loans', formatNumber(sel.multi)], ['Women borrowers', `${sel.womenPct}%`]].map(([a, b]) => (
                          <div key={a}><dt className="text-slate-500">{a}</dt><dd className="font-medium text-slate-800">{b}</dd></div>
                        ))}
                      </dl>
                      {can('gov.overIndebtedness', 'read') && <Link to="/gov/over-indebtedness" className="mt-2 inline-block text-[11px] font-medium text-primary hover:underline">Over-indebtedness monitor →</Link>}
                    </div>
                  )}
                </div>
                <div className="rounded-lg bg-slate-50 p-4">
                  {layer === 'par30' ? (
                    <RegionalPanel
                      rows={d.byArea}
                      byTownship={!!filters.region}
                      activeRegion={filters.region}
                      onPickRegion={(region) => { if (region && !TOWNSHIP_REGIONS.includes(region)) return; setFilters((f) => ({ ...f, region })); setSelected(null); }}
                      onPickTownship={(name) => setSelected(TOWNSHIP_STATS.find((t) => t.name === name)?.code ?? null)}
                      selected={filters.region ? sel?.name : null}
                    />
                  ) : <ReportingPanel institutions={reportingRows} />}
                </div>
              </div>
            </CardBody>
          </Card>
          {profile.topRisk && <TopRiskList rows={d.topRisk} />}
        </div>
      </section>

      {(profile.alerts || profile.disputes) && (
        <section className="mt-8">
          <SectionTitle title={profile.alerts ? 'Supervision follow-up' : 'Consumer protection'} note={profile.alerts ? 'Which alerts and disputes need follow-up?' : 'Are borrower disputes handled on time?'} />
          <div className={`grid grid-cols-1 gap-6 ${profile.alerts && profile.disputes ? 'xl:grid-cols-2' : ''}`}>
            {profile.alerts && <AlertSummary rows={d.alertSummary} />}
            {profile.disputes && <DisputeSla sla={d.sla} compliance={kpi('disputeSla').value} />}
          </div>
        </section>
      )}
    </div>
  );
}

function SectionTitle({ title, note }) {
  return (
    <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
      <h2 className="text-base font-semibold text-slate-900">{title}</h2>
      {note && <p className="text-xs text-slate-500">{note}</p>}
    </div>
  );
}
