import { Link } from 'react-router-dom';
import { ArrowRight, Paperclip } from 'lucide-react';
import { Badge } from '@/components/ui';
import { publicServices } from '@/data/services';
import { useStore } from '@/context/StoreContext';
import { useI18n } from '@/i18n/I18nContext';
import { formatDate } from '@/lib/format';
import ServiceIcon from '../../components/ServiceIcon';
import { SectionHeading } from '../../components/PageHero';

/** Block 3 — service catalogue cards (from the Admin A3 catalogue). */
export function ServiceCatalogue() {
  const { bi } = useI18n();
  const services = publicServices().slice(0, 8);
  return (
    <section aria-labelledby="svc-title" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <SectionHeading
        id="svc-title"
        eyebrow="What we do"
        title="Our services"
        subtitle="Check your own credit record, fix mistakes, verify a lender or a report, and learn to borrow safely."
      />
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {services.map((s) => (
          <li key={s.id}>
            <Link to={`/services/${s.slug}`} className="group flex h-full flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-primary-200 hover:shadow-md">
              <div className="flex items-center justify-between">
                <span className="rounded-lg bg-primary-50 p-2.5 text-primary group-hover:bg-primary group-hover:text-white"><ServiceIcon name={s.icon} /></span>
                <span className="text-[11px] font-medium text-slate-500">{s.audience}</span>
              </div>
              <h3 className="mt-4 text-sm font-semibold text-slate-900">{bi(s.title)}</h3>
              <p className="mt-1.5 flex-1 text-xs leading-relaxed text-slate-600">{s.summary}</p>
              <p className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-[11px]">
                <span className="font-medium text-teal-700">{s.fee}</span>
                <ArrowRight className="h-4 w-4 text-slate-300 group-hover:text-primary" aria-hidden="true" />
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Block 5 — 3 newest public notices, read only via announcementsFor('public'). */
export function LatestAnnouncements() {
  const { announcementsFor } = useStore();
  const { bi } = useI18n();
  const latest = [...announcementsFor('public')].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)).slice(0, 3);
  return (
    <section aria-labelledby="ann-title" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <SectionHeading
        id="ann-title"
        eyebrow="Latest"
        title="Announcements"
        action={<Link to="/announcements" className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">All announcements <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>}
      />
      <ul className="grid gap-4 md:grid-cols-3">
        {latest.map((a) => (
          <li key={a.id}>
            <Link to={`/announcements/${a.id}`} className="flex h-full flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-sm hover:border-primary-200 hover:shadow-md">
              <div className="flex items-center gap-2">
                <Badge tone="navy">{a.category}</Badge>
                <time dateTime={a.publishedAt} className="text-[11px] text-slate-500">{formatDate(a.publishedAt)}</time>
              </div>
              <h3 className="mt-3 text-sm font-semibold leading-snug text-slate-900">{bi(a.title)}</h3>
              <p className="mt-2 line-clamp-3 flex-1 text-xs leading-relaxed text-slate-600">{bi(a.body)}</p>
              {a.attachment && <p className="mt-3 flex items-center gap-1 text-[11px] text-slate-500"><Paperclip className="h-3 w-3" aria-hidden="true" />{a.attachment}</p>}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
