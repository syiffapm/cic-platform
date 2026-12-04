import { PageHeader } from '@/components/ui';
import AttentionPanel from '../../components/AttentionPanel';

/** Everything the signed-in user can act on now, most urgent first. */
export default function PendingTasks() {
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Dashboard" title="Pending Tasks" subtitle="Applications, approvals, batches, disputes and notices waiting for you. Only work your role can act on is listed." />
      <AttentionPanel showAll />
    </div>
  );
}
