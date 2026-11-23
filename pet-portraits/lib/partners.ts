import partners from '@/data/partners.json';

export type PartnerKind = 'clinic' | 'aftercare' | 'shelter' | 'groomer';

export interface Partner {
  code: string;
  name: string;
  kind: PartnerKind;
  discountPct: number;
  commissionPct: number;
  // Memorial settings must be passive: no upsell copy, no follow-up marketing.
  memorialSetting: boolean;
}

const ALL = partners as Partner[];
const CODE_RE = /^[A-Z0-9-]{3,24}$/;

export function normalizeCode(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const c = raw.trim().toUpperCase();
  return CODE_RE.test(c) ? c : null;
}

export function findPartner(raw: string | null | undefined): Partner | null {
  const code = normalizeCode(raw);
  if (!code) return null;
  return ALL.find((p) => p.code === code) ?? null;
}

export function listPartners(): Partner[] {
  return ALL;
}
