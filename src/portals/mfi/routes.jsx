import { useMemo } from 'react';
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import PortalLayout from '@/components/layout/PortalLayout';
import RequireAuth from '@/components/layout/RequireAuth';
import { useStore } from '@/context/StoreContext';
import NotFound from '@/pages/NotFound';
import { BILLING_TABS, buildNav, COMPLIANCE_TABS, CREDIT_TABS, PORTFOLIO_TABS, REGULATORY_TABS, ROUTE_FEATURES, pickFeature } from './navigation';
import { MfiStateProvider, useMfi, useTenant } from './components/MfiState';
import { AccessChip, FeatureGate, useAccess } from './components/access';
import { FirstTab, SectionLayout } from './components/SectionTabs';
import useInfoRequests from './components/useInfoRequests';
import useMembership from './components/billing/useMembership';
import { useAttentionItems } from './components/AttentionPanel';
import { slaDaysLeft } from '@/lib/format';
import Dashboard from './pages/Dashboard/Dashboard';
import InquiryPage from './pages/Inquiry/InquiryPage';
import BatchInquiry from './pages/Inquiry/BatchInquiry';
import UnlockedReports from './pages/Inquiry/UnlockedReports';
import Checkout from './pages/Checkout/Checkout';
import ApplicationInbox from './pages/Applications/ApplicationInbox';
import ApplicationDetail from './pages/Applications/ApplicationDetail';
import SubmissionList from './pages/Submissions/SubmissionList';
import BatchDetail from './pages/Submissions/BatchDetail';
import Calendar from './pages/Submissions/Calendar';
import DisputeInbox from './pages/Disputes/DisputeInbox';
import DisputeDetail from './pages/Disputes/DisputeDetail';
import PortfolioAlerts from './pages/Monitoring/PortfolioAlerts';
import Users from './pages/Institution/Users';
import Integration from './pages/Institution/Integration';
import DisbursementReporting from './pages/Disbursements/DisbursementReporting';
import useDisbursements from './components/useDisbursements';
import Billing from './pages/Institution/Billing';
import Audit from './pages/Institution/Audit';
import Census from './pages/Resources/Census';
import AltData from './pages/Resources/AltData';
import Announcements from './pages/Resources/Announcements';
import PendingTasks from './pages/Workspace/PendingTasks';
import RecentActivities from './pages/Workspace/RecentActivities';
import LoanPortfolio from './pages/Portfolio/LoanPortfolio';
import LoanRecords from './pages/Portfolio/LoanRecords';
import OverdueLoans from './pages/Portfolio/OverdueLoans';
import FinancialReports from './pages/Portfolio/FinancialReports';
import SubmitReports from './pages/Reporting/SubmitReports';
import DataCorrections from './pages/Reporting/DataCorrections';
import ComplianceStatus from './pages/Reporting/ComplianceStatus';
import RegulatoryReports from './pages/Reporting/RegulatoryReports';
import InfoRequests from './pages/CentralBank/InfoRequests';
import Support from './pages/CentralBank/Support';
import SubscriptionOverview from './pages/Billing/SubscriptionOverview';
import SubscriptionPayment from './pages/Billing/SubscriptionPayment';
import PaymentHistory from './pages/Billing/PaymentHistory';
import FieldMode from './pages/Field/FieldMode';

const OPEN_DISPUTE = ['Awaiting MFI', 'Investigating', 'Open'];

function MfiShell() {
  const { user, tenant, institution } = useTenant();
  const { batches, alerts, reads } = useMfi();
  const { disputes, loanApplications, announcementsFor } = useStore();
  const { can } = useAccess();
  const tasks = useAttentionItems();
  const disb = useDisbursements();
  const ir = useInfoRequests();
  const membership = useMembership();

  const counts = useMemo(() => {
    const own = disputes.filter((d) => d.mfiId === tenant && OPEN_DISPUTE.includes(d.status));
    const notices = announcementsFor('mfi');
    const apps = loanApplications.filter((a) => a.mfiId === tenant && ['Submitted', 'Credit check'].includes(a.status));
    return {
      openApplications: apps.length,
      newApplications: apps.filter((a) => a.status === 'Submitted'),
      openDisputes: own.length,
      dueSoon: own.filter((d) => slaDaysLeft(d.mfiDueAt) <= 2),
      newAlerts: alerts.filter((a) => a.tenant === tenant && a.status === 'New').length,
      awaitingApproval: batches.filter((b) => b.tenant === tenant && b.status === 'Awaiting approval').length,
      unread: notices.filter((n) => !reads[`${user?.id}:${n.id}`]),
    };
  }, [disputes, loanApplications, tenant, alerts, batches, announcementsFor, reads, user?.id]);

  const navGroups = buildNav({
    ...counts, pendingDisbursements: can('mfi.applications', 'read') ? disb.pending.length : 0, unreadNotices: counts.unread.length, pendingTasks: tasks.length,
    openInfoRequests: can('mfi.announcements', 'read') ? ir.open.length : 0, membershipDue: membership.due && can('mfi.apiKeys', 'create'),
  }, can);
  const readable = (id) => can(id, 'read');
  const notifications = [
    ...(readable('mfi.applications') ? counts.newApplications : []).map((a) => ({ title: `New loan application ${a.id} — ${a.applicant.name}`, time: `Received ${a.submittedAt}` })),
    ...(readable('mfi.disputes') ? counts.dueSoon : []).map((d) => ({ title: `Dispute ${d.id} — MFI response due ${d.mfiDueAt}`, time: `SLA ${slaDaysLeft(d.mfiDueAt)} day(s)` })),
    ...(counts.awaitingApproval && readable('mfi.submissions') ? [{ title: `${counts.awaitingApproval} batch(es) awaiting checker approval`, time: 'Data submission' }] : []),
    ...(readable('mfi.announcements') ? counts.unread : []).filter((n) => n.mandatory).map((n) => ({ title: `Mandatory notice: ${n.title.en}`, time: `Published ${n.publishedAt}` })),
    ...(disb.overdue.length && readable('mfi.applications') ? [{ title: `${disb.overdue.length} disbursement(s) not reported to CIC within 24 hours`, time: 'Disbursement reporting' }] : []),
    ...(counts.newAlerts && readable('mfi.monitoring') ? [{ title: `${counts.newAlerts} new portfolio alert(s)`, time: 'Nightly monitoring run 02:10' }] : []),
    ...(readable('mfi.announcements') ? ir.overdue : []).map((r) => ({ title: `Central Bank request ${r.id} is past its due date — ${r.subject}`, time: `Due ${r.dueAt}` })),
  ];

  return (
    <PortalLayout
      portal="mfi"
      title="MFI Member Portal"
      brand="CIC Myanmar"
      tenantLabel={`${institution?.name ?? ''} · ${tenant ?? ''}`}
      navGroups={navGroups}
      notifications={notifications}
      headerExtra={<AccessChip />}
    />
  );
}

/** Old URLs (bookmarks, notifications, CIC links) land on the matching tab; query strings are kept. */
function Moved({ to }) {
  const { search } = useLocation();
  return <Navigate to={`${to}${search}`} replace />;
}

/** Guard for a route whose feature may be a list ("any of these"). */
function Gate({ feature, children }) {
  const { can } = useAccess();
  return <FeatureGate feature={pickFeature(feature, can)}>{children}</FeatureGate>;
}

/** Every route is guarded by the feature it belongs to (see ROUTE_FEATURES). */
const gate = (path, el) => <Gate feature={ROUTE_FEATURES[path]}>{el}</Gate>;

/** Loan portfolio index: the summary, or the first portfolio tab the role can read. */
function PortfolioHome() {
  const { can } = useAccess();
  return can('mfi.monitoring', 'read') ? <LoanPortfolio /> : <FirstTab tabs={PORTFOLIO_TABS} />;
}

export default function MfiRoutes() {
  return (
    <MfiStateProvider>
      <Routes>
        <Route element={<RequireAuth portal="mfi"><MfiShell /></RequireAuth>}>
          <Route index element={gate('', <Dashboard />)} />
          <Route path="tasks" element={gate('tasks', <PendingTasks />)} />
          <Route path="activity" element={gate('activity', <RecentActivities />)} />
          <Route path="credit" element={<Outlet />}>
            <Route index element={<FirstTab tabs={CREDIT_TABS} />} />
            <Route path="applications" element={gate('credit/applications', <ApplicationInbox />)} />
            <Route path="disbursements" element={gate('credit/disbursements', <DisbursementReporting />)} />
            <Route path="inquiry" element={gate('credit/inquiry', <InquiryPage />)} />
            <Route path="batch" element={gate('credit/batch', <BatchInquiry />)} />
            <Route path="unlocked" element={gate('credit/unlocked', <UnlockedReports />)} />
            <Route path="portfolio" element={<Moved to="/mfi/portfolio" />} />
            <Route path="records" element={<Moved to="/mfi/portfolio/loans" />} />
            <Route path="overdue" element={<Moved to="/mfi/portfolio/overdue" />} />
          </Route>
          <Route path="field" element={gate('field', <FieldMode />)} />
          <Route path="applications" element={<Moved to="/mfi/credit/applications" />} />
          <Route path="applications/:id" element={gate('applications/:id', <ApplicationDetail />)} />
          <Route path="inquiry" element={<Moved to="/mfi/credit/inquiry" />} />
          <Route path="inquiry/batch" element={<Moved to="/mfi/credit/batch" />} />
          <Route path="inquiry/unlocked" element={<Moved to="/mfi/credit/unlocked" />} />
          <Route path="checkout" element={<Checkout />} />

          <Route path="reporting" element={<Outlet />}>
            <Route index element={<Navigate to="/mfi/reporting/submit" replace />} />
            <Route path="submit" element={gate('reporting/submit', <SubmitReports />)} />
            <Route path="corrections" element={gate('reporting/corrections', <DataCorrections />)} />
            <Route path="compliance" element={<SectionLayout tabs={COMPLIANCE_TABS} label="Compliance status" />}>
              <Route index element={gate('reporting/compliance', <ComplianceStatus />)} />
              <Route path="calendar" element={gate('reporting/compliance/calendar', <Calendar />)} />
            </Route>
            <Route path="regulatory" element={<SectionLayout tabs={REGULATORY_TABS} label="Regulatory reports" />}>
              <Route index element={gate('reporting/regulatory', <RegulatoryReports />)} />
              <Route path="census" element={gate('reporting/regulatory/census', <Census />)} />
            </Route>
          </Route>
          <Route path="submissions" element={<Outlet />}>
            <Route index element={gate('submissions', <SubmissionList />)} />
            <Route path="calendar" element={<Moved to="/mfi/reporting/compliance/calendar" />} />
          </Route>
          <Route path="submissions/:batchId" element={gate('submissions/:batchId', <BatchDetail />)} />
          <Route path="disputes" element={gate('disputes', <DisputeInbox />)} />
          <Route path="disputes/:disputeId" element={gate('disputes/:disputeId', <DisputeDetail />)} />

          <Route path="portfolio" element={<Outlet />}>
            <Route element={<SectionLayout tabs={PORTFOLIO_TABS} label="Loan portfolio" />}>
              <Route index element={<PortfolioHome />} />
              <Route path="alerts" element={gate('portfolio/alerts', <PortfolioAlerts />)} />
              <Route path="alt-data" element={gate('portfolio/alt-data', <AltData />)} />
            </Route>
            <Route path="loans" element={gate('portfolio/loans', <LoanRecords />)} />
            <Route path="overdue" element={gate('portfolio/overdue', <OverdueLoans />)} />
            <Route path="reports" element={gate('portfolio/reports', <FinancialReports />)} />
          </Route>
          <Route path="monitoring" element={<Moved to="/mfi/portfolio/alerts" />} />

          <Route path="resources/announcements" element={gate('resources/announcements', <Announcements />)} />
          <Route path="resources/census" element={<Moved to="/mfi/reporting/regulatory/census" />} />
          <Route path="resources/alt-data" element={<Moved to="/mfi/portfolio/alt-data" />} />
          <Route path="info-requests" element={gate('info-requests', <InfoRequests />)} />
          <Route path="support" element={gate('support', <Support />)} />

          <Route path="institution/users" element={gate('institution/users', <Users />)} />
          <Route path="institution/integration" element={gate('institution/integration', <Integration />)} />
          <Route path="institution/api-keys" element={<Moved to="/mfi/institution/integration" />} />
          <Route path="institution/billing" element={<Moved to="/mfi/billing/usage" />} />
          <Route path="institution/audit" element={gate('institution/audit', <Audit />)} />

          <Route path="billing" element={<Outlet />}>
            <Route element={<SectionLayout tabs={BILLING_TABS} label="Subscription" />}>
              <Route index element={gate('billing', <SubscriptionOverview />)} />
              <Route path="usage" element={gate('billing/usage', <Billing />)} />
            </Route>
            <Route path="pay" element={gate('billing/pay', <SubscriptionPayment />)} />
            <Route path="payments" element={gate('billing/payments', <PaymentHistory />)} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </MfiStateProvider>
  );
}
