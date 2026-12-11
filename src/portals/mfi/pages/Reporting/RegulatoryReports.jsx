import { FileCode2, FileSpreadsheet, Layers } from 'lucide-react';
import { Badge, Button, Card, CardBody, CardHeader, DataTable, PageHeader } from '@/components/ui';
import { useStore } from '@/context/StoreContext';
import { formatDate } from '@/lib/format';
import { useTenant } from '../../components/MfiState';
import { downloadFile } from '../../components/download';
import { templateColumns } from '../../components/pipeline';
import { REG_TEMPLATES, SCHEMA_HISTORY } from '../../data/memberServices';

const COLUMNS = {
  census: ['period', 'township', 'households', 'women_borrowers', 'avg_loan_mmk'],
  correction: ['loan_id', 'field', 'current_value', 'correct_value', 'reason', 'dispute_id', 'batch_id'],
};
const columnsFor = (t, schema = t.schema) => COLUMNS[t.id] ?? (t.id === 'daily' ? templateColumns(schema).slice(0, 25) : templateColumns(schema));

function xmlFor(t) {
  const cols = columnsFor(t);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<!-- CIC Myanmar · ${t.name} · schema ${t.schema} -->\n<submission schema="${t.schema}">\n  <record>\n${cols.map((c) => `    <${c}></${c}>`).join('\n')}\n  </record>\n</submission>\n`;
}

/** Reporting templates (with schema versions) to download. Census data is the second tab. */
export default function RegulatoryReports() {
  const { user, tenant } = useTenant();
  const { logAudit } = useStore();

  const download = (t, format) => {
    const name = `cic-${t.id}-template-${t.schema}.${format.toLowerCase()}`;
    if (format === 'XML') downloadFile(name, xmlFor(t), 'application/xml');
    else downloadFile(name, `${columnsFor(t).join(',')}\n`);
    logAudit({ actor: user.name, role: user.role, tenant, action: 'TEMPLATE_DOWNLOAD', module: 'Regulatory reports', target: name, outcome: 'Success' });
  };

  const guide = (v) => {
    const cols = templateColumns(v.version);
    downloadFile(`cic-field-guide-${v.version}.txt`, [`CIC Myanmar — credit data field guide, schema ${v.version} (${v.status})`, v.note, '', ...cols.map((c, i) => `${String(i + 1).padStart(2, '0')}. ${c}`)].join('\n'), 'text/plain');
    logAudit({ actor: user.name, role: user.role, tenant, action: 'TEMPLATE_DOWNLOAD', module: 'Regulatory reports', target: `cic-field-guide-${v.version}.txt`, outcome: 'Success' });
  };

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Reporting" title="Regulatory reports" subtitle="Templates for every return you send to CIC, and the schema versions CIC accepts. Templates hold column names only — no borrower data." />

      <Card>
        <CardHeader title="Reporting templates" subtitle="Download in the format your loan system exports" icon={FileSpreadsheet} />
        <DataTable
          rows={REG_TEMPLATES}
          emptyTitle="No templates"
          columns={[
            { key: 'name', header: 'Template', render: (t) => <><span className="font-medium text-slate-900">{t.name}</span><span className="block text-[11px] text-slate-500">Filed by: {t.who}</span></> },
            { key: 'frequency', header: 'When', render: (t) => <span className="text-xs">{t.frequency}</span> },
            { key: 'schema', header: 'Schema', render: (t) => <><Badge tone="navy">{t.schema}</Badge><span className="block text-[11px] text-slate-500">Updated {formatDate(t.updated)}</span></> },
            {
              key: 'dl', header: 'Download', className: 'text-right', render: (t) => (
                <div className="flex flex-wrap justify-end gap-1.5">
                  {t.formats.map((f) => <Button key={f} size="sm" variant="outline" icon={f === 'XML' ? FileCode2 : FileSpreadsheet} onClick={() => download(t, f)} aria-label={`Download ${t.name} template as ${f}`}>{f}</Button>)}
                </div>
              ),
            },
          ]}
        />
      </Card>

      <Card>
        <CardHeader title="Credit data schema versions" subtitle="Which versions CIC accepts and until when" icon={Layers} />
        <DataTable
          rows={SCHEMA_HISTORY.map((v) => ({ ...v, id: v.version }))}
          emptyTitle="No versions"
          columns={[
            { key: 'version', header: 'Version', render: (v) => <span className="font-mono text-sm font-semibold">{v.version}</span> },
            { key: 'status', header: 'Status', render: (v) => <Badge tone={v.status === 'Current' ? 'green' : v.status === 'Deprecated' ? 'amber' : 'slate'}>{v.status}</Badge> },
            { key: 'from', header: 'Accepted', render: (v) => <span className="text-xs">{formatDate(v.from)} – {v.until ? formatDate(v.until) : 'no end date'}</span> },
            { key: 'note', header: 'What changed', render: (v) => <span className="text-xs text-slate-600">{v.note}</span> },
            { key: 'guide', header: '', className: 'text-right', render: (v) => (v.status !== 'Retired' ? <Button size="sm" variant="ghost" onClick={() => guide(v)}>Field guide</Button> : null) },
          ]}
        />
        <CardBody className="border-t border-slate-100 text-[11px] text-slate-500">Files in a deprecated version are still accepted until the date shown, with a warning on each batch. Retired versions are rejected.</CardBody>
      </Card>
    </div>
  );
}
