import clsx from 'clsx';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Copy, RotateCcw, Send } from 'lucide-react';
import { Alert, Button, Card, CardBody, useToast } from '@/components/ui';
import { useStore } from '@/context/StoreContext';
import { APPLICATION_FEE_MMK, LICENCE_SLA_DAYS, REQUIRED_DOCUMENTS, REVIEW_CHECKS, nextLicenceId } from '@/data/licensing';
import { formatMMK } from '@/lib/format';
import PageHero, { PageBody } from '../../components/PageHero';
import { readLocal, writeLocal } from '../../lib/storage';
import { nowStamp, trackingCode } from '../../data/licensingContent';
import { CapitalStep, DocumentsStep, EMPTY_FORM, FeeStep, InstitutionStep, OwnershipStep, ReviewStep, STEPS, shareTotal, toNumber, validateStep } from './ApplySteps';

const DRAFT_KEY = 'cic.public.licenceDraft.v1';
const STEP_HELP = [
  'Tell us who is applying and how we can reach you.',
  'Who owns and runs the institution.',
  'Your capital and where and how you plan to lend.',
  'Upload one file for each required document.',
  `Pay the ${formatMMK(APPLICATION_FEE_MMK)} application fee.`,
  'Check your answers, then submit.',
];

function Progress({ step, maxStep, goTo }) {
  return (
    <nav aria-label="Application steps">
      <p className="text-xs font-medium text-slate-600 sm:hidden">Step {step + 1} of {STEPS.length}: <span className="text-slate-900">{STEPS[step]}</span></p>
      <div className="mt-2 h-1.5 rounded-full bg-slate-200 sm:hidden" aria-hidden="true"><div className="h-1.5 rounded-full bg-primary" style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} /></div>
      <ol className="hidden gap-2 sm:grid sm:grid-cols-6">
        {STEPS.map((s, i) => (
          <li key={s}>
            <button
              type="button"
              disabled={i > maxStep}
              onClick={() => goTo(i)}
              aria-current={i === step ? 'step' : undefined}
              className={clsx('flex w-full flex-col items-start gap-1.5 rounded-lg border-t-4 pt-2 text-left text-xs font-medium disabled:cursor-not-allowed', i < step ? 'border-teal-600 text-slate-700' : i === step ? 'border-primary text-slate-900' : 'border-slate-200 text-slate-500')}
            >
              <span className="inline-flex items-center gap-1">{i < step ? <Check className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" /> : <span>{i + 1}.</span>}{s}</span>
              {i < step && <span className="sr-only">(completed)</span>}
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** Multi-step MFI licence application. Creates a `licenceApplications` record the Government Portal reviews. */
export default function ApplyPage() {
  const { licenceApplications, add, logAudit } = useStore();
  const toast = useToast();
  const draft = useRef(readLocal(DRAFT_KEY));
  const [form, setForm] = useState(() => ({ ...EMPTY_FORM, ...(draft.current?.form ?? {}) }));
  const [step, setStep] = useState(() => draft.current?.step ?? 0);
  const [maxStep, setMaxStep] = useState(() => draft.current?.maxStep ?? 0);
  const [errors, setErrors] = useState({});
  const [done, setDone] = useState(null);
  const [restored, setRestored] = useState(() => !!draft.current?.form?.institution?.name);
  const headingRef = useRef(null);
  const first = useRef(true);

  useEffect(() => { if (!done) writeLocal(DRAFT_KEY, { form, step, maxStep, savedAt: nowStamp() }); }, [form, step, maxStep, done]);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    window.scrollTo({ top: 0 });
    headingRef.current?.focus();
  }, [step, done]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const setIn = (group, k) => (e) => { const v = e.target.value; setForm((f) => ({ ...f, [group]: { ...f[group], [k]: v } })); };
  const goTo = (i) => { setErrors({}); setStep(i); };

  const next = () => {
    const e = validateStep(step, form);
    setErrors(e);
    if (Object.keys(e).length) return;
    const n = step + 1;
    setStep(n);
    setMaxStep((m) => Math.max(m, n));
  };

  const startOver = () => {
    writeLocal(DRAFT_KEY, null);
    setForm(EMPTY_FORM); setStep(0); setMaxStep(0); setErrors({}); setRestored(false);
  };

  const submit = () => {
    for (let s = 0; s < STEPS.length; s += 1) {
      const e = validateStep(s, form);
      if (Object.keys(e).length) { setErrors(e); setStep(s); return; }
    }
    const id = nextLicenceId(licenceApplications);
    const at = nowStamp();
    const i = form.institution;
    const documents = REQUIRED_DOCUMENTS.map((d) => ({ id: d.id, name: form.documents[d.id] ?? `${d.id}.pdf`, status: form.documents[d.id] ? 'Received' : 'Missing' }));
    const received = documents.filter((d) => d.status === 'Received').length;
    const record = {
      id,
      submittedAt: at,
      status: 'Submitted',
      type: form.type,
      institution: {
        name: i.name.trim(), short: i.short.trim(), companyRegNo: i.companyRegNo.trim(), region: i.region, township: i.township.trim(),
        address: i.address.trim(), phone: i.phone.trim(), email: i.email.trim(), website: i.website.trim(),
      },
      contact: { name: form.contact.name.trim(), position: form.contact.position.trim(), email: form.contact.email.trim().toLowerCase(), phone: form.contact.phone.trim() },
      capitalMmk: toNumber(form.capitalMmk),
      plannedTownships: form.plannedTownships,
      products: form.products,
      plannedBranches: toNumber(form.plannedBranches),
      directors: form.directors.map((d) => ({ name: d.name.trim(), role: d.role.trim(), share: toNumber(d.share) })),
      documents,
      feePaid: true,
      feeRef: form.feeRef,
      checks: Object.fromEntries(REVIEW_CHECKS.map((c) => [c.id, null])),
      officer: null,
      timeline: [{ at, by: 'Applicant', text: `Application submitted with ${received} of ${REQUIRED_DOCUMENTS.length} documents and fee paid (${form.feeRef})` }],
      messages: [],
    };
    add('licenceApplications', record);
    const code = trackingCode(id, record.contact.email);
    const sentAt = new Date().toISOString();
    add('outbox', {
      id: `MSG-${Date.now().toString(36).toUpperCase()}E`, kind: 'licence-ack', channel: 'Email', to: record.contact.email, applicationId: id, sentAt, status: 'Delivered',
      body: `Central Bank of Myanmar — we received the MFI licence application ${id} for ${record.institution.name} on ${at}. Tracking code: ${code}. Fee ${formatMMK(APPLICATION_FEE_MMK)} received (${form.feeRef}). We aim to decide within ${LICENCE_SLA_DAYS} working days of a complete application. Track it at cic.gov.mm/licensing/track.`,
    });
    add('outbox', {
      id: `MSG-${Date.now().toString(36).toUpperCase()}S`, kind: 'licence-ack', channel: 'SMS', to: record.contact.phone, applicationId: id, sentAt, status: 'Delivered',
      body: `CBM: MFI licence application ${id} received. Tracking code ${code}. Track at cic.gov.mm/licensing/track`,
    });
    logAudit({ actor: record.contact.name, role: 'public', tenant: 'PUBLIC', module: 'Public · MFI licence application', action: 'LICENCE_APPLICATION_SUBMITTED', target: id, purpose: `${record.institution.name} (${record.type}) · ${received}/${REQUIRED_DOCUMENTS.length} documents · fee ${form.feeRef}` });
    writeLocal(DRAFT_KEY, null);
    setDone({ ...record, code, received });
  };

  const hero = <PageHero title="MFI licence application" subtitle="Apply to the Central Bank of Myanmar for a microfinance licence." breadcrumbs={[{ label: 'MFI licence', to: '/licensing' }, { label: 'Apply' }]} />;

  if (done) {
    const copy = (v, what) => { try { navigator.clipboard.writeText(v); toast(`${what} copied`, 'success'); } catch { /* clipboard unavailable */ } };
    return (
      <>
        {hero}
        <PageBody className="max-w-3xl">
          <Card>
            <CardBody className="p-6 text-center sm:p-8">
              <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" aria-hidden="true" />
              <h2 ref={headingRef} tabIndex={-1} className="mt-4 text-xl font-bold text-slate-900 focus:outline-none" role="status">Your application has been submitted</h2>
              <p className="mt-2 text-sm text-slate-600">We sent a confirmation to <strong>{done.contact.email}</strong> and an SMS to {done.contact.phone}. Keep these details to track your application.</p>
              <div className="mx-auto mt-6 grid max-w-lg gap-3 sm:grid-cols-2">
                {[['Application ID', done.id], ['Tracking code', done.code]].map(([label, v]) => (
                  <div key={label} className="rounded-xl bg-primary-50 px-4 py-3">
                    <p className="text-[11px] text-slate-600">{label}</p>
                    <p className="flex items-center justify-center gap-2 font-mono text-xl font-bold tracking-wide text-primary">
                      {v}
                      <button type="button" aria-label={`Copy ${label.toLowerCase()}`} onClick={() => copy(v, label)} className="rounded p-1 hover:bg-primary-100"><Copy className="h-4 w-4" aria-hidden="true" /></button>
                    </p>
                  </div>
                ))}
              </div>
              <dl className="mx-auto mt-6 grid max-w-lg gap-3 text-left text-sm sm:grid-cols-2">
                <div><dt className="text-[11px] text-slate-500">Institution</dt><dd className="font-medium">{done.institution.name}</dd></div>
                <div><dt className="text-[11px] text-slate-500">Submitted</dt><dd className="font-medium">{done.submittedAt}</dd></div>
                <div><dt className="text-[11px] text-slate-500">Documents</dt><dd className="font-medium">{done.received} of {REQUIRED_DOCUMENTS.length}</dd></div>
                <div><dt className="text-[11px] text-slate-500">Fee</dt><dd className="font-medium">{formatMMK(APPLICATION_FEE_MMK)} · {done.feeRef}</dd></div>
              </dl>
              <Alert tone="info" className="mt-6 text-left" title="What happens next">
                The licensing office screens your application, usually within 5 working days. If anything is missing we will email you and post a message on the tracking page. We aim to decide within {LICENCE_SLA_DAYS} working days of a complete application.
              </Alert>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Link to={`/licensing/track?id=${done.id}`} className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-white hover:bg-primary-700">Track this application <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
                <Link to="/licensing" className="inline-flex h-10 items-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50">Back to licensing information</Link>
              </div>
            </CardBody>
          </Card>
        </PageBody>
      </>
    );
  }

  const StepView = [InstitutionStep, OwnershipStep, CapitalStep, DocumentsStep, FeeStep, ReviewStep][step];
  const errorCount = Object.keys(errors).length;

  return (
    <>
      {hero}
      <PageBody className="max-w-5xl">
        {restored && (
          <Alert tone="info" className="mb-4" title="We restored your saved draft" action={<Button variant="ghost" size="sm" icon={RotateCcw} onClick={startOver}>Start over</Button>}>
            Your answers are saved in this browser as you type.
          </Alert>
        )}
        <Progress step={step} maxStep={maxStep} goTo={goTo} />
        <Card className="mt-5">
          <CardBody className="space-y-5 p-4 sm:p-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">Step {step + 1} of {STEPS.length}</p>
              <h2 ref={headingRef} tabIndex={-1} className="mt-1 text-lg font-bold text-slate-900 focus:outline-none">{STEPS[step]}</h2>
              <p className="mt-0.5 text-sm text-slate-600">{STEP_HELP[step]}</p>
            </div>
            {errorCount > 0 && <Alert tone="danger" title="Please fix the highlighted answers">{errorCount === 1 ? 'One answer needs' : `${errorCount} answers need`} your attention before you can continue.</Alert>}
            <StepView form={form} set={set} setIn={setIn} errors={errors} goTo={goTo} />
            {step === 1 && shareTotal(form.directors) < 100 && shareTotal(form.directors) > 0 && <p className="text-[11px] text-slate-500">Shares listed add up to less than 100%. That is fine if the remaining owners each hold less than 5%.</p>}
            <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                {step > 0 && <Button variant="outline" icon={ArrowLeft} onClick={() => goTo(step - 1)}>Back</Button>}
                <span className="text-[11px] text-slate-500">Draft saved automatically</span>
              </div>
              {step < STEPS.length - 1
                ? <Button onClick={next}>Save and continue <ArrowRight className="h-4 w-4" aria-hidden="true" /></Button>
                : <Button variant="success" icon={Send} onClick={submit}>Submit application</Button>}
            </div>
          </CardBody>
        </Card>
      </PageBody>
    </>
  );
}
