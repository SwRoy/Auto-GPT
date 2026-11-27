import { Order } from './orders';
import { findPartner } from './partners';

export interface PayoutLine { partnerCode: string; partnerName: string; month: string; orders: number; revenueCents: number; commissionPct: number; commissionCents: number; }
export interface PartnerYear { partnerCode: string; year: string; commissionCents: number; needs1099: boolean; }

const PAID = new Set(['paid', 'fulfillment-requested', 'needs-manual-fulfillment', 'delivered-digital']);
export const FORM_1099_THRESHOLD_CENTS = 60000; // $600 a year (1099-NEC threshold; confirm the current figure with your accountant)

// Commission owed per partner per calendar month. Prepaid codes and test orders earn no commission.
export function payoutLines(orders: Order[]): PayoutLine[] {
  const map = new Map<string, PayoutLine>();
  for (const o of orders) {
    if (!o.partnerCode || o.mock || o.prepaidCode || !PAID.has(o.status)) continue;
    const p = findPartner(o.partnerCode);
    if (!p || p.commissionPct <= 0) continue;
    const month = o.createdAt.slice(0, 7);
    const key = `${p.code}|${month}`;
    const line = map.get(key) ?? { partnerCode: p.code, partnerName: p.name, month, orders: 0, revenueCents: 0, commissionPct: p.commissionPct, commissionCents: 0 };
    line.orders++;
    line.revenueCents += o.priceCents;
    line.commissionCents += Math.round(o.priceCents * p.commissionPct);
    map.set(key, line);
  }
  return [...map.values()].sort((a, b) => b.month.localeCompare(a.month) || a.partnerCode.localeCompare(b.partnerCode));
}

export function yearTotals(lines: PayoutLine[]): PartnerYear[] {
  const map = new Map<string, PartnerYear>();
  for (const l of lines) {
    const year = l.month.slice(0, 4);
    const key = `${l.partnerCode}|${year}`;
    const y = map.get(key) ?? { partnerCode: l.partnerCode, year, commissionCents: 0, needs1099: false };
    y.commissionCents += l.commissionCents;
    y.needs1099 = y.commissionCents >= FORM_1099_THRESHOLD_CENTS;
    map.set(key, y);
  }
  return [...map.values()];
}

export function toCsv(lines: PayoutLine[]): string {
  const esc = (v: string | number) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
  const rows = lines.map((l) => [l.month, l.partnerCode, l.partnerName, l.orders, (l.revenueCents / 100).toFixed(2), `${(l.commissionPct * 100).toFixed(1)}%`, (l.commissionCents / 100).toFixed(2)].map(esc).join(','));
  return ['month,partner_code,partner_name,orders,revenue_usd,commission_rate,commission_usd', ...rows].join('\n') + '\n';
}
