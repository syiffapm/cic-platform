import { Link, useLocation } from 'react-router-dom';
import clsx from 'clsx';
import FeatureGuard from '@/portals/government/components/FeatureGuard';
import { useGovAccess } from '@/portals/government/lib/access';
import { HUBS, hubById, hubFeatures, visibleTabs } from './hubs';

/**
 * Tab strip of a core module, shown above every page that belongs to it. A page in two modules
 * (e.g. reporting compliance) keeps the module the user came from (router state `hub`).
 */
export default function ModuleTabs({ feature }) {
  const { pathname, state } = useLocation();
  const { can } = useGovAccess();
  if (feature && !can(feature, 'read')) return null;
  const path = pathname.replace(/\/$/, '');
  const inHub = (h) => h.tabs.some((t) => t.to === path);
  const hub = (state?.hub && inHub(hubById(state.hub) ?? { tabs: [] }) ? hubById(state.hub) : null) ?? HUBS.find(inHub);
  if (!hub) return null;
  const tabs = visibleTabs(hub, can);
  if (tabs.length < 2) return null;

  return (
    <nav aria-label={`${hub.label} sections`} className="-mt-1 mb-5">
      <p className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-teal-700">{hub.label}</p>
      <ul className="flex gap-1 overflow-x-auto border-b border-slate-200 scrollbar-thin">
        {tabs.map((t) => {
          const active = t.to === path;
          return (
            <li key={t.to} className="shrink-0">
              <Link
                to={t.to}
                state={{ hub: hub.id }}
                aria-current={active ? 'page' : undefined}
                className={clsx('-mb-px flex whitespace-nowrap border-b-2 px-3 py-2 text-sm font-medium transition-colors',
                  active ? 'border-warm text-primary' : 'border-transparent text-slate-500 hover:text-slate-800')}
              >
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Guard for a hub overview: readable when any tab of the module is; uses the first readable feature. */
export function HubGuard({ hub: hubId, children }) {
  const { can } = useGovAccess();
  const hub = hubById(hubId);
  const features = hubFeatures(hub);
  const feature = features.find((f) => can(f, 'read')) ?? features[0];
  return <FeatureGuard feature={feature} banner={false}>{children}</FeatureGuard>;
}

/** Guard for a page open to any of several features (first readable one is used for the check). */
export function AnyFeatureGuard({ features, children, banner = false }) {
  const { can } = useGovAccess();
  const feature = features.find((f) => can(f, 'read')) ?? features[0];
  return <FeatureGuard feature={feature} banner={banner}>{children}</FeatureGuard>;
}
