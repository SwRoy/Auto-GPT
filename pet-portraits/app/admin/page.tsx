import { notFound } from 'next/navigation';
import { SKUS, formatUsd, getSku } from '@/lib/catalog';
import { config, integrationStatus } from '@/lib/config';
import { contribution, searchCac } from '@/lib/economics';
import { listOrders } from '@/lib/orders';
import { listPartners } from '@/lib/partners';

export const dynamic = 'force-dynamic';

export default async function Admin({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const token = (await searchParams).token ?? '';
  const allowed = config.adminToken ? token === config.adminToken : process.env.NODE_ENV !== 'production';
  if (!allowed) notFound();

  const status = integrationStatus();
  const orders = (await listOrders()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const paid = orders.filter((o) => o.status !== 'pending');
  const byPartner = new Map<string, { orders: number; revenue: number; contribution: number }>();
  for (const o of paid) {
    const k = o.partnerCode ?? 'direct';
    const v = byPartner.get(k) ?? { orders: 0, revenue: 0, contribution: 0 };
    v.orders++; v.revenue += o.priceCents; v.contribution += o.expectedContributionCents;
    byPartner.set(k, v);
  }
  const cac = { google: searchCac(3.08, 0.0383) * 100, meta: 4479 };

  return (
    <>
      <h1>Operations</h1>
      <h2>Integrations</h2>
      <div className="scroll"><table><tbody>
        {Object.entries(status).map(([k, v]) => <tr key={k}><td>{k}</td><td><span className={String(v).startsWith('live') || v === 'set' ? 'ok' : 'warn'}>{String(v)}</span></td></tr>)}
      </tbody></table></div>

      <h2>Unit economics, first order</h2>
      <div className="scroll"><table>
        <thead><tr><th>SKU</th><th className="n">Price</th><th className="n">Contribution</th><th className="n">Margin</th><th className="n">Via partner</th><th className="n">After Meta CAC</th><th className="n">After Google CAC</th></tr></thead>
        <tbody>{SKUS.map((s) => {
          const c = contribution(s); const p = contribution(s, { discountPct: 0.1, commissionPct: 0.15 });
          const cell = (v: number) => <td className={`n ${v < 0 ? 'warn' : ''}`}>{formatUsd(Math.round(v))}</td>;
          return <tr key={s.id}><td>{s.name}</td><td className="n">{formatUsd(s.priceCents)}</td>{cell(c.contributionCents)}<td className="n">{(c.margin * 100).toFixed(1)}%</td>{s.line === 'b2b' ? <td className="n muted">prepaid</td> : cell(p.contributionCents)}{cell(c.contributionCents - cac.meta)}{cell(c.contributionCents - cac.google)}</tr>;
        })}</tbody>
      </table></div>
      <p className="muted">Partner column assumes 10% off and 15% commission. CAC: Meta $44.79 benchmark; Google ${(cac.google / 100).toFixed(2)} at $3.08 CPC and 3.83% conversion.</p>

      <h2>Channel attribution</h2>
      <div className="scroll"><table>
        <thead><tr><th>Source</th><th className="n">Orders</th><th className="n">Revenue</th><th className="n">Contribution</th></tr></thead>
        <tbody>{[...byPartner].map(([k, v]) => <tr key={k}><td>{k}</td><td className="n">{v.orders}</td><td className="n">{formatUsd(v.revenue)}</td><td className="n">{formatUsd(v.contribution)}</td></tr>)}</tbody>
      </table></div>

      <h2>Partners</h2>
      <ul>{listPartners().map((p) => <li key={p.code}>{p.name} ({p.kind}), code {p.code}: <a href={`/partners/${p.code}/card`}>printable card</a></li>)}</ul>

      <h2>Orders ({orders.length})</h2>
      <div className="scroll"><table>
        <thead><tr><th>When</th><th>SKU</th><th>Status</th><th>Source</th><th className="n">Price</th><th>Fulfillment</th></tr></thead>
        <tbody>{orders.slice(0, 100).map((o) => <tr key={o.id}><td>{o.createdAt.slice(0, 16).replace('T', ' ')}</td><td>{getSku(o.skuId).name}{o.mock ? ' (test)' : ''}</td><td>{o.status}</td><td>{o.partnerCode ?? 'direct'}</td><td className="n">{formatUsd(o.priceCents)}</td><td>{o.fulfillment?.note ?? ''}</td></tr>)}</tbody>
      </table></div>
    </>
  );
}
