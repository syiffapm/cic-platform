import clsx from 'clsx';
import { Link } from 'react-router-dom';
import { ArrowRight, Building2, CalendarClock, Check, ChevronDown, Download, FileCheck2, KeyRound, Lock, Mail, Scale, ShieldCheck, Terminal, Timer } from 'lucide-react';
import PageHero, { PageBody, SectionHeading } from '../../components/PageHero';
import { ENDPOINTS, OBLIGATIONS, ONBOARDING, SANDBOX_BASE, SLA, SPEC_URL, TARIFF, TARIFF_NOTES } from '../../data/developers';
import ApiConsole from './ApiConsole';

const ICONS = { CalendarClock, Timer, FileCheck2, Scale };
const METHOD_TONE = { GET: 'bg-teal-100 text-teal-900', POST: 'bg-primary-100 text-primary-900' };
const SECTIONS = [['obligations', 'Obligations'], ['api', 'API reference'], ['console', 'Try it'], ['sandbox', 'Sandbox'], ['tariff', 'Tariff'], ['sla', 'Service levels']];

function Code({ title, children }) {
  return (
    <div className="min-w-0">
      <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">{title}</p>
      <pre className="max-h-72 overflow-auto rounded-lg bg-slate-950 p-3 font-mono text-[11.5px] leading-relaxed text-slate-100">{children}</pre>
    </div>
  );
}

function DownloadSpec({ light = false }) {
  return (
    <a href={SPEC_URL} download="cic-openapi.json" className={clsx('inline-flex h-11 items-center gap-2 rounded-lg px-5 text-sm font-semibold', light ? 'bg-warm text-slate-900 hover:brightness-95' : 'bg-primary text-white hover:bg-primary-700')}>
      <Download className="h-4 w-4" aria-hidden="true" /> Download OpenAPI spec (JSON)
    </a>
  );
}

/** PUB-2 — reporting obligations, API reference, sandbox console, onboarding, tariff and SLA for licensed institutions. */
export default function DevelopersPage() {
  return (
    <>
      <PageHero
        title="For institutions & developers"
        subtitle="Everything a licensed microfinance institution and its IT team need to report to CIC and run credit checks through the API."
        breadcrumbs={[{ label: 'For institutions & developers' }]}
      >
        <div className="flex flex-wrap gap-3">
          <DownloadSpec light />
          <a href="#console" className="inline-flex h-11 items-center gap-2 rounded-lg border border-white/30 bg-white/5 px-5 text-sm font-semibold text-white hover:bg-white/10">
            <Terminal className="h-4 w-4" aria-hidden="true" /> Try the API
          </a>
        </div>
        <p className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-xs text-primary-100">
          <span className="inline-flex items-center gap-1.5"><KeyRound className="h-3.5 w-3.5 text-warm" aria-hidden="true" /> OAuth 2.0 client credentials</span>
          <span className="inline-flex items-center gap-1.5"><Lock className="h-3.5 w-3.5 text-warm" aria-hidden="true" /> Mutual TLS on every call</span>
          <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5 text-warm" aria-hidden="true" /> Purpose code + consent on every request</span>
        </p>
      </PageHero>

      <nav aria-label="On this page" className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur lg:top-[53px]">
        <ul className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 sm:px-6 lg:px-8">
          {SECTIONS.map(([id, label]) => (
            <li key={id}><a href={`#${id}`} className="block whitespace-nowrap px-3 py-3 text-xs font-medium text-slate-600 hover:text-primary">{label}</a></li>
          ))}
        </ul>
      </nav>

      <PageBody className="space-y-16">
        <section aria-labelledby="licence-cta-title" className="-mb-8 flex flex-col gap-4 rounded-xl border border-warm/60 bg-amber-50 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex gap-3">
            <Building2 className="mt-0.5 h-6 w-6 shrink-0 text-primary" aria-hidden="true" />
            <div>
              <h2 id="licence-cta-title" className="text-sm font-semibold text-slate-900">Not licensed yet?</h2>
              <p className="mt-0.5 text-xs text-slate-700">Apply to the Central Bank for a microfinance licence online. Once it is issued, your administrator is invited to the MFI Member Portal and you can start reporting here.</p>
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <Link to="/licensing" className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-700">Apply for an MFI licence <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
            <Link to="/licensing/track" className="inline-flex h-10 items-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50">Track an application</Link>
          </div>
        </section>
        <section id="obligations" aria-labelledby="obl-title" className="scroll-mt-28">
          <SectionHeading id="obl-title" eyebrow="What the law requires" title="Your reporting obligations" subtitle="These apply to every licensed MFI, whether you report through the API or the MFI portal." />
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {OBLIGATIONS.map((o) => {
              const Icon = ICONS[o.icon];
              return (
                <li key={o.title} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                  <span className="inline-flex rounded-lg bg-primary-50 p-2.5 text-primary"><Icon className="h-5 w-5" aria-hidden="true" /></span>
                  <h3 className="mt-3 text-sm font-semibold text-slate-900">{o.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">{o.text}</p>
                </li>
              );
            })}
          </ul>
        </section>

        <section id="api" aria-labelledby="api-title" className="scroll-mt-28">
          <SectionHeading id="api-title" eyebrow="API v1" title="API reference" subtitle="Five endpoints, JSON over HTTPS. Every request carries purpose_code and consent_reference; every response carries X-RateLimit-* headers." action={<DownloadSpec />} />
          <div className="mb-4 grid gap-3 rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-600 shadow-sm md:grid-cols-3">
            <p><span className="font-semibold text-slate-800">Authentication.</span> Get a token from the OAuth 2.0 token endpoint with the client-credentials grant, then send it as <code className="rounded bg-slate-100 px-1">Authorization: Bearer …</code>.</p>
            <p><span className="font-semibold text-slate-800">Mutual TLS.</span> Connect with the client certificate CIC issued to you. Tokens only work with the certificate they were issued for.</p>
            <p><span className="font-semibold text-slate-800">Errors.</span> Every error returns <code className="rounded bg-slate-100 px-1">{'{ error: { code, message, details, request_id } }'}</code>. Quote the request_id when you contact us.</p>
          </div>
          <ul className="space-y-3">
            {ENDPOINTS.map((e, i) => (
              <li key={e.id}>
                <details className="group rounded-xl border border-slate-200 bg-white shadow-sm" open={i === 0}>
                  <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-1 p-4">
                    <span className={clsx('rounded px-1.5 py-0.5 font-mono text-[11px] font-bold', METHOD_TONE[e.method])}>{e.method}</span>
                    <code className="break-all font-mono text-sm font-semibold text-slate-900">{e.path}</code>
                    <span className="text-sm text-slate-600">{e.title}</span>
                    <ChevronDown className="ml-auto h-4 w-4 text-slate-400 transition group-open:rotate-180" aria-hidden="true" />
                  </summary>
                  <div className="border-t border-slate-100 p-4">
                    <p className="text-sm text-slate-600">{e.summary} <span className="text-xs text-slate-500">Scope: <code>{e.scope}</code></span></p>
                    <div className="mt-3 grid gap-4 lg:grid-cols-2">
                      <Code title={e.method === 'POST' ? 'Request' : 'Request (path and query)'}>{e.method === 'POST' ? `${e.method} ${e.path}\n\n${JSON.stringify(e.request, null, 2)}` : `GET ${e.query}`}</Code>
                      <Code title={`Response ${e.status}`}>{JSON.stringify(e.response, null, 2)}</Code>
                    </div>
                  </div>
                </details>
              </li>
            ))}
          </ul>
        </section>

        <section id="console" aria-labelledby="console-title" className="scroll-mt-28">
          <SectionHeading id="console-title" eyebrow="Try it" title="Try the API in the sandbox" subtitle="Choose an endpoint, edit the sample request and send it. This console runs in your browser with synthetic borrowers — no real data, no charge." />
          <ApiConsole />
        </section>

        <section id="sandbox" aria-labelledby="sbx-title" className="scroll-mt-28">
          <SectionHeading id="sbx-title" eyebrow="Onboarding" title="From sandbox to production in 5 steps" subtitle={`Sandbox base URL: ${SANDBOX_BASE}`} />
          <ol className="grid gap-4 md:grid-cols-5">
            {ONBOARDING.map((s, i) => (
              <li key={s.title} className="relative rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-sm font-bold text-white">{i + 1}</span>
                <h3 className="mt-3 text-sm font-semibold text-slate-900">{s.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{s.text}</p>
              </li>
            ))}
          </ol>
          <p className="mt-4 flex flex-wrap items-center gap-2 text-sm text-slate-600">
            <Mail className="h-4 w-4 text-primary" aria-hidden="true" /> Start here:
            <a href="mailto:api-support@cic.cbm.gov.mm?subject=Sandbox%20access%20request" className="font-semibold text-primary underline">api-support@cic.cbm.gov.mm</a>
            <span className="text-slate-500">· MFI support desk +95 1 9 380 544 (Mon–Fri 8:30–17:30)</span>
          </p>
        </section>

        <section id="tariff" aria-labelledby="tariff-title" className="scroll-mt-28">
          <SectionHeading id="tariff-title" eyebrow="Pricing" title="Tariff: pay per check" subtitle="You pay only for credit reports. Reporting your data is free." />
          <ul className="grid gap-4 md:grid-cols-3">
            {TARIFF.map((t, i) => (
              <li key={t.name} className={clsx('flex flex-col rounded-xl border bg-white p-6 shadow-sm', i === 1 ? 'border-primary-300 ring-1 ring-primary-200' : 'border-slate-200')}>
                <h3 className="text-sm font-semibold text-slate-900">{t.name}</h3>
                <p className="mt-2"><span className="text-3xl font-bold tracking-tight text-primary">{t.price}</span> <span className="text-xs text-slate-500">{t.unit}</span></p>
                <ul className="mt-4 space-y-2 text-xs text-slate-600">
                  {t.items.map((x) => <li key={x} className="flex gap-2"><Check className="h-4 w-4 shrink-0 text-teal-700" aria-hidden="true" />{x}</li>)}
                </ul>
              </li>
            ))}
          </ul>
          <ul className="mt-4 space-y-1.5 text-xs text-slate-600">
            {TARIFF_NOTES.map((n) => <li key={n} className="flex gap-2"><span aria-hidden="true" className="text-warm">●</span>{n}</li>)}
          </ul>
        </section>

        <section id="sla" aria-labelledby="sla-title" className="scroll-mt-28">
          <SectionHeading id="sla-title" eyebrow="Commitments" title="Service levels" subtitle="What CIC commits to for the production API." />
          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {SLA.map((s) => (
              <div key={s.label} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <dt className="text-xs font-medium text-slate-600">{s.label}</dt>
                <dd className="mt-1 text-2xl font-bold tracking-tight text-primary">{s.value}</dd>
                <dd className="mt-1 text-[11px] text-slate-500">{s.note}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-8 flex flex-col items-start gap-3 rounded-2xl bg-primary p-6 text-white sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-base font-semibold">Ready to integrate?</p>
              <p className="text-xs text-primary-100">Download the OpenAPI 3.0 specification and generate a client in your language.</p>
            </div>
            <DownloadSpec light />
          </div>
        </section>
      </PageBody>
    </>
  );
}
