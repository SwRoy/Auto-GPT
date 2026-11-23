import { beforeAll, describe, expect, it } from 'vitest';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import Stripe from 'stripe';

// Exercises the real webhook route offline: signed event -> order paid -> fulfillment routing.
const SECRET = 'whsec_test_offline';
let POST: (req: any) => Promise<Response>;
let orders: typeof import('@/lib/orders');
let store: typeof import('@/lib/store');

beforeAll(async () => {
  process.env.DATA_DIR = path.relative(process.cwd(), fs.mkdtempSync(path.join(os.tmpdir(), 'pp-')));
  process.env.STRIPE_SECRET_KEY = 'sk_test_offline';
  process.env.STRIPE_WEBHOOK_SECRET = SECRET;
  ({ POST } = (await import('@/app/api/webhook/route')) as any);
  orders = await import('@/lib/orders');
  store = await import('@/lib/store');
});

function signed(event: object) {
  const payload = JSON.stringify(event);
  const header = new Stripe('sk_test_offline').webhooks.generateTestHeaderString({ payload, secret: SECRET });
  return { text: async () => payload, headers: new Headers({ 'stripe-signature': header }) };
}

async function newOrder(skuId: string) {
  const previewId = store.newId();
  await store.putRecord('previews', previewId, { id: previewId });
  return orders.createOrder({ skuId, previewId, styleId: 'halo', petName: 'Biscuit', dates: '', buyerRole: 'owner', partnerCode: 'DEMO-CLINIC' }, false);
}

const session = (orderId: string) => ({
  type: 'checkout.session.completed',
  data: { object: { metadata: { orderId }, customer_details: { email: 'a@b.co' }, collected_information: { shipping_details: { name: 'Ann', address: { line1: '1 Main', city: 'New York', state: 'NY', country: 'US', postal_code: '10001' } } } } },
});

describe('stripe webhook', () => {
  it('rejects a bad signature', async () => {
    const res = await POST({ text: async () => '{}', headers: new Headers({ 'stripe-signature': 't=1,v1=bad' }) });
    expect(res.status).toBe(400);
  });

  it('marks a partner canvas order paid at partner pricing and routes it to fulfillment', async () => {
    const o = await newOrder('memorial-canvas-11x14');
    expect(o.priceCents).toBe(8910);
    expect(o.expectedContributionCents).toBe(1211);
    const res = await POST(signed(session(o.id)));
    expect(res.status).toBe(200);
    const after = (await orders.getOrder(o.id))!;
    expect(after.status).toBe('needs-manual-fulfillment');
    expect(after.fulfillment?.mode).toBe('mock');
  });

  it('is idempotent when Stripe retries', async () => {
    const o = await newOrder('person-pet-digital');
    await POST(signed(session(o.id)));
    const again = await (await POST(signed(session(o.id)))).json();
    expect(again.duplicate).toBe(true);
    expect((await orders.getOrder(o.id))!.status).toBe('delivered-digital');
  });
});
