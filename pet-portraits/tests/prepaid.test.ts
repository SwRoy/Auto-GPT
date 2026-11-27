import { beforeAll, describe, expect, it } from 'vitest';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';

let prepaid: typeof import('@/lib/prepaid');
let store: typeof import('@/lib/store');
let orders: typeof import('@/lib/orders');
let redeem: (req: any) => Promise<Response>;
let payouts: typeof import('@/lib/payouts');

beforeAll(async () => {
  process.env.DATA_DIR = path.relative(process.cwd(), fs.mkdtempSync(path.join(os.tmpdir(), 'pp-')));
  prepaid = await import('@/lib/prepaid');
  store = await import('@/lib/store');
  orders = await import('@/lib/orders');
  payouts = await import('@/lib/payouts');
  ({ POST: redeem } = (await import('@/app/api/redeem/route')) as any);
});

const req = (body: object) => ({ json: async () => body });
const address = { name: 'Ann Lee', address1: '1 Main St', city: 'New York', state: 'ny', zip: '10001' };
async function preview() { const id = store.newId(); await store.putRecord('previews', id, { id }); return id; }

describe('prepaid codes', () => {
  it('generates unique, unambiguous codes and rejects non-clinic SKUs', async () => {
    const b = await prepaid.createBatch('DEMO-CLINIC', 50);
    expect(new Set(b.codes).size).toBe(50);
    for (const c of b.codes) expect(c).toMatch(/^KP-[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4}$/);
    await expect(prepaid.createBatch('DEMO-CLINIC', 5, 'memorial-canvas-11x14')).rejects.toThrow();
    await expect(prepaid.createBatch('NOPE', 5)).rejects.toThrow();
    await expect(prepaid.createBatch('DEMO-CLINIC', 0)).rejects.toThrow();
  });

  it('normalizes how people type codes', () => {
    expect(prepaid.normalizePrepaid(' kp abcd efgh ')).toBe('KP-ABCD-EFGH');
    expect(prepaid.normalizePrepaid('abcdefgh')).toBe('KP-ABCD-EFGH');
    expect(prepaid.normalizePrepaid('KP-ABCD-EFG0')).toBeNull(); // 0 is not in the alphabet
  });

  it('redeems once at wholesale economics, then refuses', async () => {
    const [code] = (await prepaid.createBatch('DEMO-CLINIC', 1)).codes;
    const res = await redeem(req({ code: code.toLowerCase(), previewId: await preview(), address }));
    expect(res.status).toBe(200);
    const id = new URL((await res.json()).url, 'http://x').searchParams.get('order')!;
    const o = (await orders.getOrder(id))!;
    expect(o.prepaidCode).toBe(code);
    expect(o.priceCents).toBe(5900);
    expect(o.expectedContributionCents).toBe(1119); // report: $11.19, no discount or commission on top
    expect(o.status).toBe('needs-manual-fulfillment'); // Printful mock without a key
    expect((await redeem(req({ code, previewId: await preview(), address }))).status).toBe(409);
  });

  it('only one of many simultaneous redemptions wins', async () => {
    const [code] = (await prepaid.createBatch('DEMO-CLINIC', 1)).codes;
    const results = await Promise.all(Array.from({ length: 8 }, async () => (await redeem(req({ code, previewId: await preview(), address }))).status));
    expect(results.filter((s) => s === 200)).toHaveLength(1);
  });

  it('validates the address and code before claiming', async () => {
    const [code] = (await prepaid.createBatch('DEMO-CLINIC', 1)).codes;
    expect((await redeem(req({ code, previewId: await preview(), address: { ...address, zip: '1001' } }))).status).toBe(400);
    expect((await redeem(req({ code, previewId: await preview(), address: { ...address, state: 'ZZ' } }))).status).toBe(400);
    expect((await redeem(req({ code: 'KP-2222-2222', previewId: await preview(), address }))).status).toBe(400);
    expect((await prepaid.lookupCode(code)).ok).toBe(true); // failed attempts did not burn the code
  });
});

describe('partner payouts', () => {
  const base = { previewId: 'x', styleId: 'halo', petName: '', dates: '', buyerRole: 'owner' as const, expectedContributionCents: 0, mock: false };
  const o = (over: Partial<import('@/lib/orders').Order>) => ({ ...base, id: Math.random().toString(), createdAt: '2026-11-05T10:00:00Z', skuId: 'memorial-canvas-11x14', partnerCode: 'DEMO-CLINIC', priceCents: 8910, status: 'needs-manual-fulfillment', ...over }) as import('@/lib/orders').Order;

  it('pays 15% on paid partner orders only', () => {
    const lines = payouts.payoutLines([
      o({}), o({}),
      o({ status: 'pending' }), o({ mock: true }), o({ prepaidCode: 'KP-AAAA-AAAA' }),
      o({ partnerCode: 'DEMO-SHELTER' }), // 0% commission partner
      o({ partnerCode: null }),
      o({ createdAt: '2026-10-20T10:00:00Z' }),
    ]);
    expect(lines).toHaveLength(2);
    const nov = lines.find((l) => l.month === '2026-11')!;
    expect(nov.orders).toBe(2);
    expect(nov.commissionCents).toBe(2 * 1337); // 15% of $89.10 = $13.365, rounded per order
  });

  it('flags the 1099 threshold across months', () => {
    const many = Array.from({ length: 45 }, (_, i) => o({ createdAt: `2026-${String((i % 9) + 1).padStart(2, '0')}-10T00:00:00Z` }));
    const y = payouts.yearTotals(payouts.payoutLines(many));
    expect(y[0].commissionCents).toBe(45 * 1337);
    expect(y[0].needs1099).toBe(true);
    expect(payouts.yearTotals(payouts.payoutLines(many.slice(0, 44)))[0].needs1099).toBe(false);
  });

  it('writes a CSV that survives commas in names', () => {
    const csv = payouts.toCsv([{ partnerCode: 'A', partnerName: 'Paws, Inc.', month: '2026-11', orders: 1, revenueCents: 8910, commissionPct: 0.15, commissionCents: 1337 }]);
    expect(csv.split('\n')[1]).toBe('2026-11,A,"Paws, Inc.",1,89.10,15.0%,13.37');
  });
});
