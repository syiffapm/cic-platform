import { useCallback, useMemo } from 'react';
import { useSession } from '@/context/AuthContext';
import { useStore } from '@/context/StoreContext';
import { LICENCE_OPEN, LICENCE_SLA_DAYS, MIN_CAPITAL_MMK, REVIEW_CHECKS } from '@/data/licensing';
import { TOWNSHIP_STATS } from '../data/townships';
import { TODAY, nowStamp } from './util';

/**
 * Government side of MFI licence applications (contract: src/data/licensing.js).
 * Licensing Officer = maker (screens, reviews, recommends); Governor / Director FRD = checker (decides).
 */

/** Working days (Mon–Fri) from the first date up to the second, not counting the start day. */
export function workingDaysBetween(from, to = TODAY) {
  const a = new Date(`${String(from).slice(0, 10)}T00:00:00`);
  const b = new Date(`${String(to).slice(0, 10)}T00:00:00`);
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime()) || b <= a) return 0;
  let n = 0;
  const d = new Date(a);
  while (d < b) {
    d.setDate(d.getDate() + 1);
    const day = d.getDay();
    if (day !== 0 && day !== 6) n += 1;
  }
  return n;
}

/** Calendar date that is `days` working days after `from`. */
export function addWorkingDays(from, days) {
  const d = new Date(`${String(from).slice(0, 10)}T00:00:00`);
  let left = days;
  while (left > 0) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() !== 0 && d.getDay() !== 6) left -= 1;
  }
  return d.toISOString().slice(0, 10);
}

export const isOpenApplication = (a) => LICENCE_OPEN.includes(a.status);
export const decidedAt = (a) => a.decision?.at ?? (a.status === 'Withdrawn' ? a.withdrawnAt : null);

/** Service-standard clock: working days elapsed against the 60-day standard. */
export function slaOf(a) {
  const end = isOpenApplication(a) ? TODAY : (decidedAt(a) ?? TODAY);
  const days = workingDaysBetween(a.submittedAt, end);
  const pct = Math.round((days / LICENCE_SLA_DAYS) * 100);
  const tone = !isOpenApplication(a) ? 'slate' : days > LICENCE_SLA_DAYS ? 'red' : days > LICENCE_SLA_DAYS * 0.75 ? 'amber' : 'green';
  return { days, pct, tone, due: addWorkingDays(a.submittedAt, LICENCE_SLA_DAYS), over: days > LICENCE_SLA_DAYS };
}

/** Paid-up capital against the minimum for the institution type (automatic check). */
export function capitalCheck(a) {
  const min = MIN_CAPITAL_MMK[a.type] ?? 0;
  const capital = Number(a.capitalMmk) || 0;
  return { min, capital, ok: capital >= min, gap: Math.max(0, min - capital) };
}

export const checksPassed = (a) => REVIEW_CHECKS.filter((c) => a.checks?.[c.id] === true).length;
export const missingDocuments = (a) => (a.documents ?? []).filter((d) => d.status === 'Missing');

/** Next licence number: one above the highest MFI-0xxx in the register and in issued licences. */
export function nextLicenceNo(institutions = [], applications = []) {
  const nums = [
    ...institutions.map((i) => i.licenceNo),
    ...applications.map((a) => a.decision?.licenceNo),
  ].filter(Boolean).map((no) => Number(String(no).match(/MFI-(\d+)/)?.[1]) || 0);
  return `MFI-${String(Math.max(0, ...nums) + 1).padStart(4, '0')}/2026`;
}

export function nextInstitutionId(institutions = []) {
  const n = Math.max(0, ...institutions.map((i) => Number(String(i.id).replace(/\D/g, '')) || 0)) + 1;
  return `MFI-${String(n).padStart(3, '0')}`;
}

/** Institution Master record for a newly licensed applicant (same shape as src/data/institutions.js). */
export function institutionFromApplication(app, { id, licenceNo, tier, conditions, by }) {
  const inst = app.institution ?? {};
  const place = TOWNSHIP_STATS.find((t) => t.name === inst.township) ?? TOWNSHIP_STATS.find((t) => t.region === inst.region);
  return {
    id, name: inst.name, short: inst.short || inst.name?.split(' ').map((w) => w[0]).join('').slice(0, 5).toUpperCase(), licenceNo, type: app.type, tier,
    status: 'Licensed', region: inst.region, township: inst.township, address: inst.address ?? '', phone: inst.phone ?? '', email: inst.email ?? '', website: inst.website ?? '',
    branches: 0, borrowers: 0, portfolio: 0, par30: 0, npl: 0, onTime: 0, dqScore: 0, capital: Number(app.capitalMmk) || 0, publish: true,
    lat: place?.lat ?? 19.75, lng: place?.lng ?? 96.1, products: app.products ?? [], licensedSince: TODAY,
    licenceConditions: conditions, sourceApplication: app.id,
    statusHistory: [{ date: TODAY, status: 'Licensed', note: `Initial licence granted (application ${app.id}, approved by ${by})` }],
  };
}

/** Next approval id in the shared numeric series (APR-5522 …). */
const nextApprovalId = (approvals) => `APR-${Math.max(5521, ...approvals.map((a) => Number(String(a.id).replace(/^APR-/, '')) || 0).filter((n) => n < 1_000_000)) + 1}`;

/** Summary figures for the MFI-management area. */
export function useLicensingStats() {
  const { licenceApplications = [] } = useStore();
  return useMemo(() => {
    const open = licenceApplications.filter(isOpenApplication);
    const avgDays = open.length ? Math.round(open.reduce((s, a) => s + slaOf(a).days, 0) / open.length) : 0;
    const decisions = licenceApplications.filter((a) => a.decision && String(a.decision.at).startsWith('2026'));
    return {
      all: licenceApplications,
      open: open.length,
      avgDays,
      recommended: licenceApplications.filter((a) => a.status === 'Recommended').length,
      overSla: open.filter((a) => slaOf(a).over).length,
      decisions: decisions.length,
      issued: decisions.filter((a) => a.decision.outcome === 'Approved').length,
      rejected: decisions.filter((a) => a.decision.outcome === 'Rejected').length,
    };
  }, [licenceApplications]);
}

/** Every action on a licence application: state change + timeline + audit (+ outbox where the applicant is told). */
export function useLicenceActions() {
  const user = useSession('gov');
  const { licenceApplications = [], institutions = [], approvals = [], add, patch, logAudit } = useStore();

  const audit = useCallback((action, app, extra = {}) => logAudit({
    actor: user?.name, role: user?.role, tenant: 'CBM', ip: user?.ip, action, module: 'MFI Management · Licensing', target: `${app.id} · ${app.institution?.name ?? ''}`, ...extra,
  }), [logAudit, user]);

  const update = useCallback((app, changes, text, by = user?.name) => {
    const at = nowStamp();
    patch('licenceApplications', app.id, (cur) => ({
      ...(typeof changes === 'function' ? changes(cur) : changes),
      timeline: [...(cur.timeline ?? []), ...(text ? (Array.isArray(text) ? text : [text]).map((t) => ({ at, by, text: t })) : [])],
    }));
  }, [patch, user]);

  const notify = useCallback((app, kind, subject, body) => {
    const to = app.contact?.email || app.institution?.email;
    add('outbox', {
      id: `MSG-${Date.now().toString(36).toUpperCase()}`, kind, channel: 'Email', to, applicationId: app.id,
      subject, sentAt: new Date().toISOString(), status: 'Queued', body,
    });
    return to;
  }, [add]);

  const startScreening = useCallback((app) => {
    update(app, { status: 'Screening', officer: app.officer || user.name }, 'Screening started — completeness, fee and documents');
    audit('LICENCE_APP_SCREENING', app);
  }, [update, audit, user]);

  const startReview = useCallback((app) => {
    update(app, { status: 'Under review', officer: app.officer || user.name }, app.status === 'Information requested' ? 'Applicant information received — review resumed' : 'Screening passed — full review started');
    audit('LICENCE_APP_REVIEW', app);
  }, [update, audit, user]);

  const setCheck = useCallback((app, checkId, value, note) => {
    update(app, (cur) => ({ checks: { ...cur.checks, [checkId]: value }, checkNotes: { ...(cur.checkNotes ?? {}), ...(note !== undefined ? { [checkId]: note } : {}) } }));
    const label = REVIEW_CHECKS.find((c) => c.id === checkId)?.label ?? checkId;
    audit('LICENCE_APP_CHECK', app, { purpose: `${label}: ${value === true ? 'pass' : value === false ? 'fail' : 'not checked'}${note ? ` — ${note}` : ''}` });
  }, [update, audit]);

  const requestInformation = useCallback((app, text, replyDays) => {
    const at = nowStamp();
    const body = `${text}\n\nPlease reply within ${replyDays} working days through "Track my application" with your application ID ${app.id}.`;
    update(app, (cur) => ({ status: 'Information requested', infoDueAt: addWorkingDays(TODAY, replyDays), messages: [...(cur.messages ?? []), { at, from: 'MCIC Licensing', by: user.name, text: body }] }), `Information requested: ${text}`);
    const to = notify(app, 'licence-info-request', `Licence application ${app.id}: information requested`, body);
    audit('LICENCE_APP_INFO_REQUEST', app, { purpose: text, outcome: `Sent to ${to}` });
    return to;
  }, [update, notify, audit, user]);

  const sendMessage = useCallback((app, text) => {
    const at = nowStamp();
    update(app, (cur) => ({ messages: [...(cur.messages ?? []), { at, from: 'MCIC Licensing', by: user.name, text }] }), 'Message sent to applicant');
    const to = notify(app, 'licence-message', `Licence application ${app.id}: message from MCIC Licensing`, text);
    audit('LICENCE_APP_MESSAGE', app, { outcome: `Sent to ${to}` });
  }, [update, notify, audit, user]);

  const markInspection = useCallback((app, note) => {
    update(app, (cur) => ({ checks: { ...cur.checks, inspection: true }, checkNotes: { ...(cur.checkNotes ?? {}), inspection: note }, inspection: { at: TODAY, by: user.name, note } }), `Head-office inspection completed — ${note}`);
    audit('LICENCE_APP_INSPECTION', app, { purpose: note });
  }, [update, audit, user]);

  /** Maker: licensing officer recommends; creates the approval request for the Director / Governor. */
  const recommend = useCallback((app, outcome, note) => {
    const at = nowStamp();
    const approvalId = nextApprovalId(approvals);
    add('approvals', {
      id: approvalId, type: 'Licence application', module: 'Supervision · Licence applications',
      summary: `Licence decision: ${app.institution?.name} (${app.id}) — recommended to ${outcome === 'Approve' ? 'approve' : 'reject'}`,
      maker: user.name, makerId: user.id, makerRole: user.role, checkerRole: 'gov_exec', status: 'Pending', createdAt: at,
      payload: { applicationId: app.id, outcome, note },
    });
    update(app, { status: 'Recommended', recommendation: { by: user.name, byId: user.id, at, outcome, note, approvalId } },
      `Recommended to ${outcome === 'Approve' ? 'approve' : 'reject'} — sent to the Director FRD / Governor for decision (${approvalId})`);
    audit('LICENCE_APP_RECOMMEND', app, { purpose: note, outcome: 'Pending approval' });
    return approvalId;
  }, [add, update, audit, approvals, user]);

  const pendingApprovalFor = useCallback((app) => approvals.find((a) => a.status === 'Pending' && a.payload?.applicationId === app.id), [approvals]);

  /** Why the signed-in user cannot decide, or null. Maker and checker must be different people. */
  const decisionBlock = useCallback((app) => {
    if (app.status !== 'Recommended') return 'Only recommended applications can be decided';
    const rec = app.recommendation;
    if (rec && (rec.byId ? rec.byId === user?.id : rec.by === user?.name)) return 'You recommended this application — a different person must decide it';
    return null;
  }, [user]);

  /** Checker: approve → licence issued, institution added and published, administrator invited. */
  const approve = useCallback((app, { tier, conditions }) => {
    const licenceNo = nextLicenceNo(institutions, licenceApplications);
    const id = nextInstitutionId(institutions);
    const at = nowStamp();
    add('institutions', institutionFromApplication(app, { id, licenceNo, tier, conditions, by: user.name }), { prepend: false });
    const to = notify(app, 'licence-issued', `Licence ${licenceNo} issued — set up your MCIC administrator account`,
      `Dear ${app.contact?.name ?? 'applicant'},\n\nThe Central Bank of Myanmar has approved the microfinance licence of ${app.institution?.name}. Licence number: ${licenceNo} (${tier}).\nConditions: ${conditions || 'none'}.\n\nYou are invited to activate the administrator account of your institution on the MFI Portal. The link is valid for 7 days. Your institution now appears in the public MFI directory.`);
    update(app, (cur) => ({
      status: 'Licence issued', institutionId: id,
      decision: { by: user.name, byId: user.id, at, outcome: 'Approved', licenceNo, tier, conditions },
      messages: [...(cur.messages ?? []), { at, from: 'MCIC Licensing', by: user.name, text: `Your licence has been approved: ${licenceNo} (${tier}). An administrator invitation was sent to ${to}.` }],
    }), [`Approved — licence ${licenceNo} (${tier})`, `Institution ${id} added to the register and public directory; administrator invitation sent to ${to}`]);
    const pending = pendingApprovalFor(app);
    if (pending) patch('approvals', pending.id, { status: pending.payload?.outcome === 'Reject' ? 'Rejected' : 'Approved', checker: user.name, decidedAt: at, comment: `Licence granted: ${licenceNo} (${tier})` });
    audit('LICENCE_APP_APPROVE', app, { purpose: conditions || '—', outcome: `Licence ${licenceNo}` });
    audit('INSTITUTION_CREATE', app, { target: `${id} · ${app.institution?.name}`, outcome: 'Published to directory' });
    return { licenceNo, id, to };
  }, [add, patch, update, notify, audit, institutions, licenceApplications, pendingApprovalFor, user]);

  const reject = useCallback((app, reason) => {
    const at = nowStamp();
    const body = `The Central Bank of Myanmar has decided not to grant a microfinance licence to ${app.institution?.name}.\n\nReason: ${reason}\n\nYou may re-apply after 6 months or appeal within 30 days.`;
    update(app, (cur) => ({
      status: 'Rejected', decision: { by: user.name, byId: user.id, at, outcome: 'Rejected', reason },
      messages: [...(cur.messages ?? []), { at, from: 'MCIC Licensing', by: user.name, text: body }],
    }), 'Rejected — reasons sent to the applicant');
    const to = notify(app, 'licence-rejected', `Licence application ${app.id}: decision`, body);
    const pending = pendingApprovalFor(app);
    if (pending) patch('approvals', pending.id, { status: pending.payload?.outcome === 'Reject' ? 'Approved' : 'Rejected', checker: user.name, decidedAt: at, comment: `Licence refused: ${reason}` });
    audit('LICENCE_APP_REJECT', app, { purpose: reason, outcome: `Applicant notified (${to})` });
  }, [update, notify, audit, pendingApprovalFor, patch, user]);

  /** Checker sends the recommendation back to the officer instead of deciding. */
  const returnToOfficer = useCallback((app, reason) => {
    update(app, { status: 'Under review', recommendation: { ...app.recommendation, returned: { by: user.name, at: nowStamp(), reason } } }, `Returned to the licensing officer: ${reason}`);
    const pending = pendingApprovalFor(app);
    if (pending) patch('approvals', pending.id, { status: 'Rejected', checker: user.name, decidedAt: nowStamp(), comment: reason });
    audit('LICENCE_APP_RETURN', app, { purpose: reason });
  }, [update, pendingApprovalFor, patch, audit, user]);

  return {
    startScreening, startReview, setCheck, requestInformation, sendMessage, markInspection, recommend,
    approve, reject, returnToOfficer, decisionBlock, pendingApprovalFor,
    previewLicenceNo: () => nextLicenceNo(institutions, licenceApplications),
  };
}
