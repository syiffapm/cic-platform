import clsx from 'clsx';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Award, Check, CircleAlert, Clock, KeyRound, LogOut, Mail, MessageSquare, Send, Upload, X } from 'lucide-react';
import { Alert, Badge, Button, Card, CardBody, CardHeader, Input, Modal, Textarea, Timeline, useToast } from '@/components/ui';
import { useStore } from '@/context/StoreContext';
import { LICENCE_OPEN, LICENCE_SLA_DAYS, MIN_CAPITAL_MMK, REQUIRED_DOCUMENTS, licenceStatusTone } from '@/data/licensing';
import { formatDate, formatMMK, formatNumber } from '@/lib/format';
import PageHero, { PageBody } from '../../components/PageHero';
import { LICENSING_OFFICE, PROCESS_STEPS, STATUS_HELP, STATUS_STEP, TRACK_DEMO_CODE, addWorkingDays, nowStamp, trackingCode, workingDaysBetween } from '../../data/licensingContent';

const toDate = (stamp) => new Date(String(stamp).replace(' ', 'T'));
const maskEmail = (e) => e.replace(/^(.)(.*)(@.*)$/, (_, a, b, c) => `${a}${'•'.repeat(Math.min(6, b.length))}${c}`);
const docLabel = (id) => REQUIRED_DOCUMENTS.find((d) => d.id === id)?.label ?? id;

function StatusStepper({ status }) {
  const current = STATUS_STEP[status] ?? 0;
  const finished = status === 'Licence issued';
  const failed = status === 'Rejected';
  return (
    <ol className="grid gap-3 sm:grid-cols-5" aria-label="Application progress">
      {PROCESS_STEPS.map((s, i) => {
        const done = i < current || (finished && i === current);
        const here = i === current && !finished;
        return (
          <li key={s.title} className="flex items-center gap-2 sm:flex-col sm:items-start" aria-current={here ? 'step' : undefined}>
            <span className={clsx('flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
              done ? 'bg-teal-700 text-white' : here && failed ? 'bg-red-600 text-white' : here ? 'bg-primary text-white ring-4 ring-primary-100' : 'bg-slate-200 text-slate-600')}>
              {done ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : here && failed ? <X className="h-3.5 w-3.5" aria-hidden="true" /> : i + 1}
            </span>
            <span className={clsx('text-xs font-medium', here ? 'text-slate-900' : 'text-slate-600')}>
              {s.title}{done && <span className="sr-only"> (done)</span>}{here && <span className="sr-only"> (current)</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function Sla({ app }) {
  if (!LICENCE_OPEN.includes(app.status)) return null;
  const due = addWorkingDays(toDate(app.submittedAt), LICENCE_SLA_DAYS);
  const left = workingDaysBetween(new Date(), due);
  const used = Math.min(LICENCE_SLA_DAYS, Math.max(0, LICENCE_SLA_DAYS - left));
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <p className="flex items-center gap-2 text-sm font-semibold text-slate-900"><Clock className="h-4 w-4 text-primary" aria-hidden="true" />Service standard: {LICENCE_SLA_DAYS} working days</p>
      <p className="mt-1 text-sm text-slate-700">
        {left >= 0 ? <><strong>{formatNumber(left)}</strong> working days left · target date {formatDate(due)}</> : <>Target date {formatDate(due)} has passed. Contact the licensing office if you have not heard from us.</>}
      </p>
      <div className="mt-2 h-2 rounded-full bg-slate-100" role="progressbar" aria-label="Working days used" aria-valuemin={0} aria-valuemax={LICENCE_SLA_DAYS} aria-valuenow={used}>
        <div className={clsx('h-2 rounded-full', left < 10 ? 'bg-amber-500' : 'bg-teal-600')} style={{ width: `${(used / LICENCE_SLA_DAYS) * 100}%` }} />
      </div>
      {app.status === 'Information requested' && <p className="mt-2 text-xs text-amber-800">The clock is paused while we wait for your reply.</p>}
    </div>
  );
}

function ReplyForm({ app, onSent }) {
  const { patch, logAudit } = useStore();
  const missing = app.documents.filter((d) => d.status !== 'Received');
  const [text, setText] = useState('');
  const [files, setFiles] = useState({});
  const [capital, setCapital] = useState('');
  const [error, setError] = useState('');
  const min = MIN_CAPITAL_MMK[app.type];

  const send = (e) => {
    e.preventDefault();
    if (text.trim().length < 10) { setError('Write a short reply of at least 10 characters.'); return; }
    setError('');
    const at = nowStamp();
    const uploaded = Object.keys(files);
    const newCapital = Number(capital) || 0;
    patch('licenceApplications', app.id, (a) => ({
      status: 'Under review',
      capitalMmk: newCapital > 0 ? newCapital : a.capitalMmk,
      documents: a.documents.map((d) => (files[d.id] ? { ...d, name: files[d.id], status: 'Received' } : d)),
      messages: [...a.messages, { at, from: `${a.contact.name} (applicant)`, text: text.trim() }],
      timeline: [...a.timeline, { at, by: 'Applicant', text: `Reply sent${uploaded.length ? ` with ${uploaded.length} document${uploaded.length > 1 ? 's' : ''} uploaded (${uploaded.map(docLabel).join('; ')})` : ''}${newCapital > 0 ? `; paid-up capital updated to ${formatMMK(newCapital)}` : ''}` }],
    }));
    logAudit({ actor: app.contact.name, role: 'public', tenant: 'PUBLIC', module: 'Public · MFI licence tracking', action: 'LICENCE_INFO_PROVIDED', target: app.id, purpose: `${uploaded.length} document(s) uploaded` });
    onSent();
  };

  return (
    <form onSubmit={send} noValidate className="space-y-4">
      <Textarea label="Your reply to the licensing office" required rows={4} value={text} onChange={(e) => setText(e.target.value)} error={error} maxLength={2000} />
      {missing.length > 0 && (
        <fieldset className="rounded-lg border border-slate-200 p-3">
          <legend className="px-1 text-xs font-semibold text-slate-700">Upload missing documents</legend>
          <ul className="divide-y divide-slate-100">
            {missing.map((d) => (
              <li key={d.id} className="flex flex-col gap-2 py-2.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="text-sm text-slate-800">{docLabel(d.id)}</p>
                  <p className={clsx('truncate text-xs', files[d.id] ? 'text-emerald-700' : 'text-amber-800')}>{files[d.id] ? `Ready to send: ${files[d.id]}` : 'Missing'}</p>
                </div>
                <input id={`reply-${d.id}`} type="file" accept=".pdf,.jpg,.jpeg,.png" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) setFiles((x) => ({ ...x, [d.id]: f.name })); e.target.value = ''; }} />
                <label htmlFor={`reply-${d.id}`} className="inline-flex h-9 w-fit shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50">
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />{files[d.id] ? 'Replace' : 'Upload'}<span className="sr-only"> {docLabel(d.id)}</span>
                </label>
              </li>
            ))}
          </ul>
        </fieldset>
      )}
      {app.capitalMmk < min && (
        <Input
          label="Updated paid-up capital (MMK, optional)"
          inputMode="numeric"
          value={capital ? formatNumber(Number(capital)) : ''}
          onChange={(e) => setCapital(e.target.value.replace(/[^\d]/g, ''))}
          hint={`Currently ${formatMMK(app.capitalMmk)}; the minimum for a ${app.type} is ${formatMMK(min)}. Upload the new bank statement above.`}
          className="max-w-sm"
        />
      )}
      <Button type="submit" icon={Send}>Send reply</Button>
    </form>
  );
}

function ApplicationView({ app, onSignOut }) {
  const { patch, logAudit } = useStore();
  const toast = useToast();
  const [confirmWithdraw, setConfirmWithdraw] = useState(false);
  const canWithdraw = LICENCE_OPEN.includes(app.status);
  const received = app.documents.filter((d) => d.status === 'Received').length;

  const withdraw = () => {
    const at = nowStamp();
    patch('licenceApplications', app.id, (a) => ({ status: 'Withdrawn', timeline: [...a.timeline, { at, by: 'Applicant', text: 'Application withdrawn by the applicant' }] }));
    logAudit({ actor: app.contact.name, role: 'public', tenant: 'PUBLIC', module: 'Public · MFI licence tracking', action: 'LICENCE_APPLICATION_WITHDRAWN', target: app.id });
    setConfirmWithdraw(false);
    toast('Application withdrawn', 'success');
  };

  return (
    <div className="space-y-5">
      <Card>
        <CardBody className="space-y-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <p className="font-mono text-xs text-slate-500">{app.id}</p>
              <h2 className="text-lg font-bold text-slate-900">{app.institution.name}</h2>
              <p className="text-xs text-slate-600">{app.type} · submitted {formatDate(toDate(app.submittedAt))}</p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Badge tone={licenceStatusTone(app.status)} className="text-xs">{app.status}</Badge>
              <Button variant="ghost" size="sm" icon={LogOut} onClick={onSignOut}>Close</Button>
            </div>
          </div>
          <p className="text-sm text-slate-700" role="status">{STATUS_HELP[app.status]}</p>
          {app.status !== 'Withdrawn' && <StatusStepper status={app.status} />}
        </CardBody>
      </Card>

      {app.status === 'Licence issued' && app.decision && (
        <Card className="border-emerald-200">
          <CardBody className="space-y-4">
            <div className="flex items-start gap-3">
              <Award className="h-8 w-8 shrink-0 text-emerald-600" aria-hidden="true" />
              <div>
                <p className="text-xs text-slate-500">Licence number</p>
                <p className="font-mono text-2xl font-bold text-slate-900">{app.decision.licenceNo}</p>
                <p className="text-xs text-slate-600">{app.decision.tier} · approved by {app.decision.by} on {formatDate(toDate(app.decision.at))}</p>
              </div>
            </div>
            {app.decision.conditions && <div className="rounded-lg bg-slate-50 p-3 text-sm"><p className="text-xs font-semibold text-slate-700">Conditions of the licence</p><p className="mt-1 text-slate-700">{app.decision.conditions}</p></div>}
            <Alert tone="success" title="Next: set up your CIC access">
              Your administrator invitation was sent to <strong>{app.contact.email}</strong>. Sign in at the{' '}
              <Link to="/workspace/login" className="font-semibold underline">MFI Member Portal</Link> to add your staff and start reporting loans. Your institution now appears in the <Link to="/mfi-directory" className="font-semibold underline">MFI Directory</Link>.
            </Alert>
          </CardBody>
        </Card>
      )}

      {app.status === 'Rejected' && app.decision && (
        <Alert tone="danger" title="Reasons for the decision">{app.decision.reason} You may apply again after six months once these points are fixed.</Alert>
      )}

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          {app.status === 'Information requested' && (
            <Card className="border-amber-200">
              <CardHeader icon={CircleAlert} title="The licensing office needs more information" subtitle="Reply within 15 working days. Your application goes back to review when you send it." />
              <CardBody>
                <ReplyForm app={app} onSent={() => toast('Reply sent. Your application is back under review.', 'success')} />
              </CardBody>
            </Card>
          )}

          <Card>
            <CardHeader icon={MessageSquare} title="Messages" subtitle="From the licensing office and your replies" />
            <CardBody>
              {app.messages.length === 0
                ? <p className="text-sm text-slate-500">No messages yet. We will email you when there is news.</p>
                : (
                  <ul className="space-y-3">
                    {app.messages.map((m, i) => {
                      const mine = /applicant/i.test(m.from);
                      return (
                        <li key={i} className={clsx('rounded-lg p-3 text-sm', mine ? 'ml-6 bg-primary-50' : 'mr-6 bg-slate-50')}>
                          <p className="text-[11px] font-semibold text-slate-600">{m.from} · {m.at}</p>
                          <p className="mt-1 text-slate-800">{m.text}</p>
                        </li>
                      );
                    })}
                  </ul>
                )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="History" />
            <CardBody>
              <Timeline items={[...app.timeline].reverse().map((t, i) => ({ title: t.text, time: t.at, actor: t.by, tone: i === 0 ? 'current' : 'done' }))} />
            </CardBody>
          </Card>
        </div>

        <aside className="space-y-5">
          <Sla app={app} />
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-sm font-semibold text-slate-900">Documents ({received} of {app.documents.length})</p>
            <ul className="mt-2 space-y-1.5">
              {app.documents.map((d) => (
                <li key={d.id} className="flex items-start gap-2 text-xs">
                  {d.status === 'Received' ? <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden="true" /> : <CircleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" aria-hidden="true" />}
                  <span className="text-slate-700">{docLabel(d.id)} <span className="sr-only">— {d.status}</span>{d.status !== 'Received' && <span className="font-medium text-amber-800"> · {d.status}</span>}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 text-sm">
            <p className="font-semibold text-slate-900">Licensing office</p>
            <a href={`mailto:${LICENSING_OFFICE.email}`} className="mt-1 flex items-center gap-1.5 text-primary hover:underline"><Mail className="h-4 w-4" aria-hidden="true" />{LICENSING_OFFICE.email}</a>
            <p className="mt-1 text-xs text-slate-500">{LICENSING_OFFICE.phone} · {LICENSING_OFFICE.hours}</p>
          </div>
          {canWithdraw && (
            <div className="rounded-xl border border-slate-200 bg-white p-4 text-sm">
              <p className="font-semibold text-slate-900">Withdraw this application</p>
              <p className="mt-1 text-xs text-slate-600">You can withdraw at any time before a decision. The fee is not refunded once screening has started.</p>
              <Button variant="outline" size="sm" className="mt-3 border-red-300 text-red-700 hover:bg-red-50" onClick={() => setConfirmWithdraw(true)}>Withdraw application</Button>
            </div>
          )}
        </aside>
      </div>

      <Modal
        open={confirmWithdraw}
        onClose={() => setConfirmWithdraw(false)}
        title="Withdraw this application?"
        size="sm"
        footer={<><Button variant="outline" onClick={() => setConfirmWithdraw(false)}>Keep my application</Button><Button variant="danger" onClick={withdraw}>Withdraw</Button></>}
      >
        <p className="text-sm text-slate-700">The licensing office will stop reviewing {app.id}. This cannot be undone; to continue later you would need to submit a new application and pay the fee again.</p>
      </Modal>
    </div>
  );
}

/** Applicant tracking: application ID + contact email, then a code sent by email. */
export default function TrackPage() {
  const { licenceApplications } = useStore();
  const [params] = useSearchParams();
  const [id, setId] = useState(params.get('id') ?? '');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [stage, setStage] = useState('find');
  const [found, setFound] = useState(null);
  const [error, setError] = useState('');
  const app = found ? licenceApplications.find((a) => a.id === found) : null;

  const find = (e) => {
    e.preventDefault();
    const wantId = id.trim().toUpperCase();
    const wantEmail = email.trim().toLowerCase();
    if (!wantId || !wantEmail) { setError('Enter both the application ID and the contact email.'); return; }
    const match = licenceApplications.find((a) => a.id.toUpperCase() === wantId && [a.contact?.email, a.institution?.email].some((x) => x?.toLowerCase() === wantEmail));
    if (!match) { setError('We could not find an application with that ID and email. Check both and try again.'); return; }
    setError('');
    setFound(match.id);
    setCode('');
    setStage('code');
  };

  const verify = (e) => {
    e.preventDefault();
    const v = code.trim().toUpperCase();
    if (v === TRACK_DEMO_CODE || v === trackingCode(app.id, email)) { setError(''); setStage('view'); return; }
    setError('That code is not correct. Check the email we sent and try again.');
  };

  const signOut = () => { setStage('find'); setFound(null); setCode(''); setEmail(''); setId(''); };

  return (
    <>
      <PageHero title="Track a licence application" subtitle="See where your MFI licence application is, read messages from the licensing office and reply." breadcrumbs={[{ label: 'MFI licence', to: '/licensing' }, { label: 'Track' }]} />
      <PageBody className={stage === 'view' ? '' : 'max-w-xl'}>
        {stage === 'find' && (
          <Card>
            <CardBody>
              <form onSubmit={find} noValidate className="space-y-4">
                <Input label="Application ID" required value={id} onChange={(e) => setId(e.target.value)} placeholder="LIC-2026-0000" autoComplete="off" />
                <Input label="Contact email" required type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" hint="The email of the contact person on the application" />
                {error && <Alert tone="danger">{error}</Alert>}
                <Button type="submit" className="w-full sm:w-auto">Continue</Button>
              </form>
              <p className="mt-5 border-t border-slate-100 pt-4 text-xs text-slate-500">Have not applied yet? <Link to="/licensing" className="font-semibold text-primary underline">Read about the MFI licence</Link> or <Link to="/licensing/apply" className="font-semibold text-primary underline">start an application</Link>.</p>
            </CardBody>
          </Card>
        )}
        {stage === 'code' && app && (
          <Card>
            <CardBody>
              <form onSubmit={verify} noValidate className="space-y-4">
                <div className="flex items-start gap-3">
                  <KeyRound className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
                  <p className="text-sm text-slate-700">We sent a 6-digit code to <strong>{maskEmail(email.trim())}</strong>. Enter it below, or use the tracking code from your confirmation.</p>
                </div>
                <Input label="Code" required value={code} onChange={(e) => setCode(e.target.value)} inputMode="text" autoComplete="one-time-code" maxLength={6} className="max-w-[12rem]" />
                <p className="rounded-lg bg-slate-50 p-2 text-[11px] text-slate-600">Demo: the email code is {TRACK_DEMO_CODE}.</p>
                {error && <Alert tone="danger">{error}</Alert>}
                <div className="flex flex-wrap gap-3">
                  <Button type="submit">View application</Button>
                  <Button variant="ghost" onClick={() => { setStage('find'); setError(''); }}>Back</Button>
                </div>
              </form>
            </CardBody>
          </Card>
        )}
        {stage === 'view' && app && <ApplicationView app={app} onSignOut={signOut} />}
      </PageBody>
    </>
  );
}
