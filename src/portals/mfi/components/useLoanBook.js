import { useMemo } from 'react';
import { useStore } from '@/context/StoreContext';
import { loanBook } from '../data/portfolio';
import { useTenant } from './MfiState';

/** The signed-in institution's loan book (tenant from the session, never from the URL). */
export default function useLoanBook() {
  const { tenant, institution } = useTenant();
  const { reportedLoans } = useStore();
  return useMemo(() => loanBook(tenant, institution?.short ?? 'MFI', reportedLoans), [tenant, institution?.short, reportedLoans]);
}
