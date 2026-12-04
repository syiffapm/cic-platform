import clsx from 'clsx';
import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, Ban, Bot, Building2, Gavel, Headphones, Info, ListOrdered, Mail, MessageSquareWarning, Phone, Send, ShieldCheck, UserRound, Wallet } from 'lucide-react';
import { Card, CardBody, CardHeader, EmptyState, PageHeader } from '@/components/ui';
import { formatDate } from '@/lib/format';
import { AuditFootnote } from '../../components/Common';
import { useBorrower, useBorrowerAudit, usePersistentState } from '../../lib/borrower';
import { MAX_ACTIVE_LOANS, MAX_REPAYMENT_SHARE, QUESTIONS, indebtedness, matchQuestion, mmk, repaymentOrder, shareOfIncome, useAdvisorFile } from '../../lib/advisor';

const reduced = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return true; } };

const GUARDRAILS = [
  { icon: Ban, text: 'Never suggests taking a new loan.' },
  { icon: Building2, text: 'Never recommends a lender.' },
  { icon: Headphones, text: 'A person at the CIC helpdesk is always one tap away.' },
  { icon: ShieldCheck, text: 'Uses only your own credit file. Every session is recorded in CIC’s audit log.' },
];

function AnswerCard({ icon: Icon, title, tone = 'primary', children }) {
  const tones = { primary: 'bg-primary-50 text-primary', amber: 'bg-amber-50 text-amber-800', red: 'bg-red-50 text-red-700', teal: 'bg-teal-50 text-teal-800' };
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="flex items-center gap-2 text-sm font-semibold text-slate-900">
        <span className={clsx('rounded-lg p-1.5', tones[tone])}><Icon className="h-4 w-4" aria-hidden="true" /></span>{title}
      </p>
      <div className="mt-2 space-y-2 text-sm leading-relaxed text-slate-700">{children}</div>
    </div>
  );
}

/** Plain reason for a loan's place in the repayment order. */
function reasonFor(l, order) {
  if (l.dpd > 0) return 'Late — bring this up to date first. Late payments hurt your grade most and may add fees.';
  const onTime = order.filter((x) => x.dpd === 0);
  const top = Math.max(...onTime.map((x) => x.rate));
  const sameRate = onTime.filter((x) => x.rate === l.rate);
  if (l.rate === top) {
    if (sameRate.length > 1 && sameRate[0] !== l) return `Also the highest rate (${l.rate}%), but a larger balance — it comes after the smaller one.`;
    return sameRate.length > 1
      ? `Highest interest rate (${l.rate}%) and the smallest balance at that rate — you can close it soonest and free up its instalment.`
      : `Highest interest rate (${l.rate}%) — paying it early saves you the most.`;
  }
  return `Lower interest (${l.rate}%) — keep paying the normal instalment.`;
}

function ShareBar({ share }) {
  const tone = share > MAX_REPAYMENT_SHARE ? 'bg-red-500' : share > 30 ? 'bg-amber-500' : 'bg-emerald-500';
  return (
    <div>
      <div className="relative h-3 overflow-hidden rounded-full bg-slate-100" role="img" aria-label={`Repayments are ${share}% of your income. The safe limit is ${MAX_REPAYMENT_SHARE}%.`}>
        <div className={clsx('h-full rounded-full', tone)} style={{ width: `${Math.min(100, share)}%` }} />
        <span className="absolute inset-y-0 w-0.5 bg-slate-900" style={{ left: `${MAX_REPAYMENT_SHARE}%` }} aria-hidden="true" />
      </div>
      <p className="mt-1 flex justify-between text-[11px] text-slate-500"><span>0%</span><span>Safe limit {MAX_REPAYMENT_SHARE}%</span><span>100%</span></p>
    </div>
  );
}

function IncomeForm({ suggested, onSave }) {
  const id = useId();
  const [v, setV] = useState('');
  const submit = (e) => { e.preventDefault(); const n = Number(String(v).replace(/[^\d]/g, '')); if (n > 0) onSave(n); };
  return (
    <form onSubmit={submit} className="space-y-2 rounded-lg bg-slate-50 p-3">
      <label htmlFor={id} className="block text-xs font-semibold text-slate-700">Your household income per month (MMK)</label>
      <div className="flex gap-2">
        <input id={id} inputMode="numeric" value={v} onChange={(e) => setV(e.target.value)} placeholder="e.g. 800,000" className="h-10 min-w-0 flex-1 rounded-lg border border-slate-300 px-3 text-sm focus:border-primary-400" />
        <button type="submit" className="h-10 shrink-0 rounded-lg bg-primary px-4 text-sm font-medium text-white hover:bg-primary-700">Use this</button>
      </div>
      {suggested && <button type="button" onClick={() => onSave(suggested)} className="min-h-[24px] text-xs font-medium text-primary underline">Use {mmk(suggested)} from your last loan application</button>}
      <p className="text-[11px] text-slate-500">Stays on this device only. It is not sent to lenders or added to your credit file.</p>
    </form>
  );
}

function HelpdeskCard() {
  return (
    <AnswerCard icon={Headphones} title="Talk to a person at CIC" tone="teal">
      <p>Our helpdesk staff can go through your loans with you, free of charge.</p>
      <ul className="space-y-1.5">
        <li><a href="tel:1800242242" className="inline-flex items-center gap-2 font-semibold text-primary underline"><Phone className="h-4 w-4" aria-hidden="true" />1800 242 242</a> <span className="text-xs text-slate-500">· free call, Mon–Fri 9:00–17:00</span></li>
        <li><a href="mailto:helpdesk@cic.cbm.gov.mm" className="inline-flex items-center gap-2 font-semibold text-primary underline"><Mail className="h-4 w-4" aria-hidden="true" />helpdesk@cic.cbm.gov.mm</a> <span className="text-xs text-slate-500">· reply within 2 working days</span></li>
      </ul>
      <Link to="/help#contact" className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">All ways to contact us <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" /></Link>
    </AnswerCard>
  );
}

/** Builds the answer for a topic from the borrower's own file — rule-based and deterministic. */
function Answer({ topic, data, income, setIncome }) {
  const { active, monthlyTotal, declaredIncome } = data;
  const state = indebtedness(active, monthlyTotal, income);

  if (topic === 'repayments') {
    const share = shareOfIncome(monthlyTotal, income);
    return (
      <AnswerCard icon={Wallet} title={`About ${mmk(monthlyTotal)} a month`}>
        <ul className="divide-y divide-slate-100 rounded-lg border border-slate-100">
          {active.map((l) => (
            <li key={l.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs">
              <span><span className="font-medium text-slate-800">{l.lender}</span> · {l.product}</span>
              <span className="font-semibold tabular-nums">{l.monthly ? mmk(l.monthly) : 'One payment at the end'}</span>
            </li>
          ))}
        </ul>
        {share == null ? (
          <>
            <p>To tell you whether this is affordable, I need your monthly household income.</p>
            <IncomeForm suggested={declaredIncome} onSave={setIncome} />
          </>
        ) : (
          <>
            <p>That is <strong>{share}%</strong> of your income of {mmk(income)}.</p>
            <ShareBar share={share} />
            <p className={clsx('rounded-lg p-2.5 text-xs', share > MAX_REPAYMENT_SHARE ? 'bg-red-50 text-red-800' : share > 30 ? 'bg-amber-50 text-amber-900' : 'bg-emerald-50 text-emerald-900')}>
              {share > MAX_REPAYMENT_SHARE
                ? `This is above the ${MAX_REPAYMENT_SHARE}% safe limit. Lenders treat you as over-indebted. Talk to your lenders early about a repayment plan — before a payment is missed.`
                : share > 30
                  ? 'This is manageable but tight. Keep some money aside each month for emergencies so one bad month does not make you late.'
                  : 'This is within a comfortable range. Keep paying on time to protect your grade.'}
            </p>
            <button type="button" onClick={() => setIncome(null)} className="min-h-[24px] text-xs font-medium text-primary underline">Change my income</button>
          </>
        )}
        <p className="text-[11px] text-slate-500">Estimated from each loan’s amount, interest rate and term. Your lender’s repayment schedule shows the exact amount.</p>
      </AnswerCard>
    );
  }

  if (topic === 'order') {
    const order = repaymentOrder(active);
    return (
      <AnswerCard icon={ListOrdered} title="Which loan to repay first">
        <p>Always pay at least the instalment on <strong>every</strong> loan. If you have extra money, put it here, in this order:</p>
        <ol className="space-y-2">
          {order.map((l, i) => (
            <li key={l.id} className={clsx('flex gap-3 rounded-lg border p-2.5', i === 0 ? 'border-primary-200 bg-primary-50/50' : 'border-slate-100')}>
              <span className={clsx('flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold', i === 0 ? 'bg-primary text-white' : 'bg-slate-100 text-slate-700')}>{i + 1}</span>
              <div className="min-w-0 text-xs">
                <p className="font-semibold text-slate-900">{l.lender} · {l.product}</p>
                <p className="text-slate-600">{mmk(l.balance)} left · {l.rate}% a year{l.dpd > 0 ? ` · ${l.dpd} days late` : ''}</p>
                <p className="mt-0.5 text-slate-700">
                  {reasonFor(l, order)}
                </p>
              </div>
            </li>
          ))}
        </ol>
        <p className="text-xs text-slate-600">If you cannot pay an instalment, tell the lender <em>before</em> the due date and ask for a new schedule.</p>
      </AnswerCard>
    );
  }

  if (topic === 'fourth') {
    const nextCount = state.count + 1;
    return (
      <AnswerCard icon={AlertTriangle} title="What another loan would mean for you" tone="amber">
        <p>
          You have <strong>{state.count} active loan{state.count === 1 ? '' : 's'}</strong>. Under CIC’s rule, a person with {MAX_ACTIVE_LOANS} or more active loans,
          or repayments above {MAX_REPAYMENT_SHARE}% of income, counts as <strong>over-indebted</strong>.
          {state.tooManyLoans ? ' You already meet this rule.' : nextCount >= MAX_ACTIVE_LOANS ? ` One more loan would make it ${nextCount} — you would meet this rule.` : ''}
        </p>
        <ul className="list-disc space-y-1 pl-5 text-xs">
          <li>Every lender who checks your report sees a <strong>limit breach</strong> warning; most will refuse.</li>
          <li>Each application leaves a credit check on your file. Many checks in 6 months lower your grade.</li>
          <li>One more instalment each month makes a missed payment more likely — late payments stay on your report for 24 months.</li>
        </ul>
        <p className="text-xs font-medium text-slate-800">Better first steps:</p>
        <ul className="list-disc space-y-1 pl-5 text-xs">
          <li>Ask your current lender about a new repayment schedule if money is short.</li>
          <li>Look at which loan to repay first to free up money sooner.</li>
          <li>Talk it through with the CIC helpdesk — free and confidential.</li>
        </ul>
      </AnswerCard>
    );
  }

  if (topic === 'collection') {
    const lenders = [...new Map(active.map((l) => [l.mfiId, l.lender])).entries()];
    return (
      <AnswerCard icon={MessageSquareWarning} title="If a lender treats you unfairly" tone="red">
        <p>Lenders must treat you with respect. They may not threaten you, insult you, use force, come at night, or tell your family, neighbours or employer about your debt.</p>
        <p className="text-xs font-medium text-slate-800">Make a complaint to CIC — it is free and CIC follows it up with the lender:</p>
        <div className="flex flex-wrap gap-2">
          {lenders.map(([id, name]) => (
            <Link key={id} to={`/help/grievance?mfi=${id}`} className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-slate-300 px-2.5 text-xs font-medium text-slate-700 hover:border-primary-300 hover:text-primary">Complain about {name}</Link>
          ))}
          <Link to="/help/grievance" className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-slate-300 px-2.5 text-xs font-medium text-slate-700 hover:border-primary-300 hover:text-primary">Other lender or unlicensed lender</Link>
        </div>
        <p className="text-xs">If your credit report shows something wrong, <Link to="/borrower/disputes/new" className="inline-flex items-center gap-1 font-semibold text-primary underline"><Gavel className="h-3.5 w-3.5" aria-hidden="true" />file a dispute</Link> — it is free.</p>
        <p className="text-xs text-slate-600">If you are in danger, call the police on <a href="tel:199" className="font-semibold underline">199</a>.</p>
      </AnswerCard>
    );
  }

  if (topic === 'human') return <HelpdeskCard />;

  return (
    <AnswerCard icon={Info} title="I can help with these topics">
      <p>I only answer questions about your own loans: monthly repayments, which loan to repay first, what another loan would mean, and complaints about lenders. For anything else, a person at the helpdesk can help.</p>
    </AnswerCard>
  );
}

function Bubble({ from, children }) {
  const me = from === 'me';
  return (
    <li className={clsx('flex gap-2.5', me && 'flex-row-reverse')}>
      <span className={clsx('flex h-8 w-8 shrink-0 items-center justify-center rounded-full', me ? 'bg-slate-200 text-slate-700' : 'bg-primary text-white')} aria-hidden="true">
        {me ? <UserRound className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
      </span>
      <div className={clsx('min-w-0 max-w-[92%] sm:max-w-[85%]', me && 'rounded-2xl rounded-tr-sm bg-primary px-3.5 py-2 text-sm text-white')}>
        <span className="sr-only">{me ? 'You said: ' : 'Advisor: '}</span>{children}
      </div>
    </li>
  );
}

/** PUB-3 — rule-based financial advisor inside Borrower Self-Service. Reads only the signed-in citizen's own file. */
export default function AdvisorPage() {
  const user = useBorrower();
  const audit = useBorrowerAudit();
  const data = useAdvisorFile();
  const [income, setIncome] = usePersistentState(`advisorIncome.${user?.borrowerId ?? 'anon'}`, null);
  const [messages, setMessages] = useState([]);
  const [typing, setTyping] = useState(false);
  const [text, setText] = useState('');
  const logged = useRef(false);
  const endRef = useRef(null);
  const timer = useRef(0);
  const inputId = useId();

  useEffect(() => {
    if (logged.current || !user) return;
    logged.current = true;
    audit('ADVISOR_SESSION', user.borrowerId, { purpose: 'Rule-based financial guidance on own credit file', outcome: 'Started' });
  }, [audit, user]);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => { if (messages.length) endRef.current?.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'nearest' }); }, [messages, typing]);

  const ask = (topic, label) => {
    if (typing) return;
    setMessages((m) => [...m, { id: m.length, from: 'me', label }]);
    setTyping(true);
    audit('ADVISOR_QUESTION', user?.borrowerId, { purpose: `Advisor topic: ${topic ?? 'unrecognised'}` });
    timer.current = setTimeout(() => {
      setMessages((m) => [...m, { id: m.length, from: 'advisor', topic }]);
      setTyping(false);
    }, reduced() ? 150 : 700 + Math.round(Math.random() * 400));
  };

  const submit = (e) => {
    e.preventDefault();
    const q = text.trim();
    if (!q) return;
    setText('');
    ask(matchQuestion(q), q);
  };

  if (!data.file) {
    return (
      <div>
        <PageHeader title="Money advisor" subtitle="Help with your own loans, based on your credit file." />
        <EmptyState icon={Bot} title="No credit file found" description="We could not find loans linked to your identity, so there is nothing to advise on. If you think this is wrong, call the helpdesk on 1800 242 242." />
      </div>
    );
  }

  const state = indebtedness(data.active, data.monthlyTotal, income);

  return (
    <div>
      <PageHeader
        eyebrow="Help & rights"
        title="Money advisor"
        subtitle="Plain answers about your own loans, worked out from your credit file. It does not use outside AI and never shares what you type."
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Card className="flex min-w-0 flex-col">
          <CardHeader title="Ask about your loans" subtitle={`Based on your credit file · data up to ${formatDate(data.dataAsOf)}`} icon={Bot} />
          <CardBody className="flex-1">
            <ol className="space-y-4" role="log" aria-live="polite" aria-label="Conversation with the money advisor">
              <Bubble from="advisor">
                <div className="rounded-2xl rounded-tl-sm bg-slate-100 px-3.5 py-2.5 text-sm text-slate-800">
                  Mingalaba, {user?.name}. You have <strong>{state.count} active loan{state.count === 1 ? '' : 's'}</strong>, about <strong>{mmk(data.monthlyTotal)}</strong> to repay each month.
                  {state.tooManyLoans && <> That is {MAX_ACTIVE_LOANS} or more loans, so lenders already treat you as over-indebted — let’s look at how to make repayments easier.</>}
                  {' '}Choose a question below or type your own.
                </div>
              </Bubble>
              {messages.map((m) => (
                <Bubble key={m.id} from={m.from}>
                  {m.from === 'me' ? m.label : (
                    <div className="space-y-2">
                      <Answer topic={m.topic} data={data} income={income} setIncome={setIncome} />
                      {m.topic !== 'human' && <p className="text-[11px] text-slate-500">Want to talk it through? <button type="button" onClick={() => ask('human', 'I want to talk to a person')} className="font-semibold text-primary underline">Talk to a person</button></p>}
                    </div>
                  )}
                </Bubble>
              ))}
              {typing && (
                <Bubble from="advisor">
                  <div className="inline-flex items-center gap-1 rounded-2xl rounded-tl-sm bg-slate-100 px-3.5 py-3" aria-label="The advisor is typing">
                    {[0, 150, 300].map((d) => <span key={d} className="h-2 w-2 rounded-full bg-slate-400 motion-safe:animate-bounce" style={{ animationDelay: `${d}ms` }} aria-hidden="true" />)}
                  </div>
                </Bubble>
              )}
            </ol>
            <div ref={endRef} />
          </CardBody>
          <div className="border-t border-slate-100 p-4">
            <p className="sr-only" id={`${inputId}-chips`}>Suggested questions</p>
            <div role="group" aria-labelledby={`${inputId}-chips`} className="flex flex-wrap gap-2">
              {QUESTIONS.map((q) => (
                <button key={q.id} type="button" disabled={typing} onClick={() => ask(q.id, q.label)} className="min-h-[32px] rounded-full border border-primary-200 bg-primary-50 px-3 py-1 text-xs font-medium text-primary hover:bg-primary-100 disabled:opacity-50">
                  {q.label}
                </button>
              ))}
            </div>
            <form onSubmit={submit} className="mt-3 flex gap-2">
              <label htmlFor={inputId} className="sr-only">Type your question</label>
              <input id={inputId} value={text} onChange={(e) => setText(e.target.value)} placeholder="Type your question…" className="h-10 min-w-0 flex-1 rounded-lg border border-slate-300 px-3 text-sm focus:border-primary-400" maxLength={300} />
              <button type="submit" disabled={typing || !text.trim()} className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-medium text-white hover:bg-primary-700 disabled:opacity-50"><Send className="h-4 w-4" aria-hidden="true" /> Ask</button>
            </form>
          </div>
        </Card>

        <aside className="space-y-4" aria-label="About the advisor">
          <Card>
            <CardHeader title="Your loans at a glance" icon={Wallet} />
            <CardBody>
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div><dt className="text-[11px] text-slate-500">Active loans</dt><dd className={clsx('text-xl font-bold', state.tooManyLoans ? 'text-red-700' : 'text-slate-900')}>{state.count}</dd></div>
                <div><dt className="text-[11px] text-slate-500">Monthly repayments</dt><dd className="text-xl font-bold text-slate-900">{new Intl.NumberFormat('en-US', { notation: 'compact' }).format(data.monthlyTotal)}<span className="text-xs font-medium text-slate-500"> MMK</span></dd></div>
                <div className="col-span-2"><dt className="text-[11px] text-slate-500">Share of income</dt><dd className="mt-1">{state.share == null ? <span className="text-xs text-slate-500">Not known yet — ask “How much do I repay each month?”</span> : <ShareBar share={state.share} />}</dd></div>
              </dl>
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="How this advisor works" icon={ShieldCheck} />
            <CardBody>
              <ul className="space-y-2.5">
                {GUARDRAILS.map((g) => <li key={g.text} className="flex gap-2.5 text-xs text-slate-700"><g.icon className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" aria-hidden="true" />{g.text}</li>)}
              </ul>
              <p className="mt-3 border-t border-slate-100 pt-3 text-[11px] text-slate-500">Answers follow fixed CIC rules. They are guidance, not a decision by any lender.</p>
            </CardBody>
          </Card>
          <HelpdeskCard />
        </aside>
      </div>

      <AuditFootnote action="Using the money advisor" />
    </div>
  );
}
