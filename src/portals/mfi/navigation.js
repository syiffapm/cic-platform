import { Building2, ClipboardList, CreditCard, FileStack, Landmark, LayoutDashboard, MessageSquareWarning, PieChart } from 'lucide-react';

/**
 * Route → feature map. The sidebar and the route guard both read the live permission matrix
 * (CIC / Central Bank role templates), so nothing here names a role.
 * A list means "any of these": the page opens for a role that can read at least one of them.
 */
export const ROUTE_FEATURES = {
  '': 'mfi.dashboard',
  tasks: 'mfi.dashboard',
  activity: 'mfi.dashboard',
  'credit/applications': 'mfi.applications',
  'credit/disbursements': 'mfi.applications',
  'applications/:id': 'mfi.applications',
  'credit/inquiry': 'mfi.inquiry',
  'credit/batch': 'mfi.batchInquiry',
  'credit/unlocked': 'mfi.inquiry',
  field: 'mfi.inquiry',
  'reporting/submit': 'mfi.submissions',
  submissions: 'mfi.submissions',
  'submissions/:batchId': 'mfi.submissions',
  'reporting/corrections': ['mfi.submissions', 'mfi.disputes'],
  'reporting/compliance': 'mfi.calendar',
  'reporting/compliance/calendar': 'mfi.calendar',
  'reporting/regulatory': ['mfi.submissions', 'mfi.census', 'mfi.calendar'],
  'reporting/regulatory/census': 'mfi.census',
  disputes: 'mfi.disputes',
  'disputes/:disputeId': 'mfi.disputes',
  portfolio: 'mfi.monitoring',
  'portfolio/alerts': 'mfi.monitoring',
  'portfolio/alt-data': 'mfi.altData',
  'portfolio/loans': 'mfi.monitoring',
  'portfolio/overdue': 'mfi.monitoring',
  'portfolio/reports': ['mfi.monitoring', 'mfi.billing'],
  'resources/announcements': 'mfi.announcements',
  'info-requests': 'mfi.announcements',
  support: 'mfi.dashboard',
  'institution/users': 'mfi.users',
  'institution/integration': 'mfi.apiKeys',
  'institution/audit': 'mfi.audit',
  billing: 'mfi.billing',
  'billing/usage': 'mfi.billing',
  'billing/pay': 'mfi.billing',
  'billing/payments': 'mfi.billing',
};

/** Feature to check for a route: the first one in the list the role can read (or the first, to show "no access"). */
export const pickFeature = (feature, can) => (Array.isArray(feature) ? feature.find((f) => can(f, 'read')) ?? feature[0] : feature);
const canRead = (feature, can) => (Array.isArray(feature) ? feature.some((f) => can(f, 'read')) : can(feature, 'read'));

/** Pages of the "Credit & Lending" item (the sidebar lists them; the index route opens the first readable one). */
export const CREDIT_TABS = [
  { to: '/mfi/credit/applications', label: 'Loan applications', feature: 'mfi.applications' },
  { to: '/mfi/credit/disbursements', label: 'Disbursement reporting', feature: 'mfi.applications' },
  { to: '/mfi/credit/inquiry', label: 'Credit inquiry', feature: 'mfi.inquiry' },
  { to: '/mfi/credit/batch', label: 'Batch inquiry', feature: 'mfi.batchInquiry' },
  { to: '/mfi/credit/unlocked', label: 'Unlocked reports', feature: 'mfi.inquiry' },
];

/** Tabs inside "Loan Portfolio". */
export const PORTFOLIO_TABS = [
  { to: '/mfi/portfolio', end: true, label: 'Portfolio summary', feature: 'mfi.monitoring' },
  { to: '/mfi/portfolio/alerts', label: 'Portfolio alerts', feature: 'mfi.monitoring' },
  { to: '/mfi/portfolio/alt-data', label: 'Alternative data', feature: 'mfi.altData' },
];

/** Tabs inside "Compliance Status". */
export const COMPLIANCE_TABS = [
  { to: '/mfi/reporting/compliance', end: true, label: 'Reporting obligations', feature: 'mfi.calendar' },
  { to: '/mfi/reporting/compliance/calendar', label: 'Submission calendar', feature: 'mfi.calendar' },
];

/** Tabs inside "Regulatory Reports". */
export const REGULATORY_TABS = [
  { to: '/mfi/reporting/regulatory', end: true, label: 'Reporting templates', feature: 'mfi.dashboard' },
  { to: '/mfi/reporting/regulatory/census', label: 'Census data', feature: 'mfi.census' },
];

/** Tabs inside "Subscription Overview". */
export const BILLING_TABS = [
  { to: '/mfi/billing', end: true, label: 'Membership subscription', feature: 'mfi.billing' },
  { to: '/mfi/billing/usage', label: 'Usage & invoices', feature: 'mfi.billing' },
];

/**
 * Sidebar config; badges are passed in from live counts. Every parent group starts expanded (`defaultOpen`)
 * so the badges are visible; a group the user collapses stays collapsed (remembered by PortalLayout).
 */
export function buildNav({ openApplications = 0, pendingDisbursements = 0, openDisputes = 0, newAlerts = 0, unreadNotices = 0, awaitingApproval = 0, pendingTasks = 0, openInfoRequests = 0, membershipDue = false } = {}, can = () => false) {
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
        { to: '/mfi/credit/inquiry', label: 'Credit Inquiry', feature: 'mfi.inquiry' },
        { to: '/mfi/credit/batch', label: 'Batch Inquiry', feature: 'mfi.batchInquiry' },
        { to: '/mfi/credit/unlocked', label: 'Unlocked Reports', feature: 'mfi.inquiry' },
        { to: '/mfi/credit/disbursements', label: 'Disbursement Reporting', feature: 'mfi.applications', badge: pendingDisbursements || null },
        { to: '/mfi/field', label: 'Field Mode (mobile)', feature: 'mfi.inquiry' },
      ],
    },
    {
      label: 'Reporting', icon: FileStack, badge: awaitingApproval || null,
      children: [
        { to: '/mfi/reporting/submit', label: 'Submit Reports', feature: 'mfi.submissions' },
        { to: '/mfi/submissions', label: 'Submission History', feature: 'mfi.submissions', badge: awaitingApproval || null },
        { to: '/mfi/reporting/corrections', label: 'Data Corrections', feature: ROUTE_FEATURES['reporting/corrections'] },
        { to: '/mfi/reporting/compliance', label: 'Compliance Status', feature: 'mfi.calendar' },
        { to: '/mfi/reporting/regulatory', label: 'Regulatory Reports', feature: ROUTE_FEATURES['reporting/regulatory'] },
      ],
    },
    {
      label: 'Disputes', icon: MessageSquareWarning, badge: openDisputes || null,
      children: [
        { to: '/mfi/disputes', label: 'Dispute Inbox', feature: 'mfi.disputes', badge: openDisputes || null },
      ],
    },
    {
      label: 'Portfolio', icon: PieChart, badge: newAlerts || null,
      children: [
        { to: '/mfi/portfolio', end: true, also: ['/mfi/portfolio/alerts', '/mfi/portfolio/alt-data'], label: 'Loan Portfolio', feature: ['mfi.monitoring', 'mfi.altData'], badge: newAlerts || null },
        { to: '/mfi/portfolio/loans', label: 'Loan Records', feature: 'mfi.monitoring' },
        { to: '/mfi/portfolio/overdue', label: 'Overdue Loans', feature: 'mfi.monitoring' },
        { to: '/mfi/portfolio/reports', label: 'Financial Reports', feature: ROUTE_FEATURES['portfolio/reports'] },
      ],
    },
    {
      label: 'Central Bank', icon: Landmark, badge: (unreadNotices + openInfoRequests) || null,
      children: [
        { to: '/mfi/resources/announcements', label: 'Central Bank Notices', feature: 'mfi.announcements', badge: unreadNotices || null },
        { to: '/mfi/info-requests', label: 'Information Requests', feature: 'mfi.announcements', badge: openInfoRequests || null },
        { to: '/mfi/support', label: 'Help & Support', feature: 'mfi.dashboard' },
      ],
    },
    {
      label: 'Institution', icon: Building2,
      children: [
        { to: '/mfi/institution/users', label: 'Users & Roles', feature: 'mfi.users' },
        { to: '/mfi/institution/integration', label: 'API Integration', feature: 'mfi.apiKeys' },
        { to: '/mfi/institution/audit', label: 'Audit Trail', feature: 'mfi.audit' },
      ],
    },
    {
      label: 'Subscription & Billing', icon: CreditCard, badge: membershipDue ? 1 : null,
      children: [
        { to: '/mfi/billing', end: true, also: ['/mfi/billing/usage'], label: 'Subscription Overview', feature: 'mfi.billing' },
        { to: '/mfi/billing/pay', label: 'Subscription Payment', feature: 'mfi.billing', badge: membershipDue ? 'Due' : null },
        { to: '/mfi/billing/payments', label: 'Payment History', feature: 'mfi.billing' },
      ],
    },
  ]
    .map((i) => ({ ...i, defaultOpen: true, children: i.children.filter((c) => canRead(c.feature, can)) }))
    .filter((i) => i.children.length);
  return [{ label: 'Member workspace', static: true, items }];
}
