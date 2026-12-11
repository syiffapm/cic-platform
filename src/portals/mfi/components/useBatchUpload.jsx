import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '@/components/ui';
import { useStore } from '@/context/StoreContext';
import { useMfi, useTenant, nowStamp } from './MfiState';
import UploadBatchModal from './UploadBatchModal';
import { templateCsv, usePipeline } from './pipeline';
import { downloadFile } from './download';

/**
 * Batch upload shared by "Submit reports" and "Submission history": duplicate check (idempotent),
 * validation pipeline, audit entry and the template download. Returns the modal element to render.
 */
export default function useBatchUpload() {
  const { user, tenant, institution, can } = useTenant();
  const { batches, update } = useMfi();
  const { logAudit } = useStore();
  const runPipeline = usePipeline();
  const toast = useToast();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [duplicate, setDuplicate] = useState(null);

  const own = batches.filter((b) => b.tenant === tenant);
  const short = institution?.short ?? 'PGMF';

  const onSubmit = (p) => {
    const derivedId = p.batchId || null;
    const existing = own.find((b) => (derivedId && b.id === derivedId) || (b.period === p.period && b.fileName === p.fileName));
    if (existing) {
      const reason = existing.id === derivedId ? `Batch ID ${derivedId} was already received.` : `The file “${p.fileName}” for period ${p.period} was already received.`;
      setDuplicate({ existing, reason });
      logAudit({ actor: user.name, role: user.role, tenant, action: 'BATCH_UPLOAD_DUPLICATE', module: 'Submission', target: existing.id, outcome: 'Idempotent — no new records' });
      toast('Duplicate batch detected — no new loans created', 'warning');
      return;
    }
    const stamp = nowStamp();
    const prefix = `BAT-${short}-${stamp.slice(0, 7)}-`;
    const letter = String.fromCharCode(65 + own.filter((b) => b.id.startsWith(prefix)).length);
    const id = derivedId || `${prefix}${letter}`;
    const fail = /error|fail/i.test(p.fileName);
    const rec = p.control.records;
    const rejected = fail ? Math.round(rec * 0.074) : Math.round(rec * 0.0022);
    const batch = {
      id, tenant, period: p.period, fileName: p.fileName, format: p.format, schema: p.schema, channel: 'Portal',
      uploadedBy: user.id, uploadedByName: user.name, uploadedAt: stamp, status: 'Uploaded',
      received: 0, accepted: 0, rejected: 0, warnings: 0, control: p.control, computed: null,
    };
    update('batches', (list) => [batch, ...list]);
    logAudit({ actor: user.name, role: user.role, tenant, action: 'BATCH_UPLOAD', module: 'Submission', target: id, outcome: 'Success' });
    runPipeline(id, [
      { status: 'Validating', delay: 900 },
      {
        status: fail ? 'Validation failed' : 'Awaiting approval',
        delay: 2600,
        extra: {
          received: rec, accepted: rec - rejected, rejected, warnings: Math.round(rec * (p.schema === 'v3.1' ? 0.011 : 0.0045)),
          computed: { records: rec, outstanding: fail ? Math.round(p.control.outstanding * 0.953) : p.control.outstanding },
        },
      },
    ]);
    setDuplicate(null);
    setOpen(false);
    toast(`Batch ${id} uploaded — validation started`, 'info');
    navigate(`/mfi/submissions/${id}`);
  };

  /** The template is a read-only resource (no borrower data), so anyone who can open the page may download it. */
  const downloadTemplate = (schema = 'v3.2') => {
    downloadFile(`cic-submission-template-${schema}.csv`, templateCsv(schema));
    logAudit({ actor: user.name, role: user.role, tenant, action: 'TEMPLATE_DOWNLOAD', module: 'Submission', target: `cic-submission-template-${schema}.csv`, outcome: 'Success' });
  };

  const openUpload = () => { setDuplicate(null); setOpen(true); };
  const modal = <UploadBatchModal open={open && can('mfi.submissions', 'create')} onClose={() => setOpen(false)} onSubmit={onSubmit} duplicate={duplicate} onTemplate={downloadTemplate} />;
  return { openUpload, downloadTemplate, modal, own };
}
