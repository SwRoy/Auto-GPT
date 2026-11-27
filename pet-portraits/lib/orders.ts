import { getSku } from './catalog';
import { contribution } from './economics';
import { findPartner } from './partners';
import { newId, putRecord, getRecord, listRecords } from './store';

export type OrderStatus = 'pending' | 'paid' | 'fulfillment-requested' | 'needs-manual-fulfillment' | 'delivered-digital' | 'failed';

export interface Order {
  id: string;
  createdAt: string;
  skuId: string;
  previewId: string;
  styleId: string;
  petName: string;
  dates: string;
  buyerRole: 'owner' | 'gift';
  partnerCode: string | null;
  priceCents: number;
  expectedContributionCents: number;
  status: OrderStatus;
  stripeSessionId?: string;
  fulfillment?: { mode: string; externalId?: string; note: string };
  mock: boolean;
  prepaidCode?: string;
}

export async function createOrder(input: Pick<Order, 'skuId' | 'previewId' | 'styleId' | 'petName' | 'dates' | 'buyerRole' | 'partnerCode'>, mock: boolean): Promise<Order> {
  const sku = getSku(input.skuId);
  const partner = findPartner(input.partnerCode);
  // Prepaid clinic codes are already paid at wholesale: no partner discount or commission on top.
  const c = sku.line === 'b2b' ? contribution(sku, { prepaid: true }) : contribution(sku, { discountPct: partner?.discountPct, commissionPct: partner?.commissionPct });
  const order: Order = {
    ...input,
    partnerCode: partner?.code ?? null,
    id: newId(),
    createdAt: new Date().toISOString(),
    priceCents: Math.round(c.priceCents),
    expectedContributionCents: Math.round(c.contributionCents),
    status: 'pending',
    mock,
  };
  await putRecord('orders', order.id, order);
  return order;
}

export const saveOrder = (o: Order) => putRecord('orders', o.id, o);
export const getOrder = (id: string) => getRecord<Order>('orders', id);
export const listOrders = () => listRecords<Order>('orders');
