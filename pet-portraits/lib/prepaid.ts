import crypto from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { config } from './config';
import { getSku } from './catalog';
import { findPartner } from './partners';
import { getRecord, listRecords, newId, putRecord } from './store';

// Clinic prepaid code packs (the report's "MEGA model"): the clinic pays upfront, the family redeems online.
// Codes use an unambiguous alphabet (no 0/O, 1/I/L) so they survive being read off a printed card.
const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const CODE_RE = /^KP-[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4}$/;

export interface CodeBatch { id: string; partnerCode: string; skuId: string; count: number; unitPriceCents: number; createdAt: string; codes: string[]; }
export interface PrepaidCode { code: string; batchId: string; partnerCode: string; skuId: string; createdAt: string; }

function randomChunk(n: number): string {
  let s = '';
  while (s.length < n) {
    const b = crypto.randomBytes(1)[0];
    if (b < 248) s += ALPHABET[b % ALPHABET.length]; // 248 = 31 * 8, rejects bytes that would bias the modulo
  }
  return s;
}

export function normalizePrepaid(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const c = raw.trim().toUpperCase().replace(/[\s_]/g, '').replace(/^KP-?/, '').replace(/-/g, '');
  if (c.length !== 8) return null;
  const code = `KP-${c.slice(0, 4)}-${c.slice(4)}`;
  return CODE_RE.test(code) ? code : null;
}

export async function createBatch(partnerCode: string, count: number, skuId = 'b2b-prepaid-8x10'): Promise<CodeBatch> {
  const partner = findPartner(partnerCode);
  if (!partner) throw new Error('unknown partner');
  if (!Number.isInteger(count) || count < 1 || count > 500) throw new Error('count must be 1 to 500');
  const sku = getSku(skuId);
  if (sku.line !== 'b2b') throw new Error('prepaid codes are only for B2B SKUs');
  const batch: CodeBatch = { id: newId(), partnerCode: partner.code, skuId, count, unitPriceCents: sku.priceCents, createdAt: new Date().toISOString(), codes: [] };
  const seen = new Set<string>();
  while (batch.codes.length < count) {
    const code = `KP-${randomChunk(4)}-${randomChunk(4)}`;
    if (seen.has(code) || (await getRecord('codes', code))) continue;
    seen.add(code);
    batch.codes.push(code);
    await putRecord<PrepaidCode>('codes', code, { code, batchId: batch.id, partnerCode: partner.code, skuId, createdAt: batch.createdAt });
  }
  await putRecord('batches', batch.id, batch);
  return batch;
}

const redeemedPath = (code: string) => path.join(process.cwd(), config.dataDir, 'redeemed', code);

export type CodeState = { ok: true; code: PrepaidCode } | { ok: false; reason: 'invalid' | 'unknown' | 'used' };

export async function lookupCode(raw: string | null | undefined): Promise<CodeState> {
  const code = normalizePrepaid(raw);
  if (!code) return { ok: false, reason: 'invalid' };
  const rec = await getRecord<PrepaidCode>('codes', code);
  if (!rec) return { ok: false, reason: 'unknown' };
  try { await fs.access(redeemedPath(code)); return { ok: false, reason: 'used' }; } catch { return { ok: true, code: rec }; }
}

// Atomic single-use claim: exclusive file create fails if another request already redeemed the code.
export async function claimCode(code: string, orderId: string): Promise<boolean> {
  await fs.mkdir(path.dirname(redeemedPath(code)), { recursive: true });
  try {
    await fs.writeFile(redeemedPath(code), JSON.stringify({ orderId, at: new Date().toISOString() }), { flag: 'wx' });
    return true;
  } catch {
    return false;
  }
}

export async function releaseCode(code: string): Promise<void> {
  await fs.rm(redeemedPath(code), { force: true });
}

export async function batchStats() {
  const batches = await listRecords<CodeBatch>('batches');
  return Promise.all(batches.map(async (b) => {
    let used = 0;
    for (const c of b.codes) { try { await fs.access(redeemedPath(c)); used++; } catch { /* unused */ } }
    return { ...b, used };
  }));
}
