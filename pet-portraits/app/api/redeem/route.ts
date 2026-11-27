import { NextRequest, NextResponse } from 'next/server';
import { createOrder, saveOrder } from '@/lib/orders';
import { fulfill } from '@/lib/fulfill';
import { claimCode, lookupCode, releaseCode } from '@/lib/prepaid';
import { getRecord, isId } from '@/lib/store';

const STATES = new Set('AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY'.split(' '));
const MESSAGES = { invalid: 'That code does not look right. Codes look like KP-ABCD-EFGH.', unknown: 'We could not find that code. Please check it against your card.', used: 'This code has already been used. If that seems wrong, contact us and we will help.' };

// Redeems a clinic prepaid code: no payment step, shipping address collected here.
export async function POST(req: NextRequest) {
  const b = await req.json().catch(() => null);
  if (!b) return NextResponse.json({ error: 'bad request' }, { status: 400 });
  const state = await lookupCode(b.code);
  if (!state.ok) return NextResponse.json({ error: MESSAGES[state.reason] }, { status: state.reason === 'used' ? 409 : 400 });

  const previewId = String(b.previewId ?? '');
  if (!isId(previewId) || !(await getRecord('previews', previewId))) return NextResponse.json({ error: 'preview not found' }, { status: 400 });

  const a = b.address ?? {};
  const recipient = {
    name: String(a.name ?? '').trim().slice(0, 80),
    address1: String(a.address1 ?? '').trim().slice(0, 120),
    address2: String(a.address2 ?? '').trim().slice(0, 120) || undefined,
    city: String(a.city ?? '').trim().slice(0, 60),
    state_code: String(a.state ?? '').trim().toUpperCase(),
    country_code: 'US',
    zip: String(a.zip ?? '').trim(),
    email: String(a.email ?? '').trim().slice(0, 120) || undefined,
  };
  if (!recipient.name || !recipient.address1 || !recipient.city) return NextResponse.json({ error: 'Please fill in name, street and city.' }, { status: 400 });
  if (!STATES.has(recipient.state_code)) return NextResponse.json({ error: 'Please use a two-letter US state, like NY.' }, { status: 400 });
  if (!/^\d{5}(-\d{4})?$/.test(recipient.zip)) return NextResponse.json({ error: 'Please enter a 5-digit ZIP code.' }, { status: 400 });

  const order = await createOrder({
    skuId: state.code.skuId,
    previewId,
    styleId: String(b.styleId ?? ''),
    petName: String(b.petName ?? '').slice(0, 60),
    dates: String(b.dates ?? '').slice(0, 40),
    buyerRole: 'owner',
    partnerCode: state.code.partnerCode,
  }, false);

  if (!(await claimCode(state.code.code, order.id))) {
    order.status = 'failed';
    order.fulfillment = { mode: 'error', note: 'Code claimed by a concurrent request.' };
    await saveOrder(order);
    return NextResponse.json({ error: MESSAGES.used }, { status: 409 });
  }
  order.prepaidCode = state.code.code;
  order.status = 'paid';
  try {
    await fulfill(order, recipient);
  } catch (e) {
    await releaseCode(state.code.code); // let the family retry rather than lose a paid code
    throw e;
  }
  return NextResponse.json({ url: `/success?order=${order.id}` });
}
