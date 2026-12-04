import { Card, CardBody, CardHeader } from '@/components/ui';

/**
 * Chart card for the Government Portal: same layout as the shared ChartCard, with the source line
 * in plain language ("CIC data warehouse"). `source` overrides the source text.
 */
export default function ChartCard({ title, subtitle, action, asOf, source = 'CIC data warehouse', height = 260, children, className }) {
  return (
    <Card className={className}>
      <CardHeader title={title} subtitle={subtitle} action={action} />
      <CardBody>
        <div style={{ height }}>{children}</div>
        {asOf && <p className="mt-2 text-right text-[11px] text-slate-500">Source: {source} · As of {asOf}</p>}
      </CardBody>
    </Card>
  );
}
