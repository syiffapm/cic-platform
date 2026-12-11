import { useMemo } from 'react';
import { INFO_REQUESTS } from '@/portals/regulator/data/supervision';
import { MFI_INFO_REQUESTS } from '../data/memberServices';
import { useMfi, useTenant } from './MfiState';
import { daysUntil } from './dashboard/live';

/**
 * Information requests the Central Bank sent to the signed-in institution (never another institution's).
 * Status on the MFI side: Open (due date not passed) · Overdue · Answered · Withdrawn.
 * An answer given in this portal is kept in MFI state (`infoResponses`) and overrides the seed status.
 */
export default function useInfoRequests() {
  const { tenant } = useTenant();
  const { infoResponses = {} } = useMfi();
  return useMemo(() => {
    const seen = new Set();
    const list = [...MFI_INFO_REQUESTS, ...INFO_REQUESTS]
      .filter((r) => r.mfiId === tenant && !seen.has(r.id) && seen.add(r.id))
      .map((r) => {
        const response = infoResponses[r.id] ?? r.response ?? null;
        const left = daysUntil(r.dueAt);
        let status;
        if (r.status === 'Withdrawn') status = 'Withdrawn';
        else if (response || r.status === 'Answered') status = 'Answered';
        else status = left < 0 ? 'Overdue' : 'Open';
        return { ...r, response, left, status, answeredLate: response ? response.at.slice(0, 10) > r.dueAt : false };
      })
      .sort((a, b) => b.sentAt.localeCompare(a.sentAt));
    return { list, open: list.filter((r) => r.status === 'Open' || r.status === 'Overdue'), overdue: list.filter((r) => r.status === 'Overdue') };
  }, [tenant, infoResponses]);
}
