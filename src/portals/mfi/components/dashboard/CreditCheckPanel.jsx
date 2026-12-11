import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import clsx from 'clsx';
import { ArrowRight, CheckCircle2, FileCheck2, FileSignature, Loader2, Lock, Search, ShieldAlert, UserX } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { PURPOSE_CODES } from '@/data/reference';
import { entitlementFor } from '@/lib/reportAccess';
import { formatDate, formatMMK, maskNrc } from '@/lib/format';
import { GRADE_TONES } from '@/lib/creditScore';
import { getBorrowerFile } from '../../data/borrowers';
import { useTenant } from '../MfiState';
import { DATA_AS_OF, RULE_VERSION, buildReport } from '../reportModel';
import { PLACEHOLDER, SEARCH_MODES, checkIdentity, consentOnFile, inquiryLink, lookupBorrowerId } from '../borrowerLookup';
import { useBillingPlan } from '../reportAccess/billingPlan';
import { Reveal, relTime } from './live';

const MAX_ACTIVE = 2; // 3 or more active loans = over-indebtedness threshold
const MAX_EXPOSURE = 5_000_000;

function Fact({ label, children, locked, tone }) {
  return (
    <div className={clsx('rounded-xl border p-3', tone === 'red' ? 'border-red-200 bg-red-50' : tone === 'green' ? 'border-emerald-200 bg-emerald-50' : 'border-slate-200 bg-white')}>
      <p className="text-[11px] font-medium text-slate-500">{label}</p>
      {locked ? (
        <p className="mt-1 flex items-center gap-1 text-xs text-slate-400"><Lock className="h-3.5 w-3.5" aria-hidden="true" />Shown after unlock</p>
      ) : <div className="mt-1 text-sm font-semibold text-slate-900">{children}</div>}
    </div>
  );
}

/** The instant preview: hit / no-hit, active loans, exposure, limit check, grade and rule version. */
export function Preview({ result, onOpen }) {
  if (result.kind === 'consent') {
    return (
      <div className="flex flex-col gap-3 rounded-2xl bg-white p-4 text-slate-800 sm:flex-row sm:items-center">
        <span className="rounded-xl bg-amber-50 p-2.5 text-amber-700"><FileSignature className="h-5 w-5" aria-hidden="true" /></span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">Consent needed before searching</p>
          <p className="text-xs text-slate-500">Your institution has no valid signed consent on file for this person. Add the consent reference to continue — it takes one step.</p>
        </div>
        <button type="button" onClick={onOpen} className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-700">Add consent and search<ArrowRight className="h-4 w-4" aria-hidden="true" /></button>
      </div>
    );
  }
  if (result.kind === 'nohit') {
    return (
      <div className="flex flex-col gap-3 rounded-2xl bg-white p-4 text-slate-800 sm:flex-row sm:items-center">
        <span className="rounded-xl bg-slate-100 p-2.5 text-slate-600"><UserX className="h-5 w-5" aria-hidden="true" /></span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">No-hit — CIC holds no loan history for this person</p>
          <p className="text-xs text-slate-500">This is not a bad result: the person is new to credit. No-hit searches are free. Consent {result.consent.ref} on file · rule set {RULE_VERSION}.</p>
        </div>
        <button type="button" onClick={onOpen} className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-700">Record no-hit check<ArrowRight className="h-4 w-4" aria-hidden="true" /></button>
      </div>
    );
  }
  const { file, model, unlocked, consent, tier } = result;
  const breach = model.active.length > MAX_ACTIVE || model.exposure > MAX_EXPOSURE;
  return (
    <div className="rounded-2xl bg-white p-4 text-slate-800 shadow-lg">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-emerald-700"><CheckCircle2 className="h-4 w-4" aria-hidden="true" />Borrower found</p>
          <p className="mt-0.5 text-base font-bold text-slate-900">{file.nameEn}</p>
          <p className="font-mono text-[11px] text-slate-500">{maskNrc(file.nrc)} · {file.borrowerId}</p>
        </div>
        <span className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] text-emerald-800">
          <FileCheck2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /><span className="truncate">Consent on file: <b className="font-mono">{consent.ref}</b> (expires {formatDate(consent.expiresAt)})</span>
        </span>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 lg:grid-cols-4">
        <Fact label="Active loans" locked={!unlocked}>{model.active.length} <span className="text-xs font-normal text-slate-500">at {model.institutions.length} lender{model.institutions.length === 1 ? '' : 's'}</span></Fact>
        <Fact label="Total exposure" locked={!unlocked}><b>{formatMMK(model.exposure)}</b></Fact>
        <Fact label="Lending limits" locked={!unlocked} tone={unlocked ? (breach ? 'red' : 'green') : undefined}>
          {breach ? <span className="flex items-center gap-1 text-red-700"><ShieldAlert className="h-4 w-4" aria-hidden="true" />Over the limit</span> : <span className="text-emerald-700">Within limits</span>}
        </Fact>
        <Fact label="Credit grade" locked={!unlocked}>
          <span className="flex items-center gap-2"><span className={clsx('inline-flex h-6 w-6 items-center justify-center rounded-md text-xs font-bold text-white', GRADE_TONES[model.grade])}>{model.grade}</span><span className="text-xs font-normal text-slate-600">{model.gradeLabel}</span></span>
        </Fact>
      </div>
      {unlocked && breach && <p className="mt-2 text-[11px] text-red-700">{model.active.length > MAX_ACTIVE ? `${model.active.length} active loans — 3 or more counts as over-indebted.` : 'Total outstanding is above 5,000,000 MMK.'}</p>}
      <div className="mt-3 flex flex-col gap-2 border-t border-slate-100 pt-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[11px] text-slate-500">Rule set {RULE_VERSION} · data as of {formatDate(DATA_AS_OF)}{unlocked ? ` · ${tier} report already unlocked for your institution` : ' · report content unlocks with Basic USD 2 or Full USD 4'}</p>
        <button type="button" onClick={onOpen} className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-700">
          {unlocked ? 'Open full report' : 'Choose a report'}<ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

/**
 * Runs one consented registry check and logs it: { kind: 'consent' | 'nohit' | 'hit', query, ... }.
 * Shared by the dashboard panel and Field mode so both apply the same consent rule and audit entry.
 */
export function checkBorrower({ store, tenant, user, subscribed, mode, value, purpose }) {
  const borrowerId = lookupBorrowerId(mode, value, store);
  const consent = consentOnFile(store, tenant, borrowerId);
  const query = { mode, value, purpose };
  if (!consent) return { kind: 'consent', query };
  let next;
  const file = getBorrowerFile(borrowerId, store);
  if (!file || file.noHit) next = { kind: 'nohit', query, consent };
  else {
    const ent = entitlementFor(store.reportPurchases, tenant, borrowerId);
    const held = ent.full ?? ent.basic;
    next = { kind: 'hit', query, consent, file, model: buildReport(file, store.inquiries, store.disputes), unlocked: subscribed || !!held, tier: subscribed ? 'Subscription' : held?.tier };
  }
  store.logAudit({ actor: user.name, role: user.role, tenant, action: 'INQUIRY_PREVIEW', module: 'Inquiry', target: borrowerId ?? value, purpose, outcome: `${next.kind === 'hit' ? 'Match' : 'No hit'} · consent ${consent.ref}` });
  return next;
}

/**
 * Dashboard "Check a borrower": identity + purpose + one button → instant preview → full report.
 * The preview only runs when a valid signed consent is on file, and every preview is logged.
 */
export default function CreditCheckPanel({ className }) {
  const store = useStore();
  const { tenant, user } = useTenant();
  const { subscribed } = useBillingPlan();
  const navigate = useNavigate();
  const [mode, setMode] = useState('nrc');
  const [value, setValue] = useState('');
  const [purpose, setPurpose] = useState('');
  const [touched, setTouched] = useState(false);
  const [phase, setPhase] = useState('idle'); // idle | checking | done
  const [result, setResult] = useState(null);

  const check = checkIdentity(mode, value);
  const recent = store.inquiries
    .filter((q) => q.mfiId === tenant && q.user === user.name && q.borrowerId)
    .sort((a, b) => b.at.localeCompare(a.at))
    .filter((q, i, all) => all.findIndex((x) => x.borrowerId === q.borrowerId) === i)
    .slice(0, 3);
  const error = touched && (!check.ok ? (value ? check.error : 'Enter who to check') : !purpose ? 'Choose a purpose' : null);

  const submit = (e) => {
    e.preventDefault();
    setTouched(true);
    if (!check.ok || !purpose) return;
    setPhase('checking');
    setResult(null);
    setTimeout(() => {
      const next = checkBorrower({ store, tenant, user, subscribed, mode, value: check.value, purpose });
      setResult(next);
      setPhase('done');
    }, 450);
  };

  const open = () => navigate(inquiryLink({ ...result.query, auto: result.kind !== 'consent' }));

  return (
    <section aria-labelledby="check-title" className={clsx('relative overflow-hidden rounded-2xl bg-primary p-4 text-white shadow-md sm:p-6', className)}>
      <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-white/5" aria-hidden="true" />
      <div className="pointer-events-none absolute -bottom-24 right-24 h-48 w-48 rounded-full bg-teal-400/10" aria-hidden="true" />
      <div className="relative">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 id="check-title" className="flex items-center gap-2 text-lg font-bold"><Search className="h-5 w-5" aria-hidden="true" />Check a borrower</h2>
            <p className="text-xs text-primary-100">Search is free. Purpose and signed consent are required and every check is logged.</p>
          </div>
          <div role="group" aria-label="Search by" className="inline-flex rounded-lg bg-white/10 p-0.5">
            {SEARCH_MODES.map((m) => (
              <button key={m.id} type="button" aria-pressed={mode === m.id} onClick={() => { setMode(m.id); setValue(''); setTouched(false); }}
                className={clsx('rounded-md px-3 py-1.5 text-xs font-semibold transition-colors motion-reduce:transition-none', mode === m.id ? 'bg-white text-primary shadow-sm' : 'text-primary-100 hover:text-white')}>
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={submit} noValidate className="mt-4 grid gap-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,15rem)_auto]">
          <label className="block">
            <span className="sr-only">{SEARCH_MODES.find((m) => m.id === mode).label}</span>
            <input value={value} onChange={(e) => setValue(e.target.value)} placeholder={PLACEHOLDER[mode]}
              inputMode={mode === 'phone' ? 'tel' : 'text'} aria-invalid={!!(touched && !check.ok)}
              className="h-12 w-full rounded-xl border-0 bg-white px-4 text-base text-slate-900 shadow-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-warm" />
          </label>
          <label className="block">
            <span className="sr-only">Purpose of the check</span>
            <select value={purpose} onChange={(e) => setPurpose(e.target.value)} aria-invalid={!!(touched && !purpose)}
              className="h-12 w-full rounded-xl border-0 bg-white px-3 text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-warm">
              <option value="">Purpose…</option>
              {PURPOSE_CODES.map((p) => <option key={p.code} value={p.code}>{p.code} — {p.label}</option>)}
            </select>
          </label>
          <button type="submit" disabled={phase === 'checking'}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-warm px-6 text-base font-bold text-slate-900 shadow-sm transition hover:brightness-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:opacity-70 motion-reduce:transition-none">
            {phase === 'checking' ? <Loader2 className="h-5 w-5 motion-safe:animate-spin" aria-hidden="true" /> : <Search className="h-5 w-5" aria-hidden="true" />}
            {phase === 'checking' ? 'Checking…' : 'Check borrower'}
          </button>
        </form>
        <p className="mt-1.5 min-h-[1rem] text-[11px] text-primary-100" aria-live="polite">{error ? <span className="font-semibold text-amber-200">{error}</span> : check.ok && check.hint ? check.hint : ''}</p>

        <div aria-live="polite">
          {phase === 'checking' && (
            <div className="mt-2 grid grid-cols-2 gap-2 rounded-2xl bg-white/10 p-4 lg:grid-cols-4" aria-label="Checking the registry">
              {[0, 1, 2, 3].map((i) => <div key={i} className="h-14 rounded-xl bg-white/15 motion-safe:animate-pulse" />)}
            </div>
          )}
          {phase === 'done' && result && <Reveal className="mt-2"><Preview result={result} onOpen={open} /></Reveal>}
        </div>

        {phase === 'idle' && (
          <div className="mt-3 space-y-3">
            {recent.length > 0 && (
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-primary-200">Your recent checks</p>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {recent.map((q) => (
                    <button key={q.borrowerId} type="button" onClick={() => { setMode('id'); setValue(q.borrowerId); setPurpose(q.purpose ?? ''); setTouched(false); }}
                      className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs text-white transition hover:bg-white/20 motion-reduce:transition-none">
                      <span className="font-mono">{q.borrowerId}</span><span className="text-primary-100">· {q.purpose} · {relTime(q.at)}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
            <ol className="hidden gap-2 text-[11px] text-primary-100 sm:grid sm:grid-cols-3">
              {['Enter NRC, phone or borrower ID', 'Choose why you are checking', 'See the result at once — then open the report'].map((t, i) => (
                <li key={t} className="flex items-center gap-2 rounded-xl bg-white/5 px-3 py-2"><span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-warm text-[10px] font-bold text-slate-900">{i + 1}</span>{t}</li>
              ))}
            </ol>
          </div>
        )}
      </div>
    </section>
  );
}
