import clsx from 'clsx';
import { useEffect, useMemo, useRef, useState } from 'react';
import { FileCheck2, FileSignature, RefreshCw, Search } from 'lucide-react';
import { Alert, Button, Card, CardBody, CardHeader, Checkbox, Input, Select, Tabs } from '@/components/ui';
import { PURPOSE_CODES } from '@/data/reference';
import { formatDate } from '@/lib/format';
import { CONSENT_VALID_DAYS, PLACEHOLDER, SEARCH_MODES, checkIdentity } from './borrowerLookup';

const LABELS = { nrc: 'NRC number', phone: 'Mobile phone number', id: 'CIC borrower ID' };
const HINTS = {
  nrc: 'Format: state/township(type)number, e.g. 12/OUKAMA(N)245781. Myanmar digits are accepted and normalised.',
  phone: 'The phone number the borrower gave a lender or used to register with CIC.',
  id: 'Format: BRW- followed by 6 digits.',
};

/**
 * Credit inquiry form (NRC, phone or CIC borrower ID). Purpose and consent are mandatory: the submit button stays disabled
 * until a purpose is chosen and consent is confirmed with a reference number or an uploaded signed form.
 * A valid consent this institution already recorded for the borrower is filled in as a replaceable chip.
 *
 * initial: { mode, value, purpose } pre-fill (e.g. from the dashboard "Check a borrower" panel).
 * findConsent(mode, normalisedValue) → { ref, expiresAt, source } | null.
 * autoSubmit: search at once when everything mandatory is present.
 */
export default function InquiryForm({ onSubmit, busy, initial = {}, findConsent, autoSubmit }) {
  const [mode, setMode] = useState(SEARCH_MODES.some((m) => m.id === initial.mode) ? initial.mode : 'nrc');
  const [values, setValues] = useState({ nrc: '', phone: '', id: '', ...(initial.value ? { [initial.mode ?? 'nrc']: initial.value } : {}) });
  const [purpose, setPurpose] = useState(PURPOSE_CODES.some((p) => p.code === initial.purpose) ? initial.purpose : '');
  const [consent, setConsent] = useState(false);
  const [consentRef, setConsentRef] = useState('');
  const [consentFile, setConsentFile] = useState('');
  const [replaced, setReplaced] = useState(false);
  const [touched, setTouched] = useState(false);
  const autoDone = useRef(false);

  const raw = values[mode];
  const check = useMemo(() => checkIdentity(mode, raw), [mode, raw]);
  const saved = useMemo(() => (check.ok && findConsent ? findConsent(mode, check.value) : null), [check, mode, findConsent]);
  const useSaved = !!saved && !replaced;
  const consentOk = useSaved || (consent && (consentRef.trim().length >= 5 || !!consentFile));
  const ready = check.ok && !!purpose && consentOk;

  const run = () => {
    setTouched(true);
    if (!ready) return;
    onSubmit({
      query: { mode, value: check.value },
      purpose,
      consentRef: useSaved ? saved.ref : (consentRef.trim() || `UPLOAD:${consentFile}`),
      consentSource: useSaved ? 'on file' : 'entered',
    });
  };

  useEffect(() => {
    if (autoSubmit && !autoDone.current && ready) { autoDone.current = true; run(); }
  }); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Card>
      <CardHeader title="Search the registry" subtitle="Every inquiry is logged with purpose, consent reference, rule version and data date." icon={Search} />
      <form onSubmit={(e) => { e.preventDefault(); run(); }} noValidate>
        <CardBody className="space-y-5">
          <Tabs tabs={SEARCH_MODES} value={mode} onChange={setMode} />
          <Input
            label={LABELS[mode]} required value={raw} onChange={(e) => setValues((v) => ({ ...v, [mode]: e.target.value }))} placeholder={PLACEHOLDER[mode]}
            inputMode={mode === 'phone' ? 'tel' : undefined}
            error={raw && !check.ok ? check.error : undefined}
            hint={check.ok && check.hint ? check.hint : HINTS[mode]}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Purpose of inquiry" required value={purpose} onChange={(e) => setPurpose(e.target.value)} placeholder="Select a purpose…"
              options={PURPOSE_CODES.map((p) => ({ value: p.code, label: `${p.code} — ${p.label}` }))}
              error={touched && !purpose ? 'A purpose code is mandatory' : undefined}
            />
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
              <p className="font-medium text-slate-800">Report and price are chosen after the match</p>
              <p className="mt-0.5">Basic USD 2 or Full USD 4, unlocked for everyone at your institution for 30 days. No charge when there is no record or when a colleague has already unlocked the report.</p>
            </div>
          </div>

          <div className={clsx('space-y-3 rounded-lg border p-4', consentOk ? 'border-emerald-200 bg-emerald-50/50' : 'border-amber-200 bg-amber-50/50')}>
            <p className="flex items-center gap-2 text-sm font-semibold text-slate-800"><FileSignature className="h-4 w-4" aria-hidden="true" /> Borrower consent <span className="text-xs font-normal text-red-600">(required)</span></p>
            {useSaved ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex min-w-0 items-center gap-2 rounded-full border border-emerald-300 bg-white px-3 py-1.5 text-xs text-emerald-800 shadow-sm">
                  <FileCheck2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="min-w-0 break-words">Consent on file: <b className="font-mono">{saved.ref}</b> (expires {formatDate(saved.expiresAt)})</span>
                </span>
                <Button size="sm" variant="ghost" icon={RefreshCw} onClick={() => setReplaced(true)}>Replace</Button>
                <p className="w-full text-[11px] text-slate-500">Recorded by your institution for {saved.source}. It is reused for this inquiry and logged again. Consent forms are valid for {CONSENT_VALID_DAYS} days.</p>
              </div>
            ) : (
              <>
                <Checkbox checked={consent} onChange={(e) => setConsent(e.target.checked)} label="Signed borrower consent is on file for this inquiry" description="Consent template v2 (ANN-2026-025). Inquiries without consent are blocked and may lead to sanctions." />
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input label="Consent reference number" value={consentRef} onChange={(e) => setConsentRef(e.target.value)} placeholder="CNS-PGMF-24410" disabled={!consent} />
                  <label className="block space-y-1.5">
                    <span className="block text-xs font-medium text-slate-700">…or upload signed form (PDF/JPG)</span>
                    <input type="file" accept=".pdf,.jpg,.jpeg,.png" disabled={!consent} onChange={(e) => setConsentFile(e.target.files?.[0]?.name ?? '')} className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-primary file:px-3 file:py-2 file:text-xs file:font-medium file:text-white disabled:opacity-50" />
                  </label>
                </div>
                {saved && replaced && <Button size="sm" variant="ghost" onClick={() => setReplaced(false)}>Use consent on file ({saved.ref}) instead</Button>}
              </>
            )}
          </div>

          {!consentOk && (
            <Alert tone="warning" title="Inquiry blocked until consent is captured">Tick the consent box and enter the consent reference number or upload the signed form.</Alert>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[11px] text-slate-500">Rule set GR-2026.2 · data as of 31 Oct 2026 · searching is free; you pay only for the report you choose.</p>
            <Button type="submit" icon={Search} disabled={!ready || busy}>{busy ? 'Searching…' : 'Search registry'}</Button>
          </div>
        </CardBody>
      </form>
    </Card>
  );
}
