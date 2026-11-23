import { describe, expect, it } from 'vitest';
import { getSku, tileSetLandedCents } from '@/lib/catalog';
import { contribution, searchCac, decide, cacRelativeError95, conversionsForPrecision, minLongEdgePx } from '@/lib/economics';
import { findPartner, normalizeCode } from '@/lib/partners';

const usd = (cents: number) => Math.round(cents) / 100;

describe('unit economics reproduce the feasibility report to the cent', () => {
  const expected: Record<string, number> = {
    'memorial-canvas-11x14': 34.59,
    'memorial-canvas-ornament': 44.58,
    'person-pet-canvas-11x14': 25.38,
    'tiles-forever-home-6': 42.74,
    'tiles-rainbow-bridge-3': 24.0,
    'b2b-prepaid-8x10': 11.19,
  };
  for (const [id, value] of Object.entries(expected)) {
    it(id, () => expect(usd(contribution(getSku(id)).contributionCents)).toBeCloseTo(value, 2));
  }

  it('tile set landed costs', () => {
    expect(tileSetLandedCents(6)).toBe(6604);
    expect(tileSetLandedCents(3)).toBe(3412);
  });

  it('partner referral leaves about $12 on a $99 canvas at 10% off, 15% commission', () => {
    const c = contribution(getSku('memorial-canvas-11x14'), { discountPct: 0.1, commissionPct: 0.15 });
    expect(usd(c.commissionCents)).toBeCloseTo(13.37, 2);
    expect(usd(c.contributionCents)).toBeCloseTo(12.11, 2);
  });
});

describe('acquisition cost', () => {
  it('Google memorial CAC is $78 to $84', () => {
    expect(Math.round(searchCac(2.97, 0.0383))).toBe(78);
    expect(Math.round(searchCac(3.2, 0.0383))).toBe(84);
  });
  it('20 conversions give roughly ±44% on CAC; ±20% needs 97', () => {
    expect(cacRelativeError95(20)).toBeCloseTo(0.438, 2);
    expect(conversionsForPrecision(0.2)).toBe(97);
  });
});

describe('revised go/no-go', () => {
  const base = { partnersLive: 5, partnerOrders: 12, paidSpendUsd: 2500, paidOrders: 56, avgOrderUsd: 105, avgFirstOrderContributionUsd: 37.6, defectRate: 0.01 };

  it('the report rule (CAC <= $45 at $105 AOV) still loses money on the first order, so paid is not a go', () => {
    const v = decide({ ...base, paidSpendUsd: 56 * 44.6 });
    expect(v.firstOrderProfitAfterCacUsd!).toBeLessThan(0);
    expect(v.decision).toBe('go-partner-only');
  });
  it('4 partners and $50 CAC (undefined in the report rule) now maps to a decision', () => {
    const v = decide({ ...base, partnersLive: 4, paidSpendUsd: 56 * 50 });
    expect(v.decision).toBe('extend-test');
  });
  it('small paid samples are never judged', () => {
    const v = decide({ ...base, paidOrders: 20, paidSpendUsd: 20 * 20 });
    expect(v.decision).toBe('go-partner-only');
    expect(v.reasons.join(' ')).toMatch(/need 30/);
  });
  it('clear profitable paid plus partners is a go', () => {
    expect(decide({ ...base, paidOrders: 100, paidSpendUsd: 100 * 20, avgFirstOrderContributionUsd: 40 }).decision).toBe('go');
  });
  it('high defect rate stops regardless', () => {
    expect(decide({ ...base, defectRate: 0.05 }).decision).toBe('stop');
  });
});

describe('photo resolution', () => {
  it('needs 150 DPI on the long edge', () => {
    expect(minLongEdgePx([16, 20])).toBe(3000);
    expect(minLongEdgePx([11, 14])).toBe(2100);
  });
});

describe('partner codes', () => {
  it('normalizes and rejects junk', () => {
    expect(normalizeCode(' demo-clinic ')).toBe('DEMO-CLINIC');
    expect(normalizeCode('<script>')).toBeNull();
    expect(findPartner('demo-clinic')?.commissionPct).toBe(0.15);
    expect(findPartner('NOPE')).toBeNull();
  });
});
