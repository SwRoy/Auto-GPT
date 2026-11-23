import { Sku } from './catalog';

// Assumptions, all overridable. Values match the feasibility report.
export interface Assumptions {
  stripePct: number; // sourced: 2.9%
  stripeFixedCents: number; // sourced: 30¢
  aiCostPerImage: number; // USD per generated preview, report figure (verify against current Gemini pricing)
  previewsPerUpload: number; // estimate: 12
  uploadToOrder: number; // estimate: 1 in 10 uploaders orders
  reprintReservePct: number; // estimate: 5% of revenue
}

export const DEFAULT_ASSUMPTIONS: Assumptions = {
  stripePct: 0.029,
  stripeFixedCents: 30,
  aiCostPerImage: 0.0504,
  previewsPerUpload: 12,
  uploadToOrder: 0.1,
  reprintReservePct: 0.05,
};

export interface Contribution {
  priceCents: number;
  landedCents: number;
  feesCents: number;
  aiCents: number;
  reprintCents: number;
  commissionCents: number;
  contributionCents: number;
  margin: number;
}

export interface OrderTerms {
  discountPct?: number; // partner discount off list price
  commissionPct?: number; // partner commission on the discounted price
  prepaid?: boolean; // prepaid codes always redeem, so AI cost is not divided by conversion
}

export function contribution(sku: Sku, terms: OrderTerms = {}, a: Assumptions = DEFAULT_ASSUMPTIONS): Contribution {
  const price = sku.priceCents * (1 - (terms.discountPct ?? 0));
  const fees = price * a.stripePct + a.stripeFixedCents;
  const perUpload = a.aiCostPerImage * a.previewsPerUpload * 100;
  const ai = terms.prepaid || sku.line === 'b2b' ? perUpload : perUpload / a.uploadToOrder;
  const reprint = price * a.reprintReservePct;
  const commission = price * (terms.commissionPct ?? 0);
  const c = price - sku.landedCents - fees - ai - reprint - commission;
  return {
    priceCents: price,
    landedCents: sku.landedCents,
    feesCents: fees,
    aiCents: ai,
    reprintCents: reprint,
    commissionCents: commission,
    contributionCents: c,
    margin: price > 0 ? c / price : 0,
  };
}

// CAC implied by search: CPC / click-to-order conversion.
export function searchCac(cpc: number, conversionRate: number): number {
  if (conversionRate <= 0) throw new Error('conversion rate must be positive');
  return cpc / conversionRate;
}

// Approximate 95% relative error on a CAC measured from n conversions (Poisson on the count).
export function cacRelativeError95(conversions: number): number {
  if (conversions <= 0) return Infinity;
  return 1.96 / Math.sqrt(conversions);
}

// Conversions needed so the 95% band on measured CAC is within ±tolerance.
export function conversionsForPrecision(tolerance: number): number {
  return Math.ceil((1.96 / tolerance) ** 2);
}

export interface TestResult {
  partnersLive: number;
  partnerOrders: number;
  paidSpendUsd: number;
  paidOrders: number;
  avgOrderUsd: number;
  avgFirstOrderContributionUsd: number; // contribution before acquisition cost
  defectRate: number;
}

export type Decision = 'go' | 'go-partner-only' | 'extend-test' | 'stop';

export interface Verdict {
  decision: Decision;
  reasons: string[];
  paidCacUsd: number | null;
  paidCacBand95: [number, number] | null;
  firstOrderProfitAfterCacUsd: number | null;
}

// Revised go/no-go. Fixes three gaps found in the report's rule:
// 1. "Go" on paid requires first-order contribution to cover CAC, not just CAC <= $45.
// 2. Paid CAC is only judged when the sample supports it (>= minPaidOrders).
// 3. Every combination of outcomes maps to exactly one decision (no undefined middle zone).
export function decide(r: TestResult, opts = { minPartners: 5, minPartnerOrders: 10, maxDefectRate: 0.03, minPaidOrders: 30 }): Verdict {
  const reasons: string[] = [];
  const paidCac = r.paidOrders > 0 ? r.paidSpendUsd / r.paidOrders : null;
  const err = cacRelativeError95(r.paidOrders);
  const band: [number, number] | null = paidCac === null ? null : [paidCac / (1 + err), err >= 1 ? Infinity : paidCac / (1 - err)];
  const profit = paidCac === null ? null : r.avgFirstOrderContributionUsd - paidCac;

  if (r.defectRate > opts.maxDefectRate) {
    reasons.push(`Defect rate ${(r.defectRate * 100).toFixed(1)}% is above ${(opts.maxDefectRate * 100).toFixed(0)}%: fix quality before spending more.`);
    return { decision: 'stop', reasons, paidCacUsd: paidCac, paidCacBand95: band, firstOrderProfitAfterCacUsd: profit };
  }

  const partnersOk = r.partnersLive >= opts.minPartners && r.partnerOrders >= opts.minPartnerOrders;
  const paidSampleOk = r.paidOrders >= opts.minPaidOrders;
  const paidProfitable = paidSampleOk && profit !== null && band !== null && r.avgFirstOrderContributionUsd >= band[1];

  if (partnersOk) reasons.push(`${r.partnersLive} partners live with ${r.partnerOrders} partner orders: partner channel validated.`);
  else reasons.push(`Partner channel below bar (${r.partnersLive}/${opts.minPartners} partners, ${r.partnerOrders}/${opts.minPartnerOrders} orders).`);

  if (!paidSampleOk) reasons.push(`Only ${r.paidOrders} paid orders; need ${opts.minPaidOrders} to read CAC within about ±${Math.round(cacRelativeError95(opts.minPaidOrders) * 100)}%.`);
  else if (paidProfitable) reasons.push(`Paid first-order contribution $${r.avgFirstOrderContributionUsd.toFixed(2)} covers even the high end of the CAC band.`);
  else reasons.push(`Paid CAC $${paidCac!.toFixed(2)} vs first-order contribution $${r.avgFirstOrderContributionUsd.toFixed(2)}: paid loses money on the first order.`);

  let decision: Decision;
  if (partnersOk && paidProfitable) decision = 'go';
  else if (partnersOk) decision = 'go-partner-only';
  else if (r.partnersLive >= 1 && r.partnerOrders > 0) decision = 'extend-test';
  else decision = 'stop';
  return { decision, reasons, paidCacUsd: paidCac, paidCacBand95: band, firstOrderProfitAfterCacUsd: profit };
}

// Minimum pixels on the long edge for a print at the given DPI.
export function minLongEdgePx(printInches: [number, number], dpi = 150): number {
  return Math.ceil(Math.max(...printInches) * dpi);
}
