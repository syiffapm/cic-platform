import clsx from 'clsx';
import { useId, useState } from 'react';
import { CheckCircle2, CircleAlert, Loader2, Plus, Trash2, Upload, X } from 'lucide-react';
import { Alert, Button, Checkbox, Input, Select } from '@/components/ui';
import { APPLICATION_FEE_MMK, INSTITUTION_TYPES, MIN_CAPITAL_MMK, REQUIRED_DOCUMENTS } from '@/data/licensing';
import { PRODUCT_TYPES, REGIONS, TOWNSHIPS } from '@/data/reference';
import { formatMMK, formatNumber } from '@/lib/format';
import { PAYMENT_METHODS } from '../../data/licensingContent';

export const STEPS = ['Institution', 'Ownership & management', 'Capital & business plan', 'Documents', 'Fee payment', 'Review & submit'];

export const EMPTY_FORM = {
  type: '',
  institution: { name: '', short: '', companyRegNo: '', region: '', township: '', address: '', phone: '', email: '', website: '' },
  contact: { name: '', position: '', email: '', phone: '' },
  directors: [{ name: '', role: '', share: '' }],
  fitProper: false,
  capitalMmk: '',
  plannedTownships: [],
  products: [],
  plannedBranches: '',
  documents: {},
  payMethod: '',
  feeRef: '',
  declaration: false,
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE = /^[+\d][\d\s-]{6,}$/;
export const toNumber = (v) => Number(String(v ?? '').replace(/[^\d.]/g, '')) || 0;
export const shareTotal = (directors) => directors.reduce((s, d) => s + toNumber(d.share), 0);

/** Field-level validation for one step. Returns { key: message }. */
export function validateStep(step, f) {
  const e = {};
  if (step === 0) {
    const i = f.institution;
    if (i.name.trim().length < 3) e['institution.name'] = 'Enter the registered name of the institution.';
    if (!f.type) e.type = 'Choose the type of institution.';
    if (!i.companyRegNo.trim()) e['institution.companyRegNo'] = 'Enter the registration number on your certificate.';
    if (!i.region) e['institution.region'] = 'Choose the region or state of your head office.';
    if (!i.township.trim()) e['institution.township'] = 'Enter the township of your head office.';
    if (i.address.trim().length < 5) e['institution.address'] = 'Enter the head-office address.';
    if (!PHONE.test(i.phone.trim())) e['institution.phone'] = 'Enter a phone number, for example +95 1 234 567.';
    if (!EMAIL.test(i.email.trim())) e['institution.email'] = 'Enter a valid email address.';
    const c = f.contact;
    if (c.name.trim().length < 3) e['contact.name'] = 'Enter the name of the contact person.';
    if (!c.position.trim()) e['contact.position'] = 'Enter their position.';
    if (!EMAIL.test(c.email.trim())) e['contact.email'] = 'Enter a valid email. We send updates and the tracking code here.';
    if (!PHONE.test(c.phone.trim())) e['contact.phone'] = 'Enter a mobile number, for example 09 450 112 233.';
  }
  if (step === 1) {
    f.directors.forEach((d, idx) => {
      if (d.name.trim().length < 3) e[`directors.${idx}.name`] = 'Enter the full name.';
      if (!d.role.trim()) e[`directors.${idx}.role`] = 'Enter the role.';
      const s = toNumber(d.share);
      if (s < 0 || s > 100) e[`directors.${idx}.share`] = 'Between 0 and 100.';
    });
    if (shareTotal(f.directors) > 100) e.shareTotal = 'Shares add up to more than 100%.';
    if (!f.fitProper) e.fitProper = 'Confirm the fit-and-proper declaration to continue.';
  }
  if (step === 2) {
    if (toNumber(f.capitalMmk) <= 0) e.capitalMmk = 'Enter your paid-up capital in MMK.';
    if (f.plannedTownships.length === 0) e.plannedTownships = 'Add at least one township where you plan to lend.';
    if (f.products.length === 0) e.products = 'Choose at least one loan product.';
    const b = toNumber(f.plannedBranches);
    if (!Number.isInteger(b) || b < 1) e.plannedBranches = 'Enter how many branches you plan to open (1 or more).';
  }
  if (step === 4 && !f.feeRef) e.fee = 'Pay the application fee to continue.';
  if (step === 5 && !f.declaration) e.declaration = 'Tick the declaration to submit.';
  return e;
}

function Section({ title, children, className }) {
  return (
    <fieldset className={clsx('rounded-xl border border-slate-200 p-4 sm:p-5', className)}>
      <legend className="px-1 text-sm font-semibold text-slate-900">{title}</legend>
      {children}
    </fieldset>
  );
}

export function InstitutionStep({ form, setIn, set, errors }) {
  const listId = useId();
  const towns = TOWNSHIPS.filter((t) => !form.institution.region || t.region === form.institution.region);
  const i = form.institution;
  const err = (k) => errors[`institution.${k}`];
  return (
    <div className="space-y-5">
      <Section title="About the institution">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input className="sm:col-span-2" label="Registered name" required value={i.name} onChange={setIn('institution', 'name')} error={err('name')} autoComplete="organization" />
          <Input label="Short name (optional)" value={i.short} onChange={setIn('institution', 'short')} hint="For example GLMF" maxLength={10} />
          <Select label="Type of institution" required value={form.type} onChange={(e) => set('type', e.target.value)} placeholder="Choose…" options={INSTITUTION_TYPES} error={errors.type} />
          <Input label="Registration number" required value={i.companyRegNo} onChange={setIn('institution', 'companyRegNo')} error={err('companyRegNo')} hint="As shown on your certificate of incorporation or registration" />
          <Input label="Website (optional)" value={i.website} onChange={setIn('institution', 'website')} placeholder="example.com.mm" />
        </div>
      </Section>
      <Section title="Head office">
        <div className="grid gap-4 sm:grid-cols-2">
          <Select label="Region / State" required value={i.region} onChange={(e) => set('institution', { ...i, region: e.target.value, township: '' })} placeholder="Choose…" options={REGIONS} error={err('region')} />
          <Input label="Township" required value={i.township} onChange={setIn('institution', 'township')} error={err('township')} list={listId} hint="Start typing, or enter a township not in the list" />
          <datalist id={listId}>{towns.map((t) => <option key={t.code} value={t.name} />)}</datalist>
          <Input className="sm:col-span-2" label="Street address" required value={i.address} onChange={setIn('institution', 'address')} error={err('address')} autoComplete="street-address" />
          <Input label="Office phone" required type="tel" value={i.phone} onChange={setIn('institution', 'phone')} error={err('phone')} />
          <Input label="Office email" required type="email" value={i.email} onChange={setIn('institution', 'email')} error={err('email')} />
        </div>
      </Section>
      <Section title="Contact person for this application">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Full name" required value={form.contact.name} onChange={setIn('contact', 'name')} error={errors['contact.name']} autoComplete="name" />
          <Input label="Position" required value={form.contact.position} onChange={setIn('contact', 'position')} error={errors['contact.position']} placeholder="Managing Director" />
          <Input label="Email" required type="email" value={form.contact.email} onChange={setIn('contact', 'email')} error={errors['contact.email']} autoComplete="email" hint="You will use this email to track the application" />
          <Input label="Mobile phone" required type="tel" value={form.contact.phone} onChange={setIn('contact', 'phone')} error={errors['contact.phone']} autoComplete="tel" />
        </div>
      </Section>
    </div>
  );
}

export function OwnershipStep({ form, set, errors }) {
  const rows = form.directors;
  const update = (idx, k) => (e) => set('directors', rows.map((r, j) => (j === idx ? { ...r, [k]: e.target.value } : r)));
  const total = shareTotal(rows);
  return (
    <div className="space-y-5">
      <Section title="Directors, senior managers and shareholders">
        <p className="mb-4 text-xs text-slate-600">List every director and senior manager, and every shareholder who owns 5% or more. Enter 0% for people who hold no shares. Upload their ID copies in step 4.</p>
        <ul className="space-y-3">
          {rows.map((r, idx) => (
            <li key={idx} className="grid gap-3 rounded-lg bg-slate-50 p-3 sm:grid-cols-[1fr_1fr_110px_auto] sm:items-start">
              <Input label={`Person ${idx + 1}: full name`} required value={r.name} onChange={update(idx, 'name')} error={errors[`directors.${idx}.name`]} />
              <Input label="Role" required value={r.role} onChange={update(idx, 'role')} error={errors[`directors.${idx}.role`]} placeholder="Director" />
              <Input label="Share %" inputMode="decimal" value={r.share} onChange={update(idx, 'share')} error={errors[`directors.${idx}.share`]} placeholder="0" />
              <Button variant="ghost" size="sm" icon={Trash2} className="sm:mt-6" disabled={rows.length === 1} onClick={() => set('directors', rows.filter((_, j) => j !== idx))} aria-label={`Remove person ${idx + 1}`}>
                <span className="sm:sr-only">Remove</span>
              </Button>
            </li>
          ))}
        </ul>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <Button variant="outline" size="sm" icon={Plus} onClick={() => set('directors', [...rows, { name: '', role: '', share: '' }])}>Add another person</Button>
          <p className={clsx('text-xs font-medium', total > 100 ? 'text-red-700' : 'text-slate-600')} aria-live="polite">Shares listed: {formatNumber(total)}%</p>
        </div>
        {errors.shareTotal && <p role="alert" className="mt-2 text-xs font-medium text-red-600">{errors.shareTotal}</p>}
      </Section>
      <Section title="Fit-and-proper declaration">
        <Checkbox
          checked={form.fitProper}
          onChange={(e) => set('fitProper', e.target.checked)}
          label="I confirm that none of the people listed has been convicted of fraud or a financial crime, been declared bankrupt, been removed from a financial institution by a regulator, or appears on a sanctions list."
          description="Each person must also sign a written declaration, which you upload in step 4. The Central Bank screens every name."
        />
        {errors.fitProper && <p role="alert" className="mt-2 text-xs font-medium text-red-600">{errors.fitProper}</p>}
      </Section>
    </div>
  );
}

export function CapitalStep({ form, set, errors }) {
  const listId = useId();
  const [town, setTown] = useState('');
  const min = form.type ? MIN_CAPITAL_MMK[form.type] : null;
  const capital = toNumber(form.capitalMmk);
  const addTown = () => {
    const v = town.trim();
    if (v && !form.plannedTownships.some((t) => t.toLowerCase() === v.toLowerCase())) set('plannedTownships', [...form.plannedTownships, v]);
    setTown('');
  };
  return (
    <div className="space-y-5">
      <Section title="Paid-up capital">
        <Input
          label="Paid-up capital (MMK)"
          required
          inputMode="numeric"
          value={form.capitalMmk ? formatNumber(capital) : ''}
          onChange={(e) => set('capitalMmk', e.target.value.replace(/[^\d]/g, ''))}
          error={errors.capitalMmk}
          hint="The amount paid in by owners, as shown on your bank statement"
          className="max-w-sm"
        />
        <div aria-live="polite" className="mt-3">
          {min && capital > 0 && (capital >= min
            ? <Alert tone="success" title="Meets the minimum">{formatMMK(capital)} is at or above the {formatMMK(min)} minimum for a {form.type}.</Alert>
            : <Alert tone="warning" title="Below the minimum">The minimum for a {form.type} is {formatMMK(min)}. You are {formatMMK(min - capital)} short. You can still apply, but the licence cannot be approved until you show the full amount.</Alert>)}
          {!min && <p className="text-xs text-slate-500">Choose the institution type in step 1 to see your minimum.</p>}
        </div>
      </Section>
      <Section title="Where and what you plan to lend">
        <div className="grid gap-5 lg:grid-cols-2">
          <div>
            <label htmlFor={`${listId}-in`} className="block text-xs font-medium text-slate-700">Planned townships <span className="text-red-500" aria-hidden="true">*</span></label>
            <div className="mt-1.5 flex gap-2">
              <input
                id={`${listId}-in`}
                list={listId}
                value={town}
                onChange={(e) => setTown(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addTown(); } }}
                className="h-10 min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 text-sm focus:border-primary-400"
                placeholder="Type a township"
              />
              <datalist id={listId}>{TOWNSHIPS.map((t) => <option key={t.code} value={t.name} />)}</datalist>
              <Button variant="outline" icon={Plus} onClick={addTown}>Add</Button>
            </div>
            {form.plannedTownships.length > 0 && (
              <ul className="mt-3 flex flex-wrap gap-2" aria-label="Townships added">
                {form.plannedTownships.map((t) => (
                  <li key={t} className="inline-flex items-center gap-1 rounded-full bg-primary-50 py-1 pl-3 pr-1 text-xs font-medium text-primary-800">
                    {t}
                    <button type="button" aria-label={`Remove ${t}`} onClick={() => set('plannedTownships', form.plannedTownships.filter((x) => x !== t))} className="rounded-full p-1 hover:bg-primary-100"><X className="h-3 w-3" aria-hidden="true" /></button>
                  </li>
                ))}
              </ul>
            )}
            {errors.plannedTownships && <p role="alert" className="mt-2 text-[11px] font-medium text-red-600">{errors.plannedTownships}</p>}
          </div>
          <div>
            <fieldset>
              <legend className="text-xs font-medium text-slate-700">Loan products <span className="text-red-500" aria-hidden="true">*</span></legend>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {PRODUCT_TYPES.map((p) => (
                  <Checkbox key={p} label={p} checked={form.products.includes(p)} onChange={(e) => set('products', e.target.checked ? [...form.products, p] : form.products.filter((x) => x !== p))} />
                ))}
              </div>
            </fieldset>
            {errors.products && <p role="alert" className="mt-2 text-[11px] font-medium text-red-600">{errors.products}</p>}
          </div>
          <Input label="Planned branches in the first 3 years" required inputMode="numeric" value={form.plannedBranches} onChange={(e) => set('plannedBranches', e.target.value.replace(/[^\d]/g, ''))} error={errors.plannedBranches} className="max-w-xs" />
        </div>
      </Section>
    </div>
  );
}

export function DocumentsStep({ form, set }) {
  const missing = REQUIRED_DOCUMENTS.filter((d) => !form.documents[d.id]);
  const upload = (id) => (e) => {
    const file = e.target.files?.[0];
    if (file) set('documents', { ...form.documents, [id]: file.name });
    e.target.value = '';
  };
  return (
    <div className="space-y-4">
      <div aria-live="polite">
        {missing.length === 0
          ? <Alert tone="success" title="All documents uploaded">You have uploaded all {REQUIRED_DOCUMENTS.length} documents.</Alert>
          : <Alert tone="warning" title={`${missing.length} of ${REQUIRED_DOCUMENTS.length} documents still missing`}>You can continue and upload the rest later from the tracking page, but review starts only when the application is complete.</Alert>}
      </div>
      <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
        {REQUIRED_DOCUMENTS.map((d) => {
          const name = form.documents[d.id];
          const inputId = `doc-${d.id}`;
          return (
            <li key={d.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 gap-3">
                {name ? <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" /> : <CircleAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden="true" />}
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900">{d.label}</p>
                  <p className={clsx('truncate text-xs', name ? 'text-emerald-700' : 'text-amber-800')}>{name ? `Uploaded: ${name}` : 'Missing'}</p>
                </div>
              </div>
              <div className="flex shrink-0 gap-2">
                <input id={inputId} type="file" accept=".pdf,.jpg,.jpeg,.png" className="sr-only" onChange={upload(d.id)} />
                <label htmlFor={inputId} className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 focus-within:ring-2">
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />{name ? 'Replace' : 'Upload'}<span className="sr-only"> {d.label}</span>
                </label>
                {name && <Button variant="ghost" size="sm" onClick={() => { const next = { ...form.documents }; delete next[d.id]; set('documents', next); }} aria-label={`Remove ${d.label}`}>Remove</Button>}
              </div>
            </li>
          );
        })}
      </ul>
      <p className="text-[11px] text-slate-500">PDF, JPG or PNG, up to 10 MB each. In this demo only the file name is kept; the file itself is not sent.</p>
    </div>
  );
}

export function FeeStep({ form, set, errors }) {
  const [paying, setPaying] = useState(false);
  const pay = () => {
    setPaying(true);
    setTimeout(() => {
      set('feeRef', `PAY-LIC-${String(10000 + Math.floor(Math.random() * 89999))}`);
      setPaying(false);
    }, 900);
  };
  if (form.feeRef) {
    return (
      <Alert tone="success" title="Fee paid">
        {formatMMK(APPLICATION_FEE_MMK)} paid by {form.payMethod}. Payment reference <strong className="font-mono">{form.feeRef}</strong>. Keep this reference for your records.
      </Alert>
    );
  }
  return (
    <div className="space-y-4">
      <div className="rounded-xl bg-primary-50 p-4">
        <p className="text-xs text-slate-600">Application fee (not refundable)</p>
        <p className="text-2xl font-bold text-primary">{formatMMK(APPLICATION_FEE_MMK)}</p>
      </div>
      <fieldset>
        <legend className="text-sm font-semibold text-slate-900">Choose how to pay</legend>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          {PAYMENT_METHODS.map((m) => (
            <label key={m.id} className={clsx('flex cursor-pointer gap-3 rounded-xl border p-4 text-sm', form.payMethod === m.id ? 'border-primary bg-primary-50 ring-1 ring-primary' : 'border-slate-200 bg-white hover:border-primary-200')}>
              <input type="radio" name="payMethod" value={m.id} checked={form.payMethod === m.id} onChange={() => set('payMethod', m.id)} className="mt-0.5 accent-[hsl(214_45%_22%)]" />
              <span><span className="block font-semibold text-slate-900">{m.label}</span><span className="mt-0.5 block text-xs text-slate-600">{m.hint}</span></span>
            </label>
          ))}
        </div>
      </fieldset>
      {errors.fee && <p role="alert" className="text-xs font-medium text-red-600">{errors.fee}</p>}
      <Button onClick={pay} disabled={!form.payMethod || paying} icon={paying ? Loader2 : undefined} className={paying ? '[&>svg]:animate-spin' : ''}>
        {paying ? 'Processing payment…' : `Pay ${formatMMK(APPLICATION_FEE_MMK)}`}
      </Button>
      <p className="text-[11px] text-slate-500">This is a demonstration. No money is taken; a payment reference is created for you.</p>
    </div>
  );
}

function Row({ label, children }) {
  return (
    <div className="grid gap-0.5 py-2 sm:grid-cols-3 sm:gap-3">
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="text-sm text-slate-900 sm:col-span-2">{children || '—'}</dd>
    </div>
  );
}

export function ReviewStep({ form, set, errors, goTo }) {
  const i = form.institution;
  const missing = REQUIRED_DOCUMENTS.filter((d) => !form.documents[d.id]);
  const min = MIN_CAPITAL_MMK[form.type];
  const capital = toNumber(form.capitalMmk);
  const block = (title, step, children) => (
    <section className="rounded-xl border border-slate-200 p-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
        <Button variant="ghost" size="sm" onClick={() => goTo(step)} aria-label={`Change ${title}`}>Change</Button>
      </div>
      <dl className="mt-1 divide-y divide-slate-100">{children}</dl>
    </section>
  );
  return (
    <div className="space-y-4">
      {(missing.length > 0 || (min && capital < min)) && (
        <Alert tone="warning" title="Check before you submit">
          <ul className="list-disc pl-4">
            {missing.length > 0 && <li>{missing.length} document{missing.length > 1 ? 's are' : ' is'} missing. Review starts only when all documents are in.</li>}
            {min && capital < min && <li>Paid-up capital is below the {formatMMK(min)} minimum for a {form.type}.</li>}
          </ul>
        </Alert>
      )}
      {block('Institution', 0, <>
        <Row label="Name">{i.name}{i.short && ` (${i.short})`}</Row>
        <Row label="Type">{form.type}</Row>
        <Row label="Registration no.">{i.companyRegNo}</Row>
        <Row label="Head office">{[i.address, i.township, i.region].filter(Boolean).join(', ')}</Row>
        <Row label="Office contact">{[i.phone, i.email, i.website].filter(Boolean).join(' · ')}</Row>
        <Row label="Contact person">{`${form.contact.name}, ${form.contact.position} · ${form.contact.email} · ${form.contact.phone}`}</Row>
      </>)}
      {block('Ownership & management', 1, <>
        {form.directors.map((d, idx) => <Row key={idx} label={d.role || `Person ${idx + 1}`}>{d.name} · {toNumber(d.share)}%</Row>)}
        <Row label="Fit-and-proper">{form.fitProper ? 'Declared' : 'Not declared'}</Row>
      </>)}
      {block('Capital & business plan', 2, <>
        <Row label="Paid-up capital">{formatMMK(capital)}</Row>
        <Row label="Planned townships">{form.plannedTownships.join(', ')}</Row>
        <Row label="Products">{form.products.join(', ')}</Row>
        <Row label="Planned branches">{form.plannedBranches}</Row>
      </>)}
      {block('Documents', 3, <Row label="Uploaded">{`${REQUIRED_DOCUMENTS.length - missing.length} of ${REQUIRED_DOCUMENTS.length}`}{missing.length > 0 && ` — missing: ${missing.map((d) => d.label).join('; ')}`}</Row>)}
      {block('Fee payment', 4, <Row label="Fee">{form.feeRef ? `${formatMMK(APPLICATION_FEE_MMK)} paid by ${form.payMethod} · ${form.feeRef}` : 'Not paid'}</Row>)}
      <div className="rounded-xl border border-primary-200 bg-primary-50 p-4">
        <Checkbox
          checked={form.declaration}
          onChange={(e) => set('declaration', e.target.checked)}
          label="I declare that the information in this application is true and complete, and that I am authorised to apply on behalf of the institution."
          description="Giving false information to the Central Bank is an offence and leads to rejection or loss of the licence."
        />
        {errors.declaration && <p role="alert" className="mt-2 text-xs font-medium text-red-600">{errors.declaration}</p>}
      </div>
    </div>
  );
}
