import {
  Activity, AlertTriangle, BarChart3, Bell, BellRing, BookOpen, Building2, Calculator, CheckSquare, ClipboardCheck,
  ClipboardList, Database, DatabaseZap, FileBarChart, FileCheck2, FileSignature, FileText, Fingerprint, FolderKanban,
  Gauge, Headphones, Image, Inbox, KeyRound, Languages, LayoutDashboard, LayoutGrid, Map, Megaphone, Menu,
  MessageSquareWarning, Plug, Receipt, SatelliteDish, Scale, ScrollText, Send, Server, Settings, ShieldCheck,
  ShieldAlert, SlidersHorizontal, Sparkles, TrendingUp, UserCog, Users, ClipboardSignature, Globe2, ScanFace,
} from 'lucide-react';
import { FEATURES, featureById } from '@/data/rbac';

/** Sidebar sections of the Government Portal, in display order. */
export const GROUP_ORDER = [
  'Supervision', 'Risk & consumer protection', 'Borrower services', 'Data & analytics', 'Publishing', 'Content management', 'Platform administration',
];

/** "Core modules": overview pages that group the detailed pages below (feature list = any readable unlocks it). */
const CORE_MODULES = [
  { to: '/gov/dashboard', label: 'Executive dashboard', icon: LayoutDashboard, features: ['gov.dashboard'] },
  { to: '/gov/mfi-management', label: 'MFI management', icon: Building2, features: ['gov.institutions', 'gov.compliance', 'gov.prudential'], badgeKey: 'licensing' },
  { to: '/gov/lending', label: 'Loan monitoring', icon: TrendingUp, features: ['gov.lending'] },
  { to: '/gov/risk-compliance', label: 'Risk & compliance', icon: AlertTriangle, features: ['gov.ews', 'gov.overIndebtedness', 'gov.compliance', 'gov.prudential'] },
  { to: '/gov/complaints-cases', label: 'Complaints & cases', icon: FolderKanban, features: ['gov.cases', 'gov.disputes', 'gov.complaints', 'gov.infoRequests'] },
  { to: '/gov/reports-analytics', label: 'Reports & analytics', icon: FileBarChart, features: ['gov.reports', 'gov.census', 'gov.kpi', 'gov.policy', 'gov.aiInsights', 'gov.altData'] },
];

export const FEATURE_ICONS = {
  'gov.dashboard': LayoutDashboard, 'gov.lending': TrendingUp, 'gov.kpi': BookOpen, 'gov.institutions': Building2,
  'gov.compliance': ClipboardCheck, 'gov.prudential': Gauge, 'gov.cases': FolderKanban, 'gov.infoRequests': Send,
  'gov.ews': AlertTriangle, 'gov.overIndebtedness': Users, 'gov.disputes': Scale, 'gov.complaints': MessageSquareWarning,
  'gov.census': Map, 'gov.altData': SatelliteDish, 'gov.aiInsights': Sparkles, 'gov.reports': FileBarChart,
  'gov.policy': SlidersHorizontal, 'gov.announcements': Megaphone, 'gov.publicationApproval': CheckSquare,
  'cms.content': FileText, 'cms.media': Image, 'cms.navigation': Menu, 'cms.notices': BellRing, 'cms.forms': ClipboardList,
  'cms.settings': Settings, 'cms.translations': Languages, 'cms.analytics': BarChart3, 'cms.services': LayoutGrid,
  'cms.notifications': Bell, 'adm.operations': Activity, 'adm.approvals': Inbox, 'adm.users': UserCog, 'adm.roles': KeyRound,
  'adm.policies': ShieldCheck, 'adm.masterData': Database, 'adm.dataQuality': DatabaseZap, 'adm.identity': Fingerprint,
  'adm.rules': Calculator, 'adm.reportRequests': FileCheck2, 'adm.helpdesk': Headphones, 'adm.billing': Receipt,
  'adm.audit': ScrollText, 'adm.system': Server, 'adm.compliance': FileSignature,
};

/** Shorter sidebar labels (the full feature label is used in the permission matrix). */
const NAV_LABELS = {
  'gov.institutions': 'Institution register',
  'gov.infoRequests': 'Information requests',
  'gov.ews': 'EWS alerts & rules',
  'gov.overIndebtedness': 'Over-indebtedness',
  'gov.disputes': 'Dispute oversight',
  'gov.reports': 'Reports',
  'gov.announcements': 'Regulatory notices',
  'cms.content': 'Pages, news & FAQ',
  'cms.navigation': 'Menus & layout',
  'cms.notices': 'Targeted notices',
  'cms.settings': 'Site settings',
  'cms.notifications': 'SMS & email templates',
  'adm.approvals': 'Approvals inbox',
  'adm.users': 'Users & access',
  'adm.masterData': 'Master data',
  'adm.dataQuality': 'Data quality',
  'adm.rules': 'Scoring & EWS rules',
  'adm.reportRequests': 'Credit report requests',
  'adm.system': 'System & jobs',
  'adm.compliance': 'Data protection (DPO)',
};

/** Paths that must only match exactly (their children are separate menu items). */
const EXACT = new Set(['/gov/admin', '/gov/admin/cms']);

/**
 * Sidebar groups for the signed-in user: every Government feature with a path that the role can read.
 * badges: { featureId: number }.
 */
export function buildGovNav(can, badges = {}) {
  const anyRead = (features) => features.some((f) => can(f, 'read'));
  const core = CORE_MODULES.filter((m) => anyRead(m.features)).map(({ features, badgeKey, ...m }) => ({ ...m, end: true, badge: badgeKey ? badges[badgeKey] || undefined : undefined }));
  const groups = GROUP_ORDER.map((group) => {
    const items = FEATURES
      .filter((f) => f.portal === 'gov' && f.group === group && f.path && can(f.id, 'read'))
      .map((f) => ({
        to: f.path, end: EXACT.has(f.path), label: NAV_LABELS[f.id] ?? f.label, icon: FEATURE_ICONS[f.id], feature: f.id,
        badge: badges[f.id] || undefined,
      }));
    // The ad-hoc report builder sits with reports for roles that can create them.
    if (group === 'Data & analytics' && can('gov.reports', 'create')) {
      const at = items.findIndex((i) => i.feature === 'gov.reports');
      items.splice(at + 1, 0, { to: '/gov/analytics', label: 'Ad-hoc builder', icon: BarChart3, feature: 'gov.reports' });
    }
    // New licence applications sit right after the institution register.
    if (group === 'Supervision' && can('gov.institutions', 'read')) {
      const at = items.findIndex((i) => i.feature === 'gov.institutions');
      items.splice(at + 1, 0, { to: '/gov/licensing', label: 'Licence applications', icon: ClipboardSignature, feature: 'gov.institutions', badge: badges.licensing || undefined });
    }
    if (group === 'Risk & consumer protection' && can('gov.ews', 'read')) {
      const at = items.findIndex((i) => i.feature === 'gov.ews');
      items.splice(at + 1, 0, { to: '/gov/fraud-alerts', label: 'Fraud alerts', icon: ShieldAlert, feature: 'gov.ews', badge: badges.fraud || undefined });
    }
    if (group === 'Borrower services' && anyRead(['adm.users', 'adm.helpdesk', 'gov.dashboard'])) {
      items.push({ to: '/gov/identity-verification', label: 'Identity verification for self-service', icon: ScanFace, feature: 'gov.dashboard' });
    }
    if (group === 'Publishing' && anyRead(['gov.announcements', 'gov.publicationApproval', 'cms.content'])) {
      const at = items.findIndex((i) => i.feature === 'gov.announcements');
      items.splice(at + 1, 0, { to: '/gov/public-notices', label: 'Public notices & announcements', icon: Globe2, feature: 'gov.announcements' });
    }
    // API management (keys, quotas, traffic) belongs to the platform/system administrators.
    if (group === 'Platform administration' && can('adm.system', 'read')) {
      const at = items.findIndex((i) => i.feature === 'adm.system');
      items.splice(at + 1, 0, { to: '/gov/admin/api', label: 'API management', icon: Plug, feature: 'adm.system' });
    }
    return { label: group, items };
  }).filter((g) => g.items.length);
  return core.length ? [{ label: 'Core modules', items: core }, ...groups] : groups;
}

/** Usual home page per role; used when the role can still read it. */
const ROLE_HOME = {
  gov_exec: 'gov.dashboard', gov_supervisor: 'gov.dashboard', gov_supervisor_regional: 'gov.dashboard', gov_analyst: 'gov.dashboard',
  gov_cpo: 'gov.disputes', gov_licensing: 'gov.institutions',
  adm_super: 'adm.operations', adm_security: 'adm.users', adm_editor: 'cms.content', adm_publisher: 'cms.content',
  adm_steward: 'adm.dataQuality', adm_helpdesk: 'adm.reportRequests', adm_billing: 'adm.billing', adm_auditor: 'adm.audit',
  adm_dpo: 'adm.compliance',
};

const LANDING_ORDER = ['gov.dashboard', 'adm.operations', 'cms.content', 'gov.institutions', 'gov.disputes', 'adm.reportRequests'];

/** Feature a role lands on after sign-in: its usual home if readable, else the first readable feature. */
export function landingFeatureFor(role, can) {
  const preferred = role?.home ?? ROLE_HOME[role?.id];
  if (preferred && featureById(preferred)?.path && can(preferred, 'read')) return preferred;
  const order = [...LANDING_ORDER, ...FEATURES.filter((f) => f.portal === 'gov').map((f) => f.id)];
  return order.map(featureById).find((f) => f?.path && can(f.id, 'read'))?.id ?? null;
}

/** Path a role lands on after sign-in. */
export function landingFor(role, can) {
  const id = landingFeatureFor(role, can);
  return id ? featureById(id).path : null;
}
