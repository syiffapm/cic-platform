/**
 * "Core modules" of the Government Portal: each groups existing pages under one overview with a tab strip.
 * A tab is shown when the role can read its feature (`create` marks tabs needing the Create right).
 * The overview tab is readable when any other tab of the module is.
 */
export const HUBS = [
  {
    id: 'mfi', label: 'MFI management', path: '/gov/mfi-management',
    tabs: [
      { to: '/gov/mfi-management', label: 'Overview', overview: true },
      { to: '/gov/mfi', label: 'Institution register', feature: 'gov.institutions' },
      { to: '/gov/licensing', label: 'Licence applications', feature: 'gov.institutions' },
      { to: '/gov/compliance', label: 'Reporting compliance', feature: 'gov.compliance' },
      { to: '/gov/prudential', label: 'Prudential metrics', feature: 'gov.prudential' },
    ],
  },
  {
    id: 'risk', label: 'Risk & compliance', path: '/gov/risk-compliance',
    tabs: [
      { to: '/gov/risk-compliance', label: 'Overview', overview: true },
      { to: '/gov/ews', label: 'EWS alerts & rules', feature: 'gov.ews' },
      { to: '/gov/fraud-alerts', label: 'Fraud alerts', feature: 'gov.ews' },
      { to: '/gov/over-indebtedness', label: 'Over-indebtedness', feature: 'gov.overIndebtedness' },
      { to: '/gov/compliance', label: 'Reporting compliance', feature: 'gov.compliance' },
      { to: '/gov/prudential', label: 'Prudential metrics', feature: 'gov.prudential' },
    ],
  },
  {
    id: 'cases', label: 'Complaints & cases', path: '/gov/complaints-cases',
    tabs: [
      { to: '/gov/complaints-cases', label: 'Overview', overview: true },
      { to: '/gov/cases', label: 'Supervisory cases', feature: 'gov.cases' },
      { to: '/gov/disputes', label: 'Dispute oversight', feature: 'gov.disputes' },
      { to: '/gov/complaints', label: 'Complaint register', feature: 'gov.complaints' },
      { to: '/gov/info-requests', label: 'Information requests', feature: 'gov.infoRequests' },
    ],
  },
  {
    id: 'reports', label: 'Reports & analytics', path: '/gov/reports-analytics',
    tabs: [
      { to: '/gov/reports-analytics', label: 'Overview', overview: true },
      { to: '/gov/reports', label: 'Reports', feature: 'gov.reports' },
      { to: '/gov/analytics', label: 'Ad-hoc builder', feature: 'gov.reports', create: true },
      { to: '/gov/census', label: 'Census & map', feature: 'gov.census' },
      { to: '/gov/kpi-dictionary', label: 'KPI dictionary', feature: 'gov.kpi' },
      { to: '/gov/policy-simulation', label: 'Policy impact', feature: 'gov.policy' },
      { to: '/gov/ai-insights', label: 'AI insights', feature: 'gov.aiInsights' },
      { to: '/gov/alt-data', label: 'Alternative data', feature: 'gov.altData' },
    ],
  },
];

export const hubById = (id) => HUBS.find((h) => h.id === id);

/** Tabs of a hub the role may open. */
export function visibleTabs(hub, can) {
  const tabs = hub.tabs.filter((t) => t.overview || can(t.feature, t.create ? 'create' : 'read'));
  return tabs.some((t) => !t.overview) ? tabs : [];
}

/** Features that unlock a hub overview (any of its tabs). */
export const hubFeatures = (hub) => [...new Set(hub.tabs.filter((t) => !t.overview).map((t) => t.feature))];
