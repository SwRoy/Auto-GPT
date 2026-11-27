import { notFound } from 'next/navigation';
import { SKUS, formatUsd, getSku } from '@/lib/catalog';
import { integrationStatus } from '@/lib/config';
import { contribution, searchCac } from '@/lib/economics';
import { listOrders } from '@/lib/orders';
import { listPartners } from '@/lib/partners';
import { isAdmin } from '@/lib/adminAuth';
import { batchStats } from '@/lib/prepaid';
import { payoutLines, yearTotals } from '@/lib/payouts';

export const dynamic = 'force-dynamic';

export default async function Admin({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const token = (await searchParams).token ?? '';
  if (!isAdmin(token)) notFound();
  const tq = `token=${encodeURIComponent(token)}`;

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
  const batches = await batchStats();
  const payouts = payoutLines(orders);
  const years = yearTotals(payouts);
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

      <h2>Clinic prepaid codes</h2>
      <div className="scroll"><table>
        <thead><tr><th>Created</th><th>Partner</th><th className="n">Redeemed</th><th className="n">Prepaid value</th><th></th></tr></thead>
        <tbody>{batches.map((b) => <tr key={b.id}><td>{b.createdAt.slice(0, 10)}</td><td>{b.partnerCode}</td><td className="n">{b.used} / {b.count}</td><td className="n">{formatUsd(b.count * b.unitPriceCents)}</td><td><a href={`/admin/codes/${b.id}?${tq}`}>print sheet</a></td></tr>)}</tbody>
      </table></div>
      <form method="post" action="/api/admin/codes" className="card" style={{ marginTop: 12 }}>
        <input type="hidden" name="token" value={token} />
        <label htmlFor="partner">New code pack for</label>
        <select id="partner" name="partner">{listPartners().filter((p) => p.kind === 'clinic' || p.kind === 'aftercare').map((p) => <option key={p.code} value={p.code}>{p.name}</option>)}</select>
        <label htmlFor="count">Number of codes</label>
        <input id="count" name="count" type="text" inputMode="numeric" defaultValue="25" />
        <p><button className="btn" type="submit">Create pack</button></p>
      </form>

      <h2>Partner payouts</h2>
      <p><a href={`/api/admin/payouts?${tq}`}>Download CSV</a> <span className="muted">Commission on paid, non-test orders. Prepaid codes earn none.</span></p>
      <div className="scroll"><table>
        <thead><tr><th>Month</th><th>Partner</th><th className="n">Orders</th><th className="n">Revenue</th><th className="n">Rate</th><th className="n">Owed</th></tr></thead>
        <tbody>{payouts.map((l) => <tr key={l.partnerCode + l.month}><td>{l.month}</td><td>{l.partnerName}</td><td className="n">{l.orders}</td><td className="n">{formatUsd(l.revenueCents)}</td><td className="n">{(l.commissionPct * 100).toFixed(0)}%</td><td className="n">{formatUsd(l.commissionCents)}</td></tr>)}</tbody>
      </table></div>
      {years.filter((y) => y.needs1099).map((y) => <p key={y.partnerCode + y.year} className="warn">{y.partnerCode} reached {formatUsd(y.commissionCents)} in {y.year}: a 1099 is needed.</p>)}

      <h2>Orders ({orders.length})</h2>
      <div className="scroll"><table>
        <thead><tr><th>When</th><th>SKU</th><th>Status</th><th>Source</th><th className="n">Price</th><th>Fulfillment</th></tr></thead>
        <tbody>{orders.slice(0, 100).map((o) => <tr key={o.id}><td>{o.createdAt.slice(0, 16).replace('T', ' ')}</td><td>{getSku(o.skuId).name}{o.mock ? ' (test)' : ''}{o.prepaidCode ? ` · ${o.prepaidCode}` : ''}</td><td>{o.status}</td><td>{o.partnerCode ?? 'direct'}</td><td className="n">{formatUsd(o.priceCents)}</td><td>{o.fulfillment?.note ?? ''}</td></tr>)}</tbody>
      </table></div>
    </>
  );
}
