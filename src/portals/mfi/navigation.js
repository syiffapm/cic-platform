import { Building2, ClipboardList, FileStack, LayoutDashboard, Megaphone, MessageSquareWarning } from 'lucide-react';

/**
 * Route → feature map. The sidebar and the route guard both read the live permission matrix
 * (CIC / Central Bank role templates), so nothing here names a role.
 */
export const ROUTE_FEATURES = {
  '': 'mfi.dashboard',
  tasks: 'mfi.dashboard',
  activity: 'mfi.dashboard',
  'credit/portfolio': 'mfi.monitoring',
  'credit/records': 'mfi.monitoring',
  'credit/overdue': 'mfi.monitoring',
  'credit/applications': 'mfi.applications',
  'credit/disbursements': 'mfi.applications',
  'applications/:id': 'mfi.applications',
  'credit/inquiry': 'mfi.inquiry',
  'credit/batch': 'mfi.batchInquiry',
  'credit/unlocked': 'mfi.inquiry',
  submissions: 'mfi.submissions',
  'submissions/calendar': 'mfi.calendar',
  'submissions/:batchId': 'mfi.submissions',
  disputes: 'mfi.disputes',
  'disputes/:disputeId': 'mfi.disputes',
  monitoring: 'mfi.monitoring',
  'institution/users': 'mfi.users',
  'institution/integration': 'mfi.apiKeys',
  'institution/api-keys': 'mfi.apiKeys',
  'institution/billing': 'mfi.billing',
  'institution/audit': 'mfi.audit',
  'resources/announcements': 'mfi.announcements',
  'resources/census': 'mfi.census',
  'resources/alt-data': 'mfi.altData',
};

/** Pages of the "Credit & Lending" item (the sidebar lists them; the index route opens the first readable one). */
export const CREDIT_TABS = [
  { to: '/mfi/credit/applications', label: 'Loan applications', feature: 'mfi.applications' },
  { to: '/mfi/credit/disbursements', label: 'Disbursement reporting', feature: 'mfi.applications' },
  { to: '/mfi/credit/inquiry', label: 'Credit inquiry', feature: 'mfi.inquiry' },
  { to: '/mfi/credit/batch', label: 'Batch inquiry', feature: 'mfi.batchInquiry' },
  { to: '/mfi/credit/unlocked', label: 'Unlocked reports', feature: 'mfi.inquiry' },
];

/** Pages of the "Data Submission" item. */
export const SUBMISSION_TABS = [
  { to: '/mfi/submissions', end: true, label: 'Batches', feature: 'mfi.submissions' },
  { to: '/mfi/submissions/calendar', label: 'Calendar', feature: 'mfi.calendar' },
];

/**
 * Sidebar config; badges are passed in from live counts. Every parent group starts expanded (`defaultOpen`)
 * so the badges are visible; a group the user collapses stays collapsed (remembered by PortalLayout).
 */
export function buildNav({ openApplications = 0, pendingDisbursements = 0, openDisputes = 0, newAlerts = 0, unreadNotices = 0, awaitingApproval = 0, pendingTasks = 0 } = {}, can = () => false) {
  const items = [
    {
      label: 'Dashboard', icon: LayoutDashboard,
      children: [
        { to: '/mfi', end: true, label: 'Overview', feature: 'mfi.dashboard' },
        { to: '/mfi/tasks', label: 'Pending Tasks', feature: 'mfi.dashboard', badge: pendingTasks || null },
        { to: '/mfi/activity', label: 'Recent Activities', feature: 'mfi.dashboard' },
      ],
    },
    {
      label: 'Credit & Lending', icon: ClipboardList, badge: (openApplications + pendingDisbursements) || null,
      children: [
        { to: '/mfi/credit/applications', label: 'Loan Applications', feature: 'mfi.applications', badge: openApplications || null },
        { to: '/mfi/credit/disbursements', label: 'Disbursements', feature: 'mfi.applications', badge: pendingDisbursements || null },
        { to: '/mfi/credit/inquiry', label: 'Credit Inquiry', feature: 'mfi.inquiry' },
        { to: '/mfi/credit/batch', label: 'Batch Inquiry', feature: 'mfi.batchInquiry' },
        { to: '/mfi/credit/unlocked', label: 'Unlocked Reports', feature: 'mfi.inquiry' },
        { to: '/mfi/credit/portfolio', label: 'Loan Portfolio', feature: 'mfi.monitoring' },
        { to: '/mfi/credit/records', label: 'Loan Records', feature: 'mfi.monitoring' },
        { to: '/mfi/credit/overdue', label: 'Overdue Loans', feature: 'mfi.monitoring' },
        { to: '/mfi/monitoring', label: 'Portfolio Alerts', feature: 'mfi.monitoring', badge: newAlerts || null },
      ],
    },
    {
      label: 'Data Submission', icon: FileStack, badge: awaitingApproval || null,
      children: [
        { to: '/mfi/submissions', end: true, label: 'Batches', feature: 'mfi.submissions', badge: awaitingApproval || null },
        { to: '/mfi/submissions/calendar', label: 'Submission Calendar', feature: 'mfi.calendar' },
      ],
    },
    {
      label: 'Disputes', icon: MessageSquareWarning, badge: openDisputes || null,
      children: [
        { to: '/mfi/disputes', label: 'Dispute Inbox', feature: 'mfi.disputes', badge: openDisputes || null },
      ],
    },
    {
      label: 'Institution', icon: Building2,
      children: [
        { to: '/mfi/institution/users', label: 'Users & Roles', feature: 'mfi.users' },
        { to: '/mfi/institution/integration', label: 'Integration', feature: 'mfi.apiKeys' },
        { to: '/mfi/institution/billing', label: 'Usage & Billing', feature: 'mfi.billing' },
        { to: '/mfi/institution/audit', label: 'Audit Trail', feature: 'mfi.audit' },
      ],
    },
    {
      label: 'Resources', icon: Megaphone, badge: unreadNotices || null,
      children: [
        { to: '/mfi/resources/announcements', label: 'Announcements', feature: 'mfi.announcements', badge: unreadNotices || null },
        { to: '/mfi/resources/census', label: 'Census Data', feature: 'mfi.census' },
        { to: '/mfi/resources/alt-data', label: 'Alternative Data', feature: 'mfi.altData' },
      ],
    },
  ]
    .map((i) => ({ ...i, defaultOpen: true, children: i.children.filter((c) => can(c.feature, 'read')) }))
    .filter((i) => i.children.length);
  return [{ label: 'Member workspace', static: true, items }];
}
