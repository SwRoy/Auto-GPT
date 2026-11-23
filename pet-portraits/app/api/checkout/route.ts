import { NextRequest, NextResponse } from 'next/server';
import { getSku } from '@/lib/catalog';
import { config } from '@/lib/config';
import { createOrder, saveOrder } from '@/lib/orders';
import { fulfill } from '@/lib/fulfill';
import { getRecord, isId } from '@/lib/store';
import { stripe } from '@/lib/stripe';

export async function POST(req: NextRequest) {
  const b = await req.json().catch(() => null);
  if (!b) return NextResponse.json({ error: 'bad request' }, { status: 400 });
  let sku;
  try { sku = getSku(String(b.skuId)); } catch { return NextResponse.json({ error: 'unknown product' }, { status: 400 }); }
  if (sku.line === 'b2b') return NextResponse.json({ error: 'prepaid codes are redeemed, not purchased here' }, { status: 400 });
  const previewId = String(b.previewId ?? '');
  if (!isId(previewId) || !(await getRecord('previews', previewId))) return NextResponse.json({ error: 'preview not found' }, { status: 400 });

  const s = stripe();
  const order = await createOrder({
    skuId: sku.id,
    previewId,
    styleId: String(b.styleId ?? ''),
    petName: String(b.petName ?? '').slice(0, 60),
    dates: String(b.dates ?? '').slice(0, 40),
    buyerRole: b.buyerRole === 'gift' ? 'gift' : 'owner',
    partnerCode: req.cookies.get('ref')?.value ?? null,
  }, !s);

  if (!s) {
    // Mock mode: simulate a paid order and run fulfillment routing with a test address.
    order.status = 'paid';
    await fulfill(order, { name: 'Test Buyer', address1: '1 Test St', city: 'New York', state_code: 'NY', country_code: 'US', zip: '10001' });
    return NextResponse.json({ url: `/success?order=${order.id}` });
  }

  const session = await s.checkout.sessions.create({
    mode: 'payment',
    line_items: [{ quantity: 1, price_data: { currency: 'usd', unit_amount: order.priceCents, product_data: { name: sku.name, description: order.petName ? `For ${order.petName}` : undefined } } }],
    shipping_address_collection: sku.supplier === 'digital' ? undefined : { allowed_countries: ['US'] },
    allow_promotion_codes: !order.partnerCode,
    metadata: { orderId: order.id },
    success_url: `${config.baseUrl}/success?order=${order.id}`,
    cancel_url: `${config.baseUrl}/create/${sku.id}`,
  });
  order.stripeSessionId = session.id;
  await saveOrder(order);
  return NextResponse.json({ url: session.url });
}
