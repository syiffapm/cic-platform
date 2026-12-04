import clsx from 'clsx';
import { useEffect, useId, useRef, useState } from 'react';
import { Loader2, RotateCcw, Send, Terminal } from 'lucide-react';
import { ENDPOINTS, SANDBOX_BASE, SANDBOX_BORROWERS } from '../../data/developers';

const METHOD_TONE = { GET: 'bg-teal-100 text-teal-900', POST: 'bg-primary-100 text-primary-900' };
const pretty = (o) => JSON.stringify(o, null, 2);
const reqId = () => `req_${Math.random().toString(16).slice(2, 10)}`;
const nowMmt = () => new Date(Date.now() + 6.5 * 3600e3).toISOString().replace(/\.\d+Z$/, '+06:30');
const stamp = () => new Date().toISOString().slice(2, 10).replace(/-/g, '');
const rand = (n) => String(Math.floor(Math.random() * 10 ** n)).padStart(n, '0');

function error(status, code, message, details) {
  return { status, body: { error: { code, message, ...(details ? { details } : {}), request_id: reqId() } } };
}

/** Simulated sandbox: same validation rules as production, synthetic borrowers only. */
function simulate(ep, input) {
  let body = null;
  let params = {};
  if (ep.method === 'POST') {
    try { body = JSON.parse(input); } catch (e) { return error(400, 'INVALID_JSON', `The request body is not valid JSON: ${e.message}`); }
    params = body ?? {};
  } else {
    const path = input.trim();
    const [p, qs = ''] = path.split('?');
    const pattern = new RegExp(`^${ep.path.replace('{id}', '([^/]+)')}$`);
    if (!pattern.test(p)) return error(404, 'NOT_FOUND', `No endpoint at ${p}. Expected ${ep.path}.`);
    params = Object.fromEntries(new URLSearchParams(qs));
    params.id = p.match(pattern)?.[1];
  }
  const missing = ['purpose_code', 'consent_reference'].filter((k) => !params[k]);
  if (missing.length) return error(400, 'MISSING_PURPOSE_OR_CONSENT', 'purpose_code and consent_reference are required on every request.', missing.map((field) => ({ field, issue: 'required' })));
  if (!/^P0[1-5]$/.test(params.purpose_code)) return error(400, 'INVALID_PURPOSE_CODE', 'purpose_code must be one of P01–P05.', [{ field: 'purpose_code', issue: 'not in list' }]);

  if (ep.id === 'inquiry') {
    const req = ['nrc', 'full_name', 'report_type'].filter((k) => !body[k]);
    if (req.length) return error(400, 'VALIDATION_FAILED', 'Required fields are missing.', req.map((field) => ({ field, issue: 'required' })));
    const b = SANDBOX_BORROWERS[String(body.nrc).toUpperCase()];
    const income = Number(body.declared_monthly_income_mmk) || 0;
    const id = `INQ-${stamp()}-${rand(6)}`;
    if (!b) return { status: 200, body: { inquiry_id: id, hit: false, borrower_id: null, active_loan_count: 0, total_exposure_mmk: 0, monthly_repayment_mmk: 0, limit_status: 'PASS', limit_reasons: [], credit_grade: 'NO_SCORE', rule_version: 'LR-2026.3', data_date: '2026-10-31', report_type: body.report_type, billing: { charged: true, amount_usd: body.report_type === 'FULL' ? 4 : 2, shared_until: '2027-01-03' } } };
    const reasons = [...b.limit_reasons];
    if (income && b.monthly_repayment_mmk / income > 0.5) reasons.push('REPAYMENT_TO_INCOME_GT_50');
    return { status: 200, body: { inquiry_id: id, hit: true, borrower_id: b.borrower_id, active_loan_count: b.active_loan_count, total_exposure_mmk: b.total_exposure_mmk, monthly_repayment_mmk: b.monthly_repayment_mmk, limit_status: reasons.length ? 'BREACH' : 'PASS', limit_reasons: reasons, credit_grade: b.credit_grade, rule_version: 'LR-2026.3', data_date: '2026-10-31', report_type: body.report_type, billing: { charged: true, amount_usd: body.report_type === 'FULL' ? 4 : 2, shared_until: '2027-01-03' } } };
  }
  if (ep.id === 'disbursement') {
    const req = ['loan_id', 'nrc', 'amount_mmk', 'disbursed_at'].filter((k) => !body[k]);
    if (req.length) return error(400, 'VALIDATION_FAILED', 'Required fields are missing.', req.map((field) => ({ field, issue: 'required' })));
    const b = SANDBOX_BORROWERS[String(body.nrc).toUpperCase()] ?? { borrower_id: `BRW-SBX-${rand(4)}`, active_loan_count: 0, total_exposure_mmk: 0 };
    const hours = (Date.now() - new Date(body.disbursed_at).getTime()) / 3600e3;
    const count = b.active_loan_count + 1;
    const exposure = b.total_exposure_mmk + Number(body.amount_mmk);
    return { status: 201, body: { ack_id: `ACK-DSB-${stamp()}-${rand(5)}`, status: hours > 24 ? 'ACCEPTED_WITH_WARNINGS' : 'ACCEPTED', received_at: nowMmt(), on_time: !(hours > 24), ...(hours > 24 ? { warnings: ['LATE_REPORT: received more than 24 hours after disbursement'] } : {}), updated_exposure: { borrower_id: b.borrower_id, active_loan_count: count, total_exposure_mmk: exposure, limit_status: count >= 3 ? 'BREACH' : 'PASS', rule_version: 'LR-2026.3' } } };
  }
  if (ep.id === 'repayment') {
    const loans = Array.isArray(body.loans) ? body.loans : [];
    if (!loans.length) return error(400, 'VALIDATION_FAILED', 'loans must contain at least one loan.', [{ field: 'loans', issue: 'empty' }]);
    const errors = loans.filter((l) => !l.loan_id || l.outstanding_mmk == null || l.days_past_due == null).map((l, i) => ({ loan_id: l.loan_id ?? `#${i + 1}`, code: 'MISSING_FIELD', message: 'loan_id, outstanding_mmk and days_past_due are required' }));
    return { status: 202, body: { ack_id: `ACK-RPS-${stamp()}-${rand(5)}`, accepted: loans.length - errors.length, rejected: errors.length, errors } };
  }
  if (ep.id === 'exposure') {
    const b = Object.values(SANDBOX_BORROWERS).find((x) => x.borrower_id === params.id);
    if (!b) return error(404, 'BORROWER_NOT_FOUND', 'Borrower not found or not in your portfolio. Sandbox IDs: BRW-SBX-0001, BRW-SBX-0002.');
    return { status: 200, body: { borrower_id: b.borrower_id, active_loan_count: b.active_loan_count, total_exposure_mmk: b.total_exposure_mmk, max_days_past_due: b.max_days_past_due, limit_status: b.limit_status, rule_version: 'LR-2026.3', data_date: '2026-10-31' } };
  }
  return { status: ep.status, body: ep.response };
}

const STATUS_TEXT = { 200: 'OK', 201: 'Created', 202: 'Accepted', 400: 'Bad Request', 404: 'Not Found', 429: 'Too Many Requests' };

/** "Try the API" console: pick an endpoint, edit the sample, send it to the simulated sandbox. */
export default function ApiConsole() {
  const [epId, setEpId] = useState(ENDPOINTS[0].id);
  const ep = ENDPOINTS.find((e) => e.id === epId);
  const sample = (e) => (e.method === 'POST' ? pretty(e.request) : e.query);
  const [input, setInput] = useState(sample(ENDPOINTS[0]));
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [remaining, setRemaining] = useState(600);
  const timer = useRef(0);
  const inputId = useId();
  useEffect(() => () => clearTimeout(timer.current), []);

  const choose = (id) => {
    const next = ENDPOINTS.find((e) => e.id === id);
    setEpId(id); setInput(sample(next)); setResult(null);
  };

  const send = () => {
    setBusy(true); setResult(null);
    const latency = 140 + Math.round(Math.random() * 360);
    timer.current = setTimeout(() => {
      const left = Math.max(0, remaining - 1);
      setRemaining(left);
      const r = simulate(ep, input);
      setResult({ ...r, latency, headers: { 'content-type': 'application/json', 'x-request-id': r.body?.error?.request_id ?? reqId(), 'x-ratelimit-limit': '600', 'x-ratelimit-remaining': String(left), 'x-ratelimit-reset': String(60 - new Date().getSeconds()) } });
      setBusy(false);
    }, latency);
  };

  const ok = result && result.status < 300;
  const url = ep.method === 'POST' ? ep.path : input.split('?')[0];

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-950 text-slate-100 shadow-xl">
      <div className="flex flex-wrap items-center gap-2 border-b border-white/10 bg-slate-900 px-4 py-3">
        <Terminal className="h-4 w-4 text-warm" aria-hidden="true" />
        <p className="text-sm font-semibold">Sandbox console</p>
        <span className="rounded-full bg-amber-400/15 px-2 py-0.5 text-[11px] font-medium text-amber-200 ring-1 ring-amber-300/30">Simulated · synthetic data only</span>
        <span className="ml-auto truncate font-mono text-[11px] text-slate-400">{SANDBOX_BASE}</span>
      </div>

      <div role="group" aria-label="Choose an endpoint" className="flex gap-1.5 overflow-x-auto border-b border-white/10 px-4 py-3">
        {ENDPOINTS.map((e) => (
          <button
            key={e.id}
            type="button"
            aria-pressed={e.id === epId}
            onClick={() => choose(e.id)}
            className={clsx('flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-mono text-[11px] ring-1 transition', e.id === epId ? 'bg-white text-slate-900 ring-white' : 'text-slate-300 ring-white/15 hover:bg-white/10')}
          >
            <span className={clsx('rounded px-1 text-[10px] font-bold', METHOD_TONE[e.method])}>{e.method}</span>{e.path}
          </button>
        ))}
      </div>

      <div className="grid lg:grid-cols-2">
        <div className="border-b border-white/10 p-4 lg:border-b-0 lg:border-r">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor={inputId} className="text-xs font-semibold text-slate-300">{ep.method === 'POST' ? 'Request body (JSON) — edit freely' : 'Path and query — edit freely'}</label>
            <button type="button" onClick={() => { setInput(sample(ep)); setResult(null); }} className="inline-flex min-h-[24px] items-center gap-1 text-[11px] text-slate-400 hover:text-white"><RotateCcw className="h-3 w-3" aria-hidden="true" /> Reset sample</button>
          </div>
          {ep.method === 'POST' ? (
            <textarea id={inputId} value={input} onChange={(e) => setInput(e.target.value)} spellCheck={false} rows={14} className="mt-2 w-full resize-y rounded-lg border border-white/10 bg-black/40 p-3 font-mono text-[12px] leading-relaxed text-emerald-100 focus:border-warm focus:outline-none" />
          ) : (
            <input id={inputId} value={input} onChange={(e) => setInput(e.target.value)} spellCheck={false} className="mt-2 w-full rounded-lg border border-white/10 bg-black/40 p-3 font-mono text-[12px] text-emerald-100 focus:border-warm focus:outline-none" />
          )}
          <p className="mt-2 text-[11px] leading-relaxed text-slate-400">
            Try removing <code className="text-amber-200">consent_reference</code> to see the error. Test NRCs: <code className="text-amber-200">99/SANDBOX(N)000001</code> (3 loans) and <code className="text-amber-200">…000002</code> (1 loan); any other NRC is a no-hit.
          </p>
          <button type="button" onClick={send} disabled={busy} className="mt-3 inline-flex h-10 items-center gap-2 rounded-lg bg-warm px-4 text-sm font-semibold text-slate-900 hover:brightness-95 disabled:opacity-60">
            {busy ? <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden="true" /> : <Send className="h-4 w-4" aria-hidden="true" />}
            {busy ? 'Sending…' : 'Send to sandbox'}
          </button>
        </div>

        <div className="min-w-0 p-4" aria-live="polite" aria-busy={busy}>
          <p className="text-xs font-semibold text-slate-300">Response</p>
          {!result && !busy && <p className="mt-6 text-center text-xs text-slate-500">Press “Send to sandbox” to see the response, status, latency and rate-limit headers.</p>}
          {busy && <p className="mt-6 text-center font-mono text-xs text-slate-400">{ep.method} {url} …</p>}
          {result && (
            <>
              <div className="mt-2 flex flex-wrap items-center gap-2 font-mono text-[11px]">
                <span className={clsx('rounded px-1.5 py-0.5 font-bold', ok ? 'bg-emerald-400/20 text-emerald-200' : 'bg-red-400/20 text-red-200')}>{result.status} {STATUS_TEXT[result.status]}</span>
                <span className="text-slate-400">{result.latency} ms</span>
                <span className="truncate text-slate-500">{ep.method} {url}</span>
              </div>
              <details className="mt-2 text-[11px]">
                <summary className="cursor-pointer text-slate-400 hover:text-white">Headers</summary>
                <pre className="mt-1 overflow-x-auto rounded-lg bg-black/40 p-2 font-mono text-slate-300">{Object.entries(result.headers).map(([k, v]) => `${k}: ${v}`).join('\n')}</pre>
              </details>
              <pre className="mt-2 max-h-80 overflow-auto rounded-lg bg-black/40 p-3 font-mono text-[12px] leading-relaxed text-sky-100">{pretty(result.body)}</pre>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
