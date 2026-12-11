import { Link } from 'react-router-dom';
import { ArrowRight, Building2, Clock, Landmark, Lock, Mail, MapPin, Phone, Scale, ShieldCheck, Users, XCircle } from 'lucide-react';
import PageHero, { PageBody, SectionHeading } from '../../components/PageHero';
import { HELPDESK, SCOPE_STATEMENT } from '../../data/site';

const COVERS = [
  'Loans from every microfinance institution licensed by the Central Bank of Myanmar',
  'Repayment history, amounts owed and days past due, updated every month',
  'Guarantors linked to microfinance loans',
  'Which lenders looked at a record, when and why',
];
const NOT_COVERED = [
  'Loans from commercial banks — these are held in the banking credit information system',
  'Loans from unlicensed lenders or pawnshops',
  'Savings, salaries or other personal information that is not about borrowing',
];
const DOES = [
  { icon: Building2, title: 'Collects and checks data', text: 'Licensed MFIs report every loan each month. CIC checks the quality and matches each loan to the right person.' },
  { icon: Scale, title: 'Supports fair lending', text: 'Lenders check a credit report, with the borrower’s consent, before they lend — so people are not pushed into more debt than they can repay.' },
  { icon: Users, title: 'Serves borrowers', text: 'Anyone can see their own report free once a year and dispute mistakes at no cost.' },
  { icon: Landmark, title: 'Informs policy', text: 'Anonymous statistics help the Central Bank supervise the sector and track financial inclusion.' },
];
const GOVERNANCE = [
  ['Legal basis', 'CIC operates under the Central Bank of Myanmar Law and the Microfinance Business Law, with directives from the Central Bank on credit information sharing.'],
  ['Oversight', 'CIC is a unit of the Central Bank of Myanmar, reporting to the Financial Regulatory Department. Licences are issued by the Central Bank, not by CIC.'],
  ['Checks and balances', 'Important actions — such as correcting a record, publishing statistics or issuing a licence — need a second official to approve them.'],
  ['Independent audit', 'The Central Bank’s internal audit reviews CIC every year, including who accessed data and why.'],
];
const PROTECTION = [
  'A lender can search your record only with your consent and a stated purpose.',
  'Every search is logged, and you can see the log in your own report.',
  'Closed loans are kept for 5 years after closure, then deleted.',
  'Data is stored in Myanmar, encrypted, and only named staff can open it.',
];

/** About CIC: mandate, scope, governance, data protection and contact. */
export default function AboutPage() {
  return (
    <>
      <PageHero title="About CIC" subtitle="The Credit Information Center is the national credit registry for microfinance, run by the Central Bank of Myanmar." breadcrumbs={[{ label: 'About CIC' }]} />
      <PageBody className="space-y-14">
        <section aria-labelledby="mandate-title" className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <SectionHeading id="mandate-title" eyebrow="Our mandate" title="Why CIC exists" />
            <div className="space-y-3 text-sm leading-relaxed text-slate-700">
              <p>Millions of people in Myanmar borrow from microfinance institutions. Before CIC, a lender could not see whether someone already owed money to other lenders. That led to people taking too many loans and falling into debt they could not repay.</p>
              <p>The Central Bank of Myanmar set up CIC so that licensed microfinance institutions share loan information in one secure place. Lenders can make fairer decisions, good borrowers can build a record that helps them get credit, and every borrower can see and correct what is held about them.</p>
            </div>
          </div>
          <aside className="rounded-xl border border-primary-100 bg-primary-50 p-5 text-sm text-slate-700">
            <Landmark className="h-6 w-6 text-primary" aria-hidden="true" />
            <p className="mt-3 font-semibold text-slate-900">Part of the Central Bank of Myanmar</p>
            <p className="mt-1">CIC is not a private company and does not sell your data. It does not lend money and does not decide who gets a loan — lenders do.</p>
          </aside>
        </section>

        <section aria-labelledby="covers-title">
          <SectionHeading id="covers-title" eyebrow="Scope" title="What the registry covers" subtitle={SCOPE_STATEMENT} />
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900"><ShieldCheck className="h-4 w-4 text-teal-700" aria-hidden="true" />Included</h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-700">{COVERS.map((c) => <li key={c} className="flex gap-2"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-600" aria-hidden="true" />{c}</li>)}</ul>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900"><XCircle className="h-4 w-4 text-slate-500" aria-hidden="true" />Not included</h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-700">{NOT_COVERED.map((c) => <li key={c} className="flex gap-2"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" aria-hidden="true" />{c}</li>)}</ul>
            </div>
          </div>
        </section>

        <section aria-labelledby="does-title">
          <SectionHeading id="does-title" eyebrow="What we do" title="Our work" />
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {DOES.map((d) => (
              <li key={d.title} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <d.icon className="h-6 w-6 text-primary" aria-hidden="true" />
                <h3 className="mt-3 text-sm font-semibold text-slate-900">{d.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{d.text}</p>
              </li>
            ))}
          </ul>
        </section>

        <div className="grid gap-6 lg:grid-cols-2">
          <section aria-labelledby="gov-title" className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 id="gov-title" className="flex items-center gap-2 text-lg font-bold text-slate-900"><Scale className="h-5 w-5 text-primary" aria-hidden="true" />Governance</h2>
            <dl className="mt-4 space-y-3 text-sm">
              {GOVERNANCE.map(([t, d]) => <div key={t}><dt className="font-semibold text-slate-900">{t}</dt><dd className="mt-0.5 text-slate-700">{d}</dd></div>)}
            </dl>
          </section>
          <section aria-labelledby="dp-title" className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 id="dp-title" className="flex items-center gap-2 text-lg font-bold text-slate-900"><Lock className="h-5 w-5 text-primary" aria-hidden="true" />How we protect your data</h2>
            <ul className="mt-4 space-y-2 text-sm text-slate-700">{PROTECTION.map((p) => <li key={p} className="flex gap-2"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" aria-hidden="true" />{p}</li>)}</ul>
            <Link to="/privacy" className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">Read the privacy notice <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
          </section>
        </div>

        <section aria-labelledby="about-contact-title">
          <SectionHeading id="about-contact-title" eyebrow="Contact" title="Get in touch" action={<Link to="/help#contact" className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">All contacts <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>} />
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {HELPDESK.map((h) => {
              const Icon = { hotline: Phone, email: Mail, mfi: Building2, office: MapPin }[h.id] ?? Phone;
              return (
                <li key={h.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                  <Icon className="h-5 w-5 text-teal-700" aria-hidden="true" />
                  <p className="mt-2 text-xs text-slate-500">{h.label}</p>
                  {h.href ? <a href={h.href} className="mt-0.5 block break-words text-sm font-semibold text-primary hover:underline">{h.value}</a> : <p className="mt-0.5 text-sm font-medium text-slate-800">{h.value}</p>}
                  <p className="mt-2 flex items-center gap-1 text-[11px] text-slate-500"><Clock className="h-3 w-3" aria-hidden="true" />{h.hours}</p>
                </li>
              );
            })}
          </ul>
        </section>
      </PageBody>
    </>
  );
}
