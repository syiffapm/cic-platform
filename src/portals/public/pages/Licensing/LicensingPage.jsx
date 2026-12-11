import { Link } from 'react-router-dom';
import { ArrowRight, Banknote, CheckCircle2, ChevronDown, Clock, FileText, Mail, Phone, Search, Users } from 'lucide-react';
import { APPLICATION_FEE_MMK, INSTITUTION_TYPES, LICENCE_SLA_DAYS, MIN_CAPITAL_MMK, REQUIRED_DOCUMENTS } from '@/data/licensing';
import { formatMMK } from '@/lib/format';
import PageHero, { PageBody, SectionHeading } from '../../components/PageHero';
import { ELIGIBILITY, LICENCE_FAQ, LICENSING_OFFICE, PROCESS_STEPS, WHO_NEEDS } from '../../data/licensingContent';

const TYPE_HINT = { Company: 'Private or public limited company', NGO: 'Local non-governmental organisation', INGO: 'International NGO registered in Myanmar', Cooperative: 'Registered cooperative society' };

export const primaryCta = 'inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-warm px-5 text-sm font-semibold text-slate-900 shadow-sm hover:brightness-95';
export const ghostCta = 'inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-white/30 bg-white/5 px-5 text-sm font-semibold text-white hover:bg-white/10';

/** Public information page for institutions that want a microfinance licence. */
export default function LicensingPage() {
  return (
    <>
      <PageHero
        title="Apply for an MFI licence"
        subtitle="How a microfinance institution applies to the Central Bank of Myanmar for a licence, what you need, what it costs and how long it takes."
        breadcrumbs={[{ label: 'For institutions', to: '/developers' }, { label: 'MFI licence' }]}
      >
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link to="/licensing/apply" className={primaryCta}>Apply online <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
          <Link to="/licensing/track" className={ghostCta}><Search className="h-4 w-4" aria-hidden="true" /> Track my application</Link>
        </div>
        <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-xs text-primary-100">
          <li className="inline-flex items-center gap-1.5"><Banknote className="h-4 w-4 text-warm" aria-hidden="true" /> Fee {formatMMK(APPLICATION_FEE_MMK)}</li>
          <li className="inline-flex items-center gap-1.5"><Clock className="h-4 w-4 text-warm" aria-hidden="true" /> Decision within {LICENCE_SLA_DAYS} working days</li>
          <li className="inline-flex items-center gap-1.5"><FileText className="h-4 w-4 text-warm" aria-hidden="true" /> {REQUIRED_DOCUMENTS.length} documents</li>
        </ul>
      </PageHero>

      <PageBody className="space-y-14">
        <div className="grid gap-6 lg:grid-cols-2">
          <section aria-labelledby="who-title" className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <Users className="h-6 w-6 text-primary" aria-hidden="true" />
            <h2 id="who-title" className="mt-3 text-lg font-bold text-slate-900">Who needs a licence</h2>
            <ul className="mt-3 space-y-2 text-sm text-slate-700">
              {WHO_NEEDS.map((x) => <li key={x} className="flex gap-2"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />{x}</li>)}
            </ul>
            <p className="mt-4 rounded-lg bg-amber-50 p-3 text-xs text-amber-900">Lending as microfinance without a licence is against the law. Banks are licensed separately and do not use this form.</p>
          </section>
          <section aria-labelledby="elig-title" className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <CheckCircle2 className="h-6 w-6 text-teal-700" aria-hidden="true" />
            <h2 id="elig-title" className="mt-3 text-lg font-bold text-slate-900">Who can apply</h2>
            <ul className="mt-3 space-y-2 text-sm text-slate-700">
              {ELIGIBILITY.map((x) => <li key={x} className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" aria-hidden="true" />{x}</li>)}
            </ul>
          </section>
        </div>

        <section aria-labelledby="cap-title">
          <SectionHeading id="cap-title" eyebrow="Requirements" title="Minimum paid-up capital" subtitle="The amount depends on the type of institution. It must be paid in and shown on a bank statement." />
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Minimum paid-up capital by institution type</caption>
              <thead className="bg-slate-50 text-xs font-semibold text-slate-600">
                <tr><th scope="col" className="px-4 py-3">Institution type</th><th scope="col" className="px-4 py-3">What it means</th><th scope="col" className="px-4 py-3 text-right">Minimum capital</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {INSTITUTION_TYPES.map((t) => (
                  <tr key={t}>
                    <th scope="row" className="px-4 py-3 font-medium text-slate-900">{t}</th>
                    <td className="px-4 py-3 text-slate-600">{TYPE_HINT[t]}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-semibold text-slate-900">{formatMMK(MIN_CAPITAL_MMK[t])}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <div className="grid gap-6 lg:grid-cols-3">
          <section aria-labelledby="docs-title" className="lg:col-span-2">
            <SectionHeading id="docs-title" eyebrow="Before you start" title="Documents you will upload" subtitle="PDF or image files, up to 10 MB each. Have them ready before you start the form." />
            <ol className="grid gap-3 sm:grid-cols-2">
              {REQUIRED_DOCUMENTS.map((d, i) => (
                <li key={d.id} className="flex gap-3 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700 shadow-sm">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-50 text-xs font-bold text-primary">{i + 1}</span>
                  {d.label}
                </li>
              ))}
            </ol>
          </section>
          <aside aria-labelledby="fee-title" className="space-y-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 id="fee-title" className="text-sm font-semibold text-slate-900">Fee and service standard</h2>
              <dl className="mt-3 space-y-3 text-sm">
                <div><dt className="text-xs text-slate-500">Application fee</dt><dd className="text-lg font-bold text-slate-900">{formatMMK(APPLICATION_FEE_MMK)}</dd><dd className="text-xs text-slate-500">Pay online by KBZPay, Wave Money or bank transfer. Not refundable.</dd></div>
                <div><dt className="text-xs text-slate-500">Service standard</dt><dd className="text-lg font-bold text-slate-900">{LICENCE_SLA_DAYS} working days</dd><dd className="text-xs text-slate-500">From a complete application to a decision.</dd></div>
              </dl>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5 text-sm shadow-sm">
              <p className="font-semibold text-slate-900">Questions? Contact the licensing office</p>
              <p className="mt-1 text-xs text-slate-500">{LICENSING_OFFICE.name} · {LICENSING_OFFICE.hours}</p>
              <a href={`mailto:${LICENSING_OFFICE.email}`} className="mt-3 flex items-center gap-2 font-medium text-primary hover:underline"><Mail className="h-4 w-4" aria-hidden="true" />{LICENSING_OFFICE.email}</a>
              <a href={`tel:${LICENSING_OFFICE.phone.replace(/\s/g, '')}`} className="mt-2 flex items-center gap-2 font-medium text-primary hover:underline"><Phone className="h-4 w-4" aria-hidden="true" />{LICENSING_OFFICE.phone}</a>
            </div>
          </aside>
        </div>

        <section aria-labelledby="steps-title">
          <SectionHeading id="steps-title" eyebrow="The process" title="From application to licence in 5 steps" />
          <ol className="grid gap-4 md:grid-cols-5">
            {PROCESS_STEPS.map((s, i) => (
              <li key={s.title} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-sm font-bold text-white">{i + 1}</span>
                <h3 className="mt-3 text-sm font-semibold text-slate-900">{s.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{s.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="lfaq-title">
          <SectionHeading id="lfaq-title" title="Frequently asked questions" />
          <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white shadow-sm">
            {LICENCE_FAQ.map((f) => (
              <details key={f.q} className="group px-5 py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-medium text-slate-900">
                  {f.q}<ChevronDown className="h-4 w-4 shrink-0 text-slate-500 transition group-open:rotate-180" aria-hidden="true" />
                </summary>
                <p className="mt-2 text-sm text-slate-600">{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="flex flex-col items-start gap-4 rounded-2xl bg-primary p-6 text-white sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-bold">Ready to apply?</h2>
            <p className="mt-1 text-sm text-primary-100">It takes about 30 minutes if your documents are ready. Your answers are saved as you go.</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link to="/licensing/apply" className={primaryCta}>Apply online <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
            <Link to="/licensing/track" className={ghostCta}>Track my application</Link>
          </div>
        </section>
      </PageBody>
    </>
  );
}
