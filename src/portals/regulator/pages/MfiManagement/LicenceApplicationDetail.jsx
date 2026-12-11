import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import clsx from 'clsx';
import {
  ArrowRight, CheckCircle2, ClipboardCheck, Eye, FileText, Gavel, Mail, MessageSquare, PlayCircle, Search, Send, ThumbsDown, ThumbsUp, Undo2, XCircle,
} from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { LICENCE_OPEN, LICENCE_SLA_DAYS, REQUIRED_DOCUMENTS, REVIEW_CHECKS } from '@/data/licensing';
import { formatMMK } from '@/lib/format';
import {
  Alert, Badge, Button, Card, CardBody, CardHeader, EmptyState, Input, MakerCheckerBanner, Modal, PageHeader, Select, Textarea, Timeline, useToast,
} from '@/components/ui';
import ConfirmReasonModal from '@/portals/government/components/ConfirmReasonModal';
import { useGovAccess } from '@/portals/government/lib/access';
import { DefList } from '../../components/common';
import { LicenceStatusBadge, SlaBar } from '../../components/mfi/licensingWidgets';
import { capitalCheck, checksPassed, missingDocuments, slaOf, useLicenceActions } from '../../lib/licensing';

const EDITABLE = ['Submitted', 'Screening', 'Information requested', 'Under review'];
const TIERS = ['Tier 1', 'Tier 2', 'Tier 3'];
const CHECK_STATES = [[true, 'Pass'], [false, 'Fail'], [null, 'Not checked']];

/** One licence application: review, checklist, messages, recommendation (maker) and decision (checker). */
export default function LicenceApplicationDetail() {
  const { id } = useParams();
  const { licenceApplications = [] } = useStore();
  const { can, user } = useGovAccess();
  const actions = useLicenceActions();
  const toast = useToast();
  const [modal, setModal] = useState(null); // info | message | inspection | recommend-approve | recommend-reject | approve | reject | return
  const [doc, setDoc] = useState(null);
  const app = licenceApplications.find((a) => a.id === id);

  if (!app) {
    return <EmptyState title="Application not found" description={`No licence application with ID ${id}.`} action={<Link to="/gov/licensing"><Button variant="outline">Back to licence applications</Button></Link>} />;
  }

  const open = LICENCE_OPEN.includes(app.status);
  const canWork = can('gov.institutions', 'update') && EDITABLE.includes(app.status);
  const canApprove = can('gov.institutions', 'approve');
  const block = actions.decisionBlock(app);
  const canDecide = canApprove && app.status === 'Recommended' && !block;
  const cap = capitalCheck(app);
  const sla = slaOf(app);
  const passed = checksPassed(app);
  const allPassed = passed === REVIEW_CHECKS.length;
  const missing = missingDocuments(app);
  const inst = app.institution ?? {};
  const pending = actions.pendingApprovalFor(app);

  const done = (msg, tone = 'success') => { toast(msg, tone); setModal(null); };

  return (
    <div>
      <PageHeader
        title={inst.name}
        subtitle={`${app.id} · ${app.type} · ${inst.township}, ${inst.region} · submitted ${app.submittedAt}`}
        breadcrumbs={[{ label: 'MFI management', to: '/gov/mfi-management' }, { label: 'Licence applications', to: '/gov/licensing' }, { label: app.id }]}
        actions={<LicenceStatusBadge status={app.status} />}
      />

      {app.status === 'Withdrawn' && (
        <Alert tone="info" className="mb-4" title="Withdrawn by the applicant">
          This application was withdrawn{app.withdrawnAt ? ` on ${app.withdrawnAt}` : ''}. It is kept for the record and can no longer be changed.
        </Alert>
      )}
      {app.status === 'Licence issued' && app.decision && (
        <Alert tone="success" className="mb-4" title={`Licence ${app.decision.licenceNo} issued (${app.decision.tier})`}
          action={app.institutionId && <Link to={`/gov/mfi/${app.institutionId}`} className="shrink-0 text-xs font-semibold text-emerald-900 underline">Open in the institution register</Link>}>
          Approved by {app.decision.by} on {app.decision.at}. {app.decision.conditions ? `Conditions: ${app.decision.conditions}` : ''}
        </Alert>
      )}
      {app.status === 'Rejected' && app.decision && (
        <Alert tone="danger" className="mb-4" title={`Rejected by ${app.decision.by} on ${app.decision.at}`}>{app.decision.reason}</Alert>
      )}

      {/* Next step for the signed-in role */}
      <NextStep
        app={app} canWork={canWork} canApprove={canApprove} canDecide={canDecide} block={block} allPassed={allPassed} capOk={cap.ok} passed={passed} pending={pending}
        onAction={(m) => {
          if (m === 'screen') { actions.startScreening(app); toast(`${app.id}: screening started`, 'success'); return; }
          if (m === 'review') { actions.startReview(app); toast(`${app.id}: moved to full review`, 'success'); return; }
          setModal(m);
        }}
      />

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="min-w-0 space-y-6 xl:col-span-2">
          <Card>
            <CardHeader title="Applicant and institution" subtitle="As entered on the public application form" />
            <CardBody className="space-y-5">
              <DefList cols={3} items={[
                ['Legal name', inst.name], ['Short name', inst.short], ['Type', app.type],
                ['Registration no.', inst.companyRegNo], ['Head office', `${inst.address ?? ''}`], ['Region / township', `${inst.region} · ${inst.township}`],
                ['Phone', inst.phone], ['Email', inst.email], ['Website', inst.website || '—'],
              ]} />
              <div className="border-t border-slate-100 pt-4">
                <p className="mb-2 text-xs font-semibold text-slate-700">Contact person</p>
                <DefList cols={3} items={[['Name', app.contact?.name], ['Position', app.contact?.position], ['Email / phone', `${app.contact?.email ?? ''} · ${app.contact?.phone ?? ''}`]]} />
              </div>
              <div className="border-t border-slate-100 pt-4">
                <p className="mb-2 text-xs font-semibold text-slate-700">Business plan</p>
                <DefList cols={3} items={[
                  ['Planned townships', (app.plannedTownships ?? []).join(', ') || '—'],
                  ['Products', (app.products ?? []).join(', ') || '—'],
                  ['Planned branches', app.plannedBranches ?? '—'],
                ]} />
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Directors and shareholders" subtitle="Screened against sanctions lists and the fit-and-proper criteria" />
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-left text-[11px] uppercase tracking-wide text-slate-500">
                  <tr><th className="px-5 py-2 font-semibold">Name</th><th className="px-5 py-2 font-semibold">Role</th><th className="px-5 py-2 text-right font-semibold">Shareholding</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(app.directors ?? []).map((d) => (
                    <tr key={d.name}><td className="px-5 py-2 font-medium text-slate-800">{d.name}</td><td className="px-5 py-2 text-slate-600">{d.role}</td><td className="px-5 py-2 text-right tabular-nums">{d.share ? `${d.share}%` : '—'}</td></tr>
                  ))}
                  {!(app.directors ?? []).length && <tr><td colSpan={3} className="px-5 py-3 text-slate-500">No directors listed.</td></tr>}
                </tbody>
              </table>
            </div>
          </Card>

          <Card>
            <CardHeader title="Documents" subtitle={`${REQUIRED_DOCUMENTS.length - missing.length} of ${REQUIRED_DOCUMENTS.length} received${missing.length ? ` · ${missing.length} missing` : ''}`} icon={FileText} />
            <ul className="divide-y divide-slate-100">
              {REQUIRED_DOCUMENTS.map((d) => {
                const file = (app.documents ?? []).find((x) => x.id === d.id) ?? { status: 'Missing' };
                const received = file.status !== 'Missing';
                return (
                  <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-slate-800">{d.label}</p>
                      <p className="text-[11px] text-slate-500">{received ? file.name : 'Not uploaded'} · used for: {REVIEW_CHECKS.find((c) => c.id === d.check)?.label}</p>
                    </div>
                    <Badge tone={received ? 'green' : 'red'}>{received ? file.status : 'Missing'}</Badge>
                    {received && <Button size="sm" variant="ghost" icon={Eye} onClick={() => setDoc({ ...d, ...file })} aria-label={`View ${d.label}`}>View</Button>}
                  </li>
                );
              })}
            </ul>
          </Card>

          <Checklist app={app} editable={canWork} cap={cap} onSet={(checkId, value, note) => actions.setCheck(app, checkId, value, note)} />

          <Card>
            <CardHeader title="Messages with the applicant" subtitle="Sent by email and shown on the applicant's tracking page" icon={MessageSquare}
              action={canWork && <Button size="sm" variant="outline" icon={Send} onClick={() => setModal('message')}>New message</Button>} />
            <CardBody>
              {(app.messages ?? []).length ? (
                <ul className="space-y-3">
                  {app.messages.map((m, i) => {
                    const fromUs = /MCIC|CIC|Licensing/i.test(m.from ?? '');
                    return (
                      <li key={i} className={clsx('max-w-[92%] rounded-lg border p-3 text-sm', fromUs ? 'ml-auto border-primary-100 bg-primary-50' : 'border-slate-200 bg-white')}>
                        <p className="text-[11px] font-semibold text-slate-600">{m.from}{m.by ? ` · ${m.by}` : ''} · {m.at}</p>
                        <p className="mt-1 whitespace-pre-line break-words text-slate-800">{m.text}</p>
                      </li>
                    );
                  })}
                </ul>
              ) : <p className="text-sm text-slate-500">No messages yet.</p>}
            </CardBody>
          </Card>
        </div>

        <div className="min-w-0 space-y-6">
          <Card>
            <CardHeader title="Key checks" />
            <CardBody className="space-y-4 text-sm">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Paid-up capital (automatic check)</p>
                <p className={clsx('mt-0.5 text-lg font-bold tabular-nums', cap.ok ? 'text-slate-900' : 'text-red-700')}>{formatMMK(cap.capital)}</p>
                <p className="text-xs text-slate-600">Minimum for {app.type}: {formatMMK(cap.min)}</p>
                <Badge tone={cap.ok ? 'green' : 'red'} className="mt-1">{cap.ok ? 'Meets the minimum' : `Short by ${formatMMK(cap.gap, { compact: true })}`}</Badge>
              </div>
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Application fee</p>
                <p className="mt-0.5 text-slate-800">{app.feePaid ? <>Paid · <span className="font-mono text-xs">{app.feeRef}</span></> : 'Not paid'}</p>
                <Badge tone={app.feePaid ? 'green' : 'amber'} className="mt-1">{app.feePaid ? 'Paid' : 'Unpaid'}</Badge>
              </div>
              <div>
                <p className="mb-1 text-[11px] font-medium uppercase tracking-wide text-slate-500">Service standard ({LICENCE_SLA_DAYS} working days)</p>
                <SlaBar app={app} />
                <p className="mt-1 text-[11px] text-slate-500">{open ? `Due by ${sla.due}` : 'Clock stopped'}{app.status === 'Information requested' && app.infoDueAt ? ` · applicant reply due ${app.infoDueAt}` : ''}</p>
              </div>
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Review checklist</p>
                <p className="mt-0.5 text-slate-800">{passed} of {REVIEW_CHECKS.length} checks passed</p>
              </div>
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Licensing officer</p>
                <p className="mt-0.5 text-slate-800">{app.officer ?? 'Not assigned'}</p>
              </div>
            </CardBody>
          </Card>

          {app.recommendation && (
            <Card className="border-violet-200">
              <CardHeader title="Officer's recommendation" icon={Gavel} />
              <CardBody className="space-y-2 text-sm">
                <Badge tone={app.recommendation.outcome === 'Approve' ? 'green' : 'red'}>Recommend to {app.recommendation.outcome === 'Approve' ? 'approve' : 'reject'}</Badge>
                <p className="text-slate-800">{app.recommendation.note}</p>
                <p className="text-[11px] text-slate-500">{app.recommendation.by} · {app.recommendation.at}{app.recommendation.approvalId ? ` · request ${app.recommendation.approvalId}` : ''}</p>
                {app.recommendation.returned && <Alert tone="warning" title={`Returned by ${app.recommendation.returned.by}`}>{app.recommendation.returned.reason}</Alert>}
              </CardBody>
            </Card>
          )}

          <Card>
            <CardHeader title="Timeline" subtitle="Every step is also written to the audit log" />
            <CardBody>
              <Timeline items={[...(app.timeline ?? [])].reverse().map((t, i) => ({ title: t.text, time: t.at, actor: t.by, tone: i === 0 ? 'current' : 'done' }))} />
            </CardBody>
          </Card>
        </div>
      </div>

      {/* ---------- modals ---------- */}
      <TextModal
        open={modal === 'info'} title="Request information from the applicant" subtitle={`${app.id} · sent to ${app.contact?.email}`}
        label="What the applicant must provide" confirm="Send request" withDays
        initial={[missing.length ? `Please upload: ${missing.map((m) => REQUIRED_DOCUMENTS.find((d) => d.id === m.id)?.label).join('; ')}.` : '', !cap.ok ? `Show paid-up capital of at least ${formatMMK(cap.min)}.` : ''].filter(Boolean).join(' ')}
        note="The status changes to “Information requested” and the applicant gets an email. The service clock keeps running."
        onClose={() => setModal(null)}
        onConfirm={(text, days) => { const to = actions.requestInformation(app, text, days); done(`Information request sent to ${to}`); }}
      />
      <TextModal
        open={modal === 'message'} title="Message to the applicant" subtitle={`${app.id} · ${app.contact?.email}`} label="Message" confirm="Send message"
        onClose={() => setModal(null)} onConfirm={(text) => { actions.sendMessage(app, text); done('Message sent'); }}
      />
      <TextModal
        open={modal === 'inspection'} title="Record the head-office inspection" subtitle={`${inst.address}`} label="Inspection findings" confirm="Mark inspection done"
        initial="Inspection carried out at the head office; premises, systems and records satisfactory."
        onClose={() => setModal(null)} onConfirm={(text) => { actions.markInspection(app, text); done('Inspection recorded and checklist updated'); }}
      />
      <TextModal
        open={modal === 'recommend-approve'} title="Recommend approval" subtitle={`${app.id} · ${inst.name}`} label="Recommendation for the Director FRD / Governor" confirm="Send recommendation"
        initial={`All ${REVIEW_CHECKS.length} checks passed. Recommend licence (Tier 3) with condition: 24-hour disbursement reporting via API from day one.`}
        banner={<MakerCheckerBanner maker={user?.name} checker="Governor / Director" note="Your recommendation goes to the Director FRD / Governor, who decides. You cannot decide it yourself." />}
        onClose={() => setModal(null)} onConfirm={(text) => { const id2 = actions.recommend(app, 'Approve', text); done(`Recommendation sent for decision (${id2})`); }}
      />
      <TextModal
        open={modal === 'recommend-reject'} title="Recommend rejection" subtitle={`${app.id} · ${inst.name}`} label="Reasons (shared with the applicant if the decision is to reject)" confirm="Send recommendation" danger
        initial={[!cap.ok && `Paid-up capital below the ${formatMMK(cap.min)} minimum for ${app.type}.`, ...REVIEW_CHECKS.filter((c) => app.checks?.[c.id] === false).map((c) => `Failed: ${c.label}.`)].filter(Boolean).join(' ')}
        banner={<MakerCheckerBanner maker={user?.name} checker="Governor / Director" />}
        onClose={() => setModal(null)} onConfirm={(text) => { const id2 = actions.recommend(app, 'Reject', text); done(`Recommendation sent for decision (${id2})`, 'info'); }}
      />
      <ApproveModal
        open={modal === 'approve'} app={app} licenceNo={actions.previewLicenceNo()} user={user}
        onClose={() => setModal(null)}
        onConfirm={(form) => { const r = actions.approve(app, form); done(`Licence ${r.licenceNo} issued — ${inst.short ?? inst.name} added to the register (${r.id})`); }}
      />
      <ConfirmReasonModal
        open={modal === 'reject'} title="Reject the licence application" subtitle={`${app.id} · ${inst.name}`}
        body={<p>The applicant is told the decision and your reasons by email and on the tracking page. They may re-apply after 6 months.</p>}
        confirmLabel="Reject application" reasonLabel="Reasons for rejection (sent to the applicant)" minLength={15}
        onCancel={() => setModal(null)} onConfirm={(reason) => { actions.reject(app, reason); done('Application rejected — applicant notified', 'info'); }}
      />
      <ConfirmReasonModal
        open={modal === 'return'} title="Return to the licensing officer" subtitle={`${app.id} · ${inst.name}`} danger={false}
        body={<p>The application goes back to “Under review” so the officer can complete the review. No decision is recorded.</p>}
        confirmLabel="Return to officer" reasonLabel="What needs more work"
        onCancel={() => setModal(null)} onConfirm={(reason) => { actions.returnToOfficer(app, reason); done('Returned to the licensing officer', 'info'); }}
      />
      <Modal open={!!doc} onClose={() => setDoc(null)} title={doc?.label} subtitle={doc ? `${doc.name} · ${doc.status}` : ''} size="lg"
        footer={<Button variant="outline" onClick={() => setDoc(null)}>Close</Button>}>
        {doc && (
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-6">
            <div className="mx-auto max-w-md rounded bg-white p-6 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{inst.name}</p>
              <p className="mt-2 text-base font-bold text-slate-900">{doc.label}</p>
              <div className="mt-4 space-y-2" aria-hidden="true">
                {[90, 75, 85, 60, 80, 70].map((w, i) => <div key={i} className="h-2 rounded bg-slate-200" style={{ width: `${w}%` }} />)}
              </div>
              <p className="mt-5 text-[11px] text-slate-500">Preview of the uploaded file. In the live system the original PDF opens here; every view is logged.</p>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

/** Role-specific "what happens next" panel with the allowed actions. */
function NextStep({ app, canWork, canApprove, canDecide, block, allPassed, capOk, passed, pending, onAction }) {
  let title; let text; let buttons = null;
  const s = app.status;
  if (s === 'Withdrawn' || s === 'Licence issued' || s === 'Rejected' || s === 'Approved') return null;

  if (s === 'Recommended') {
    title = canDecide ? 'Your decision is needed' : 'Waiting for the Director FRD / Governor';
    text = canDecide
      ? `The licensing officer recommends to ${app.recommendation?.outcome === 'Approve' ? 'approve' : 'reject'}. Approving issues the licence number, adds the institution to the register and public directory, and invites its administrator.`
      : canApprove ? block : `Recommended by ${app.recommendation?.by ?? 'the licensing officer'}${pending ? ` (request ${pending.id})` : ''}. The decision is taken by a different person (maker-checker).`;
    if (canDecide) {
      buttons = (
        <>
          <Button variant="success" icon={CheckCircle2} onClick={() => onAction('approve')}>Approve and issue licence</Button>
          <Button variant="danger" icon={XCircle} onClick={() => onAction('reject')}>Reject</Button>
          <Button variant="outline" icon={Undo2} onClick={() => onAction('return')}>Return to officer</Button>
        </>
      );
    }
  } else if (!canWork) {
    title = `Status: ${s}`;
    text = 'The licensing officer is working on this application. Your role can follow it here but not change it.';
  } else if (s === 'Submitted') {
    title = 'New application — start screening';
    text = 'Check that the form is complete, the fee is paid and all documents are uploaded.';
    buttons = (<><Button icon={PlayCircle} onClick={() => onAction('screen')}>Start screening</Button><Button variant="outline" icon={Mail} onClick={() => onAction('info')}>Request information</Button></>);
  } else if (s === 'Screening') {
    title = 'Screening';
    text = 'When the application is complete, move it to full review. If something is missing, ask the applicant.';
    buttons = (<><Button icon={Search} onClick={() => onAction('review')}>Screening passed — start review</Button><Button variant="outline" icon={Mail} onClick={() => onAction('info')}>Request information</Button></>);
  } else if (s === 'Information requested') {
    title = 'Waiting for the applicant';
    text = `We asked the applicant for more information${app.infoDueAt ? ` (reply due ${app.infoDueAt})` : ''}. When they have answered, resume the review.`;
    buttons = (<><Button icon={Search} onClick={() => onAction('review')}>Information received — resume review</Button><Button variant="outline" icon={Send} onClick={() => onAction('message')}>Send a reminder</Button></>);
  } else if (s === 'Under review') {
    title = 'Review in progress';
    text = !capOk
      ? 'Paid-up capital is below the minimum for this type, so approval cannot be recommended. Request more capital or recommend rejection.'
      : allPassed
      ? 'All checks passed. Send your recommendation to the Director FRD / Governor.'
      : `${passed} of ${REVIEW_CHECKS.length} checks passed. Complete the checklist (including the head-office inspection) before recommending approval, or recommend rejection.`;
    buttons = (
      <>
        {app.checks?.inspection !== true && <Button variant="outline" icon={ClipboardCheck} onClick={() => onAction('inspection')}>Mark inspection done</Button>}
        <Button variant="outline" icon={Mail} onClick={() => onAction('info')}>Request information</Button>
        <Button icon={ThumbsUp} disabled={!allPassed || !capOk} title={!capOk ? 'Capital below the minimum' : allPassed ? undefined : 'All checks must pass first'} onClick={() => onAction('recommend-approve')}>Recommend approval</Button>
        <Button variant="danger" icon={ThumbsDown} onClick={() => onAction('recommend-reject')}>Recommend rejection</Button>
      </>
    );
  }

  return (
    <section aria-label="Next step" className="rounded-xl border border-primary-100 bg-white p-4 shadow-sm">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-sm font-semibold text-slate-900"><ArrowRight className="h-4 w-4 text-primary" aria-hidden="true" />{title}</p>
          {text && <p className="mt-0.5 text-sm text-slate-600">{text}</p>}
        </div>
        {buttons && <div className="flex flex-wrap gap-2">{buttons}</div>}
      </div>
    </section>
  );
}

/** Review checklist: pass / fail / not checked with a note per check; capital is suggested automatically. */
function Checklist({ app, editable, cap, onSet }) {
  const [notes, setNotes] = useState(app.checkNotes ?? {});
  useEffect(() => { setNotes(app.checkNotes ?? {}); }, [app.checkNotes]);
  return (
    <Card>
      <CardHeader title="Review checklist" subtitle={editable ? 'Tick each check and add a note; changes are logged' : 'Completed by the licensing officer'} icon={ClipboardCheck} />
      <ul className="divide-y divide-slate-100">
        {REVIEW_CHECKS.map((c) => {
          const v = app.checks?.[c.id] ?? null;
          const auto = c.id === 'capital' ? (cap.ok ? 'Automatic check: meets the minimum' : `Automatic check: below the minimum by ${formatMMK(cap.gap, { compact: true })}`) : null;
          return (
            <li key={c.id} className="px-5 py-3">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-800">{c.label}</p>
                  {auto && <p className={clsx('text-[11px]', cap.ok ? 'text-emerald-700' : 'text-red-700')}>{auto}</p>}
                </div>
                {editable ? (
                  <div role="group" aria-label={`Result: ${c.label}`} className="flex shrink-0 rounded-lg border border-slate-200 p-0.5 text-xs">
                    {CHECK_STATES.map(([val, label]) => (
                      <button key={label} type="button" aria-pressed={v === val} onClick={() => onSet(c.id, val, notes[c.id])}
                        className={clsx('rounded-md px-2.5 py-1 font-medium', v === val ? (val === true ? 'bg-emerald-700 text-white' : val === false ? 'bg-red-600 text-white' : 'bg-slate-600 text-white') : 'text-slate-600 hover:bg-slate-100')}>
                        {label}
                      </button>
                    ))}
                  </div>
                ) : <Badge tone={v === true ? 'green' : v === false ? 'red' : 'slate'}>{v === true ? 'Pass' : v === false ? 'Fail' : 'Not checked'}</Badge>}
              </div>
              {editable ? (
                <div className="mt-2 flex gap-2">
                  <input aria-label={`Note: ${c.label}`} value={notes[c.id] ?? ''} onChange={(e) => setNotes((n) => ({ ...n, [c.id]: e.target.value }))} placeholder="Note (optional)"
                    className="h-8 min-w-0 flex-1 rounded-lg border border-slate-300 px-2.5 text-xs" />
                  {(notes[c.id] ?? '') !== (app.checkNotes?.[c.id] ?? '') && <Button size="sm" variant="outline" onClick={() => onSet(c.id, v, notes[c.id])}>Save note</Button>}
                </div>
              ) : app.checkNotes?.[c.id] && <p className="mt-1 text-xs text-slate-600">{app.checkNotes[c.id]}</p>}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

/** Free-text action modal (request information, message, inspection, recommendation). */
function TextModal({ open, title, subtitle, label, confirm, initial = '', note, banner, withDays, danger, onClose, onConfirm }) {
  const [text, setText] = useState(initial);
  const [days, setDays] = useState(15);
  useEffect(() => { if (open) { setText(initial); setDays(15); } }, [open, initial]);
  const ok = text.trim().length >= 10;
  return (
    <Modal open={open} onClose={onClose} title={title} subtitle={subtitle}
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant={danger ? 'danger' : 'primary'} disabled={!ok} onClick={() => onConfirm(text.trim(), Number(days) || 15)}>{confirm}</Button></>}>
      <div className="space-y-4">
        <Textarea label={label} required rows={4} value={text} onChange={(e) => setText(e.target.value)} hint="At least 10 characters. Recorded in the audit log." />
        {withDays && <Input label="Reply within (working days)" type="number" min={5} max={30} value={days} onChange={(e) => setDays(e.target.value)} />}
        {note && <p className="text-xs text-slate-500">{note}</p>}
        {banner}
      </div>
    </Modal>
  );
}

/** Checker: licence number (automatic), tier and conditions. */
function ApproveModal({ open, app, licenceNo, user, onClose, onConfirm }) {
  const [tier, setTier] = useState('Tier 3');
  const [conditions, setConditions] = useState('');
  useEffect(() => {
    if (open) { setTier('Tier 3'); setConditions('Report monthly by the 7th; report disbursements within 24 hours via the API.'); }
  }, [open]);
  return (
    <Modal open={open} onClose={onClose} title="Approve and issue the licence" subtitle={`${app.id} · ${app.institution?.name}`}
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant="success" icon={CheckCircle2} onClick={() => onConfirm({ tier, conditions: conditions.trim() })}>Approve and issue licence</Button></>}>
      <div className="space-y-4">
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
          <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Licence number (assigned automatically)</p>
          <p className="mt-0.5 font-mono text-lg font-bold text-slate-900">{licenceNo}</p>
        </div>
        <Select label="Tier" required value={tier} onChange={(e) => setTier(e.target.value)} options={TIERS} />
        <Textarea label="Licence conditions" rows={3} value={conditions} onChange={(e) => setConditions(e.target.value)} hint="Shown on the licence and to the institution." />
        <Alert tone="info">On approval: status becomes “Licence issued”, the institution is added to the register with status Licensed and published in the public MFI directory, and an administrator invitation is emailed to {app.contact?.email}.</Alert>
        <MakerCheckerBanner maker={app.recommendation?.by} checker={user?.name} note="Recommended by the licensing officer (maker); you decide as checker." />
      </div>
    </Modal>
  );
}
