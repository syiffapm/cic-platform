/**
 * What the executive dashboard shows to each role: every panel answers a question that role asks.
 *   revenue  — state revenue (fees collected by CIC): Governor and finance only, never consumer protection.
 *   activity — credit-check channels and late reporters: supervision and analysis, not the Governor.
 *   alerts / disputes — follow-up panels for the teams that work those queues.
 * Unknown (custom) roles get the supervision view limited by their permissions.
 */
const PROFILES = {
  gov_exec: {
    intro: 'Headline results against target, where risk is building and what is waiting for your decision.',
    tiles: ['revenue', 'inquiries', 'coverage', 'borrowers', 'overIndebted', 'reporting24h'],
    risk: ['par30', 'npl', 'portfolio'], revenue: true, briefing: true, topRisk: true, myWork: true, myWorkTitle: 'Awaiting your decision', attention: true, citizen: true,
  },
  adm_super: {
    intro: 'Platform-wide view of the headline results, revenue and reporting activity.',
    tiles: ['revenue', 'inquiries', 'coverage', 'borrowers', 'overIndebted', 'reporting24h'],
    risk: ['par30', 'npl', 'portfolio', 'ews', 'disputes', 'disputeSla'], revenue: true, briefing: true, topRisk: true, activity: true, alerts: true, disputes: true, attention: true, citizen: true,
  },
  gov_supervisor: {
    intro: 'Institution risk and reporting discipline across the sector, with the alerts that need follow-up.',
    tiles: ['par30', 'coverage', 'reporting24h', 'overIndebted', 'inquiries', 'borrowers'],
    risk: ['npl', 'portfolio', 'ews', 'disputes', 'disputeSla'], briefing: true, topRisk: true, activity: true, alerts: true, disputes: true, myWork: true, myWorkTitle: 'My work',
  },
  gov_supervisor_regional: {
    intro: 'Institution risk and reporting discipline in your assigned regions.',
    tiles: ['par30', 'coverage', 'reporting24h', 'overIndebted', 'inquiries', 'borrowers'],
    risk: ['npl', 'portfolio', 'ews', 'disputes'], briefing: true, topRisk: true, activity: true, alerts: true, myWork: true, myWorkTitle: 'My work',
  },
  gov_cpo: {
    intro: 'How borrowers are protected: disputes handled on time and over-indebtedness by region.',
    tiles: ['disputeSla', 'overIndebted', 'borrowers'],
    risk: ['disputes', 'par30'], disputes: true, myWork: true, myWorkTitle: 'My work', noTrends: true, noReportingLayer: true, citizen: true,
  },
  gov_analyst: {
    intro: 'Sector aggregates for analysis and reporting. Anonymised data only.',
    tiles: ['inquiries', 'borrowers', 'coverage', 'overIndebted', 'reporting24h', 'par30'],
    risk: ['npl', 'portfolio'], activity: true, topRisk: true, citizen: true,
  },
  gov_licensing: {
    intro: 'Which licensed institutions report on time and which carry the most risk.',
    tiles: ['coverage', 'reporting24h', 'borrowers'],
    risk: ['par30', 'npl'], topRisk: true, myWork: true, myWorkTitle: 'My work',
  },
};

export function dashboardProfile(roleId, can = () => false) {
  const p = PROFILES[roleId];
  if (p) return p;
  return {
    intro: 'Sector indicators available to your role.',
    tiles: ['coverage', 'borrowers', 'overIndebted', 'reporting24h', 'par30', 'inquiries'],
    risk: ['npl', 'portfolio'],
    topRisk: can('gov.institutions', 'read'),
    activity: can('gov.compliance', 'read'),
    alerts: can('gov.ews', 'update'),
    disputes: can('gov.disputes', 'update'),
    myWork: true,
    myWorkTitle: 'My work',
  };
}
