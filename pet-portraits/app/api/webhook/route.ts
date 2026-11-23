import { NextRequest, NextResponse } from 'next/server';
import type Stripe from 'stripe';
import { config } from '@/lib/config';
import { getOrder, saveOrder } from '@/lib/orders';
import { fulfill } from '@/lib/fulfill';
import { stripe } from '@/lib/stripe';

export async function POST(req: NextRequest) {
  const s = stripe();
  if (!s || !config.stripeWebhookSecret) return NextResponse.json({ error: 'stripe not configured' }, { status: 503 });
  const raw = await req.text();
  let event: Stripe.Event;
  try {
    event = s.webhooks.constructEvent(raw, req.headers.get('stripe-signature') ?? '', config.stripeWebhookSecret);
  } catch {
    return NextResponse.json({ error: 'bad signature' }, { status: 400 });
  }
  if (event.type !== 'checkout.session.completed') return NextResponse.json({ ok: true });

  const session = event.data.object as Stripe.Checkout.Session;
  const order = await getOrder(String(session.metadata?.orderId ?? ''));
  if (!order) return NextResponse.json({ error: 'order not found' }, { status: 404 });
  if (order.status !== 'pending') return NextResponse.json({ ok: true, duplicate: true }); // idempotent on retries
  order.status = 'paid';
  await saveOrder(order);

  const ship = (session as any).collected_information?.shipping_details ?? (session as any).shipping_details;
  const a = ship?.address;
  const recipient = a ? { name: ship.name, address1: a.line1, address2: a.line2 ?? undefined, city: a.city, state_code: a.state, country_code: a.country, zip: a.postal_code, email: session.customer_details?.email ?? undefined } : null;
  await fulfill(order, recipient);
  return NextResponse.json({ ok: true });
}
