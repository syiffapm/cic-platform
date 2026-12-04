import clsx from 'clsx';
import { Award, Trophy, Users } from 'lucide-react';
import { Card, CardBody, CardHeader, Term } from '@/components/ui';
import { useStore } from '@/context/StoreContext';
import { achievement } from '@/data/kpiTargets';
import { useTenant } from '../MfiState';
import { TEAM_PERFORMANCE, balancedScore } from '../../data/performance';
import { CountUp, WORK_MONTH, useCountUp } from './live';

const ordinal = (n) => { const s = ['th', 'st', 'nd', 'rd']; const v = n % 100; return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`; };

/** Team of credit officers at the signed-in institution, with live checks added and a balanced rank. */
export function useTeam() {
  const { tenant } = useTenant();
  const { inquiries, kpiTargets } = useStore();
  const target = kpiTargets.find((t) => t.id === 'officerChecks');
  const cbdTarget = kpiTargets.find((t) => t.id === 'checkedBeforeDecision');
  const goal = target?.target ?? 120;
  const team = (TEAM_PERFORMANCE[tenant] ?? []).map((p) => {
    const live = inquiries.filter((q) => q.mfiId === tenant && q.user === p.name && q.at >= '2026-11-24 08:00').length;
    const checks = p.checks + live;
    return { ...p, checks, score: balancedScore({ ...p, checks }, goal) };
  }).sort((a, b) => b.score - a.score).map((p, i) => ({ ...p, rank: i + 1 }));
  return { team, goal, target, cbdTarget };
}

/** Progress ring for the monthly checks target; shows a badge once reached. */
function Ring({ value, goal }) {
  const pct = Math.min(100, (value / goal) * 100);
  const shown = useCountUp(pct, 1100);
  const r = 44; const c = 2 * Math.PI * r;
  const done = value >= goal;
  return (
    <div className="relative h-32 w-32 shrink-0">
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="50" cy="50" r={r} fill="none" stroke="#e2e8f0" strokeWidth="9" />
        <circle cx="50" cy="50" r={r} fill="none" stroke={done ? '#059669' : '#0f766e'} strokeWidth="9" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c - (shown / 100) * c} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-2xl font-bold leading-none text-slate-900"><CountUp value={value} /></span>
        <span className="mt-0.5 text-[11px] text-slate-500">of {goal} checks</span>
      </div>
      {done && (
        <span className="absolute -right-1 -top-1 inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white shadow"><Trophy className="h-3 w-3" aria-hidden="true" />Target reached</span>
      )}
      <span className="sr-only">{value} of {goal} credit checks this month ({Math.round(pct)}%){done ? ' — target reached' : ''}</span>
    </div>
  );
}

function Leaderboard({ team, me, short }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs">
        <caption className="sr-only">Credit officers at {short}, ranked by balanced score</caption>
        <thead className="text-[11px] text-slate-500">
          <tr><th className="py-1.5 pr-2 font-medium">#</th><th className="py-1.5 pr-2 font-medium">Officer</th><th className="py-1.5 pr-2 text-right font-medium">Checks</th><th className="py-1.5 pr-2 text-right font-medium" title="Applications checked before decision">Checked first</th><th className="py-1.5 text-right font-medium">Quality</th></tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {team.map((p) => (
            <tr key={p.name} className={clsx(p.name === me && 'bg-teal-50/70 font-semibold')}>
              <td className="py-1.5 pr-2 text-slate-500">{p.rank}</td>
              <td className="py-1.5 pr-2 text-slate-800">{p.name}{p.name === me && ' (you)'}<span className="block text-[10px] font-normal text-slate-500">{p.branch}</span></td>
              <td className="py-1.5 pr-2 text-right text-slate-800">{p.checks}</td>
              <td className="py-1.5 pr-2 text-right text-slate-800">{p.checkedBeforeDecision}%</td>
              <td className="py-1.5 text-right text-slate-800">{p.dq}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Credit officer: "Am I on target?" — checks vs target (ring), applications checked before decision,
 * personal data quality, trend vs last month and position inside the same institution only.
 * Administrator: the same figures for the whole team.
 */
export default function PerformanceCard({ team: teamView = false, className }) {
  const { user, institution } = useTenant();
  const { team, goal, cbdTarget } = useTeam();
  const short = institution?.short ?? 'your institution';
  const me = team.find((p) => p.name === user.name);
  const note = <p className="text-[11px] leading-snug text-slate-500">Position uses a balanced score: checks 40%, checked before decision 30%, data quality 30% — speed alone never ranks higher. Compared only with colleagues at {short}.</p>;

  if (teamView || !me) {
    const total = team.reduce((s, p) => s + p.checks, 0);
    const onTarget = team.filter((p) => p.checks >= goal).length;
    return (
      <Card className={clsx('flex flex-col', className)}>
        <CardHeader title="Team performance" subtitle={`Credit officers at ${short} · ${WORK_MONTH.label}`} icon={Users} />
        <CardBody className="flex-1 space-y-3">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-slate-50 p-2"><p className="text-lg font-bold text-slate-900"><CountUp value={total} /></p><p className="text-[11px] text-slate-500">checks</p></div>
            <div className="rounded-xl bg-slate-50 p-2"><p className="text-lg font-bold text-slate-900">{onTarget}/{team.length}</p><p className="text-[11px] text-slate-500">at {goal}+ target</p></div>
            <div className="rounded-xl bg-slate-50 p-2"><p className="text-lg font-bold text-slate-900">{team.length ? (team.reduce((s, p) => s + p.dq, 0) / team.length).toFixed(1) : '—'}%</p><p className="text-[11px] text-slate-500">data quality</p></div>
          </div>
          <Leaderboard team={team} short={short} />
          {note}
        </CardBody>
      </Card>
    );
  }

  const ach = achievement(me.checks, { target: goal, direction: 'up' });
  const trend = me.checksPrev ? Math.round(((me.checks - me.checksPrev) / me.checksPrev) * 100) : 0;
  const cbdGoal = cbdTarget?.target ?? 100;
  return (
    <Card className={clsx('flex flex-col', className)}>
      <CardHeader title="My performance" subtitle={`${WORK_MONTH.label} · targets set by ${short}`} icon={Award} />
      <CardBody className="flex-1 space-y-4">
        <div className="flex flex-col items-center gap-4 sm:flex-row lg:flex-col">
          <Ring value={me.checks} goal={goal} />
          <dl className="grid w-full flex-1 grid-cols-2 gap-2 text-xs">
            <div className="rounded-xl bg-slate-50 p-2.5"><dt className="text-slate-500">Checks vs target</dt><dd className="mt-0.5 text-base font-bold text-slate-900">{ach}%</dd></div>
            <div className="rounded-xl bg-slate-50 p-2.5"><dt className="text-slate-500">vs last month</dt><dd className={clsx('mt-0.5 text-base font-bold', trend >= 0 ? 'text-emerald-700' : 'text-red-700')}>{trend > 0 ? '+' : ''}{trend}%</dd></div>
            <div className="rounded-xl bg-slate-50 p-2.5"><dt className="text-slate-500">Checked before decision</dt><dd className={clsx('mt-0.5 text-base font-bold', me.checkedBeforeDecision >= cbdGoal ? 'text-emerald-700' : 'text-amber-700')}>{me.checkedBeforeDecision}% <span className="text-[11px] font-normal text-slate-500">target {cbdGoal}%</span></dd></div>
            <div className="rounded-xl bg-slate-50 p-2.5"><dt className="text-slate-500"><Term id="dq">My data quality</Term></dt><dd className="mt-0.5 text-base font-bold text-slate-900">{me.dq}%</dd></div>
          </dl>
        </div>
        <div className="flex items-center gap-3 rounded-xl border border-teal-100 bg-teal-50/60 p-3">
          <span className="text-2xl font-bold text-teal-800">{ordinal(me.rank)}</span>
          <p className="text-xs text-slate-700">of {team.length} credit officers at {short}{me.checks < goal ? ` · ${goal - me.checks} checks to reach your target` : ' · monthly target reached'}</p>
        </div>
        <details className="group">
          <summary className="cursor-pointer text-xs font-medium text-primary hover:underline">See the team table</summary>
          <div className="mt-2 space-y-2"><Leaderboard team={team} me={me.name} short={short} />{note}</div>
        </details>
      </CardBody>
    </Card>
  );
}
