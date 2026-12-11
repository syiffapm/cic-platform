import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, Globe2, Hourglass, Library } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { formatDate } from '@/lib/format';
import { Badge, Button, Card, DataTable, Modal, PageHeader, Select, StatCard, Tabs } from '@/components/ui';
import { useGovAccess } from '@/portals/government/lib/access';
import { TODAY } from '../../lib/util';

const tx = (v) => (typeof v === 'string' ? v : v?.en ?? '');
const KIND = { Regulation: 'Regulatory notice', Guideline: 'Guideline' };

/**
 * Public notices & announcements: what citizens see on the public website (public-classified, published
 * announcements and public regulations / guidelines), plus public items still going through approval.
 * Distinct from "Regulatory notices", which are addressed to institutions and regulators.
 */
export default function PublicNotices() {
  const { announcements = [], publications = [], announcementsFor } = useStore();
  const { can } = useGovAccess();
  const [tab, setTab] = useState('live');
  const [cat, setCat] = useState('');
  const [view, setView] = useState(null);

  const live = useMemo(() => [
    ...announcementsFor('public').filter((a) => !a.expiresAt || a.expiresAt >= TODAY).map((a) => ({
      id: a.id, title: tx(a.title), body: tx(a.body), category: a.category === 'Regulation' ? 'Regulatory notice' : 'Announcement', topic: a.category,
      date: a.publishedAt, status: 'Published', classification: a.classification, approver: a.approver, author: a.author,
    })),
    ...publications.filter((p) => KIND[p.type]).map((p) => ({
      id: p.id, title: p.title, body: `${p.type} version ${p.version}, effective ${p.effective}. ${p.format}, ${p.size}.`, category: KIND[p.type], topic: p.type,
      date: p.effective, status: 'Published', classification: 'Public',
    })),
  ].sort((a, b) => String(b.date).localeCompare(String(a.date))), [announcementsFor, publications]);

  const pipeline = useMemo(() => announcements.filter((a) => a.classification === 'Public' && ['Draft', 'In review', 'Scheduled'].includes(a.status)).map((a) => ({
    id: a.id, title: tx(a.title), body: tx(a.body), category: a.category === 'Regulation' ? 'Regulatory notice' : 'Announcement', topic: a.category,
    date: a.updatedAt ?? a.createdAt, status: a.status, classification: a.classification, author: a.author,
  })), [announcements]);

  const source = tab === 'live' ? live : pipeline;
  const rows = cat ? source.filter((r) => r.category === cat) : source;
  const cats = [...new Set(source.map((r) => r.category))];

  const columns = [
    { key: 'title', header: 'Publication', sortable: true, render: (r) => <><p className="font-medium text-slate-900">{r.title}</p><p className="text-[11px] text-slate-500"><span className="font-mono">{r.id}</span> · {r.topic} · {r.date ? formatDate(r.date) : '—'}</p></> },
    { key: 'category', header: 'Category', sortable: true },
    { key: 'classification', header: 'Audience', render: (r) => <Badge tone="green">{r.classification}</Badge> },
    { key: 'status', header: 'Status', sortable: true, render: (r) => <Badge status={r.status}>{r.status}</Badge> },
    { key: 'v', header: <span className="sr-only">View</span>, render: (r) => <Button size="sm" variant="ghost" icon={Eye} onClick={() => setView(r)} aria-label={`View ${r.title}`}>View</Button> },
  ];

  return (
    <div>
      <PageHeader
        title="Public notices & announcements"
        subtitle="Announcements, regulatory notices and guidelines approved for the public website — exactly what citizens see. Notices for institutions only are managed under Regulatory notices."
        actions={(
          <>
            {can('gov.publicationApproval', 'read') && <Link to="/gov/publication-approval"><Button size="sm" variant="outline">Publication approval</Button></Link>}
            {can('cms.content', 'read') && <Link to="/gov/admin/cms"><Button size="sm" variant="outline">Website content (CMS)</Button></Link>}
          </>
        )}
      />
      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        <StatCard label="Live on the public website" value={live.length} icon={Globe2} tone="green" definition="Public-classified, published and not expired announcements plus public regulations and guidelines" asOf={TODAY} />
        <StatCard label="Public items awaiting approval" value={pipeline.filter((r) => r.status === 'In review').length} icon={Hourglass} tone="warm" definition="Public announcements submitted and waiting for publication approval" asOf={TODAY} />
        <StatCard label="Regulations & guidelines" value={live.filter((r) => r.category !== 'Announcement').length} icon={Library} tone="navy" definition="Public documents from the publication library" asOf={TODAY} />
      </div>
      <Card>
        <Tabs className="px-4" value={tab} onChange={(t) => { setTab(t); setCat(''); }} tabs={[{ id: 'live', label: 'Live on the public website', count: live.length }, { id: 'pipeline', label: 'Drafts and in review', count: pipeline.length }]} />
        <DataTable columns={columns} rows={rows} searchKeys={['id', 'title', 'topic']} searchPlaceholder="Search public notices…" emptyTitle="No public notices"
          toolbar={<Select aria-label="Category" value={cat} onChange={(e) => setCat(e.target.value)} placeholder={`All categories (${source.length})`} options={cats.map((c) => ({ value: c, label: `${c} (${source.filter((r) => r.category === c).length})` }))} />} />
        <p className="border-t border-slate-100 px-4 py-2 text-[11px] text-slate-500">
          {tab === 'live' ? 'Only items approved for public release are listed. MFI-only, regulator-only and internal notices never appear here.' : 'Public items are released only after a second person approves them in Publication approval.'}
        </p>
      </Card>
      <Modal open={!!view} onClose={() => setView(null)} title={view?.title} subtitle={view ? `${view.id} · ${view.category} · ${view.status}` : ''} footer={<Button variant="outline" onClick={() => setView(null)}>Close</Button>}>
        {view && (
          <div className="space-y-3 text-sm text-slate-700">
            <p className="whitespace-pre-line">{view.body}</p>
            <p className="text-[11px] text-slate-500">{[view.author && `Author ${view.author}`, view.approver && `approved by ${view.approver}`, view.date && formatDate(view.date)].filter(Boolean).join(' · ')}</p>
          </div>
        )}
      </Modal>
    </div>
  );
}
