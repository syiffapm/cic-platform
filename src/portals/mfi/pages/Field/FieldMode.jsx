import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import clsx from 'clsx';
import { CloudOff, History, Loader2, RefreshCw, Search, Send, Wifi } from 'lucide-react';
import { useToast } from '@/components/ui';
import { useStore } from '@/context/StoreContext';
import { PURPOSE_CODES } from '@/data/reference';
import { formatMMK } from '@/lib/format';
import { useTenant, nowStamp } from '../../components/MfiState';
import { useAccess } from '../../components/access';
import { PLACEHOLDER, checkIdentity, inquiryLink } from '../../components/borrowerLookup';
import { useBillingPlan } from '../../components/reportAccess/billingPlan';
import { Preview, checkBorrower } from '../../components/dashboard/CreditCheckPanel';
import { relTime } from '../../components/dashboard/live';

const MODES = [{ id: 'nrc', label: 'NRC' }, { id: 'phone', label: 'Phone' }];
const PRODUCTS = ['Group loan', 'Individual loan', 'Agriculture loan', 'SME loan', 'Emergency loan', 'Education loan'];
const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
const write = (key, v) => { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* storage full or blocked */ } };

/** Browser connection state, with a practice switch to try the offline queue in the office. */
function useOnline() {
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine));
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);
  return online;
}

const big = 'min-h-[56px] w-full rounded-2xl px-4 text-lg';

/**
 * Field mode: one-hand, phone-first screen for credit officers visiting borrowers.
 * Check a borrower (same consent rule and audit as the dashboard), keep recent checks on the phone,
 * and record disbursements that sync to CIC as soon as the phone is back online.
 */
export default function FieldMode() {
  const store = useStore();
  const { add, logAudit, reportedLoans } = store;
  const { user, tenant } = useTenant();
  const { can } = useAccess();
  const { subscribed } = useBillingPlan();
  const navigate = useNavigate();
  const toast = useToast();
  const netOnline = useOnline();
  const [practiceOffline, setPracticeOffline] = useState(false);
  const online = netOnline && !practiceOffline;

  const RECENT_KEY = `cic.mfi.field.recent.${user.id}`;
  const QUEUE_KEY = `cic.mfi.field.queue.${tenant}.${user.id}`;
  const [mode, setMode] = useState('nrc');
  const [value, setValue] = useState('');
  const [purpose, setPurpose] = useState('NL');
  const [touched, setTouched] = useState(false);
  const [phase, setPhase] = useState('idle');
  const [result, setResult] = useState(null);
  const [recent, setRecent] = useState(() => read(RECENT_KEY, []));
  const [queue, setQueue] = useState(() => read(QUEUE_KEY, []));
  const [disb, setDisb] = useState(null);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => write(RECENT_KEY, recent), [RECENT_KEY, recent]);
  useEffect(() => write(QUEUE_KEY, queue), [QUEUE_KEY, queue]);

  const check = checkIdentity(mode, value);
  const error = touched && !check.ok ? (value ? check.error : 'Enter the NRC or phone number') : null;

  const runCheck = (e) => {
    e.preventDefault();
    setTouched(true);
    if (!check.ok || !online) return;
    setPhase('checking');
    setResult(null);
    setTimeout(() => {
      const next = checkBorrower({ store, tenant, user, subscribed, mode, value: check.value, purpose });
      setResult(next);
      setPhase('done');
      const name = next.kind === 'hit' ? next.file.nameEn : next.kind === 'nohit' ? 'No-hit' : 'Consent needed';
      setRecent((r) => [{ mode, value: check.value, purpose, kind: next.kind, name, borrowerId: next.file?.borrowerId ?? null, at: nowStamp() }, ...r.filter((x) => x.value !== check.value)].slice(0, 5));
    }, 450);
  };

  const pending = queue.filter((q) => q.status === 'Waiting to sync');

  /** Sends every queued disbursement to CIC (once per loan ID). */
  const flush = useCallback(() => {
    if (!pending.length) return;
    setSyncing(true);
    setTimeout(() => {
      const at = nowStamp();
      pending.forEach((q) => {
        if (!reportedLoans.some((l) => l.loanId === q.loanId && l.mfiId === tenant)) {
          add('reportedLoans', {
            id: q.loanId, loanId: q.loanId, borrowerId: q.borrowerId || q.loanId, borrowerName: q.borrowerName, mfiId: tenant, product: q.product, role: 'Borrower',
            disbursed: q.disbursedAt.slice(0, 10), disbursedAt: q.disbursedAt, amount: q.amount, tenor: 12, rate: 28, frequency: 'Monthly', outstanding: q.amount,
            dpd: 0, maxDpd12: 0, status: 'Active', classification: 'Standard', dataDate: q.disbursedAt.slice(0, 10), history: '.......................0',
            reportedAt: at, hoursToReport: 0, reportedBy: user.name, reportedVia: 'Field mode',
          });
        }
        logAudit({ actor: user.name, role: user.role, tenant, action: 'DISBURSEMENT_REPORTED', module: 'Field mode', target: q.loanId, outcome: `Synced${q.queuedOffline ? ' after offline' : ''}` });
      });
      setQueue((list) => list.map((q) => (q.status === 'Waiting to sync' ? { ...q, status: 'Synced', syncedAt: at } : q)));
      setSyncing(false);
      toast(`${pending.length} disbursement${pending.length === 1 ? '' : 's'} sent to CIC`, 'success');
    }, 700);
  }, [pending, reportedLoans, tenant, add, logAudit, user, toast]);

  // Back online → send what was queued.
  useEffect(() => { if (online && pending.length && !syncing) flush(); }, [online]); // eslint-disable-line react-hooks/exhaustive-deps

  const startDisb = () => setDisb({ loanId: '', borrowerName: result?.kind === 'hit' ? result.file.nameEn : '', borrowerId: result?.kind === 'hit' ? result.file.borrowerId : '', amount: '', product: PRODUCTS[0] });
  const queueDisb = (e) => {
    e.preventDefault();
    if (!disb.loanId.trim() || !(Number(disb.amount) > 0)) return;
    const item = { id: `${disb.loanId.trim().toUpperCase()}-${Date.now()}`, loanId: disb.loanId.trim().toUpperCase(), borrowerName: disb.borrowerName.trim() || '—', borrowerId: disb.borrowerId, amount: Number(disb.amount), product: disb.product, disbursedAt: nowStamp(), status: 'Waiting to sync', queuedOffline: !online };
    setQueue((q) => [item, ...q].slice(0, 30));
    setDisb(null);
    toast(online ? 'Disbursement recorded — sending to CIC' : 'Saved on this phone — it will sync when you are back online', online ? 'info' : 'warning');
  };
  useEffect(() => { if (online && pending.length && !syncing) flush(); }, [queue.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const canReport = can('mfi.applications', 'update');

  return (
    <div className="mx-auto w-full max-w-md space-y-4 pb-10">
      <header className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-teal-700">Field mode</p>
          <h1 className="text-xl font-bold text-slate-900">Check a borrower</h1>
        </div>
        <span role="status" className={clsx('inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold', online ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-100 text-amber-900')}>
          {online ? <Wifi className="h-4 w-4" aria-hidden="true" /> : <CloudOff className="h-4 w-4" aria-hidden="true" />}
          {online ? 'Online' : 'Offline'}
        </span>
      </header>

      {!online && (
        <p className="rounded-2xl bg-amber-50 p-3 text-sm text-amber-900">No connection. Checks need the internet; you can still record disbursements — they wait on this phone and sync when you are back online.</p>
      )}

      <form onSubmit={runCheck} noValidate className="space-y-3 rounded-3xl bg-primary p-4 text-white shadow-md">
        <div role="group" aria-label="Search by" className="grid grid-cols-2 gap-2">
          {MODES.map((m) => (
            <button key={m.id} type="button" aria-pressed={mode === m.id} onClick={() => { setMode(m.id); setValue(''); setTouched(false); }}
              className={clsx('min-h-[48px] rounded-xl text-base font-semibold', mode === m.id ? 'bg-white text-primary' : 'bg-white/10 text-white')}>{m.label}</button>
          ))}
        </div>
        <label className="block">
          <span className="mb-1 block text-xs text-primary-100">{mode === 'nrc' ? 'NRC number' : 'Mobile number'}</span>
          <input value={value} onChange={(e) => setValue(e.target.value)} placeholder={PLACEHOLDER[mode]} inputMode={mode === 'phone' ? 'tel' : 'text'} autoComplete="off"
            aria-invalid={!!error} className={clsx(big, 'border-0 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-warm')} />
        </label>
        <p className="min-h-[1rem] text-xs" aria-live="polite">{error ? <span className="font-semibold text-amber-200">{error}</span> : check.ok && check.hint ? <span className="text-primary-100">{check.hint}</span> : ''}</p>
        <fieldset>
          <legend className="mb-1 text-xs text-primary-100">Why are you checking?</legend>
          <div className="grid grid-cols-2 gap-2">
            {PURPOSE_CODES.map((p) => (
              <button key={p.code} type="button" aria-pressed={purpose === p.code} onClick={() => setPurpose(p.code)}
                className={clsx('min-h-[52px] rounded-xl px-2 text-sm font-semibold leading-tight', purpose === p.code ? 'bg-warm text-slate-900' : 'bg-white/10 text-white')}>{p.label}</button>
            ))}
          </div>
        </fieldset>
        <button type="submit" disabled={phase === 'checking' || !online}
          className={clsx(big, 'inline-flex items-center justify-center gap-2 bg-warm font-bold text-slate-900 shadow-sm disabled:opacity-60')}>
          {phase === 'checking' ? <Loader2 className="h-6 w-6 motion-safe:animate-spin" aria-hidden="true" /> : <Search className="h-6 w-6" aria-hidden="true" />}
          {phase === 'checking' ? 'Checking…' : 'Check borrower'}
        </button>
        <p className="text-center text-[11px] text-primary-100">Signed consent is required. Every check is logged.</p>
      </form>

      <div aria-live="polite">
        {phase === 'done' && result && <Preview result={result} onOpen={() => navigate(inquiryLink({ ...result.query, auto: result.kind !== 'consent' }))} />}
      </div>

      {canReport && (
        <section aria-labelledby="disb-h" className="space-y-3 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <h2 id="disb-h" className="text-base font-semibold text-slate-900">Report a disbursement</h2>
            {pending.length > 0 && <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-900">{pending.length} waiting</span>}
          </div>
          <p className="text-xs text-slate-500">Paid out a loan in the field? Record it here so CIC gets it within 24 hours.</p>
          {disb ? (
            <form onSubmit={queueDisb} className="space-y-3">
              <input value={disb.loanId} onChange={(e) => setDisb({ ...disb, loanId: e.target.value })} placeholder="Loan ID, e.g. PGMF-LN-300420" aria-label="Loan ID" className={clsx(big, 'border border-slate-300 text-base')} />
              <input value={disb.borrowerName} onChange={(e) => setDisb({ ...disb, borrowerName: e.target.value })} placeholder="Borrower name" aria-label="Borrower name" className={clsx(big, 'border border-slate-300 text-base')} />
              <input value={disb.amount} onChange={(e) => setDisb({ ...disb, amount: e.target.value.replace(/[^\d]/g, '') })} inputMode="numeric" placeholder="Amount (MMK)" aria-label="Amount in MMK" className={clsx(big, 'border border-slate-300 text-base')} />
              <select value={disb.product} onChange={(e) => setDisb({ ...disb, product: e.target.value })} aria-label="Product" className={clsx(big, 'border border-slate-300 bg-white text-base')}>
                {PRODUCTS.map((p) => <option key={p}>{p}</option>)}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={() => setDisb(null)} className="min-h-[52px] rounded-2xl border border-slate-300 font-semibold text-slate-700">Cancel</button>
                <button type="submit" disabled={!disb.loanId.trim() || !(Number(disb.amount) > 0)} className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-primary font-semibold text-white disabled:opacity-50"><Send className="h-5 w-5" aria-hidden="true" />{online ? 'Send' : 'Save'}</button>
              </div>
            </form>
          ) : (
            <button type="button" onClick={startDisb} className="min-h-[52px] w-full rounded-2xl border-2 border-primary font-semibold text-primary">Record disbursement</button>
          )}
          {queue.length > 0 && (
            <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-100">
              {queue.slice(0, 5).map((q) => (
                <li key={q.id} className="flex items-center justify-between gap-2 px-3 py-2.5">
                  <span className="min-w-0">
                    <span className="block truncate font-mono text-xs font-semibold text-slate-800">{q.loanId}</span>
                    <span className="block truncate text-[11px] text-slate-500">{q.borrowerName} · {formatMMK(q.amount)}</span>
                  </span>
                  <span className={clsx('shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold', q.status === 'Synced' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-100 text-amber-900')}>{q.status === 'Synced' ? 'Sent to CIC' : 'Waiting to sync'}</span>
                </li>
              ))}
            </ul>
          )}
          {pending.length > 0 && online && (
            <button type="button" onClick={flush} disabled={syncing} className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-slate-100 font-semibold text-slate-700"><RefreshCw className={clsx('h-4 w-4', syncing && 'motion-safe:animate-spin')} aria-hidden="true" />{syncing ? 'Sending…' : 'Sync now'}</button>
          )}
        </section>
      )}

      {recent.length > 0 && (
        <section aria-labelledby="recent-h" className="space-y-2">
          <h2 id="recent-h" className="flex items-center gap-2 text-sm font-semibold text-slate-700"><History className="h-4 w-4" aria-hidden="true" />Recent checks on this phone</h2>
          <ul className="space-y-2">
            {recent.map((r) => (
              <li key={r.value}>
                <button type="button" onClick={() => { setMode(r.mode); setValue(r.mode === 'phone' ? r.value.replace('+959', '09') : r.value); setPurpose(r.purpose); setTouched(false); setPhase('idle'); setResult(null); }}
                  className="flex min-h-[56px] w-full items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 text-left">
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-slate-900">{r.name}</span>
                    <span className="block truncate font-mono text-[11px] text-slate-500">{r.value} · {r.purpose}</span>
                  </span>
                  <span className="shrink-0 text-[11px] text-slate-500">{relTime(r.at)}</span>
                </button>
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => setRecent([])} className="min-h-[44px] text-xs font-medium text-slate-500 underline">Clear recent checks from this phone</button>
        </section>
      )}

      <label className="flex min-h-[48px] items-center justify-between gap-3 rounded-2xl bg-slate-50 px-4 text-sm text-slate-600">
        Practice offline mode
        <input type="checkbox" checked={practiceOffline} onChange={(e) => setPracticeOffline(e.target.checked)} className="h-5 w-5 accent-[hsl(214_45%_22%)]" />
      </label>
    </div>
  );
}
