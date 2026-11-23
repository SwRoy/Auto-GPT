import { config } from './config';

export interface Recipient { name: string; address1: string; address2?: string; city: string; state_code: string; country_code: string; zip: string; email?: string; }
export interface FulfillResult { mode: 'live' | 'draft' | 'mock' | 'manual'; externalId?: string; note: string; }

// Creates a Printful order. Default is draft (confirm=false) so a human approves before anything prints.
export async function createPrintfulOrder(orderId: string, skuId: string, fileUrl: string, recipient: Recipient): Promise<FulfillResult> {
  const variant = config.printfulVariants[skuId];
  if (!config.printfulKey) return { mode: 'mock', note: 'PRINTFUL_API_KEY not set; order recorded only.' };
  if (!variant) return { mode: 'manual', note: `No Printful variant id configured for ${skuId}.` };
  const url = `https://api.printful.com/orders?confirm=${config.printfulConfirm ? 'true' : 'false'}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { authorization: `Bearer ${config.printfulKey}`, 'content-type': 'application/json' },
    body: JSON.stringify({ external_id: orderId, recipient, items: [{ variant_id: variant, quantity: 1, files: [{ url: fileUrl }] }] }),
  });
  const json = (await res.json().catch(() => ({}))) as any;
  if (!res.ok) throw new Error(`Printful ${res.status}: ${JSON.stringify(json).slice(0, 300)}`);
  return { mode: config.printfulConfirm ? 'live' : 'draft', externalId: String(json?.result?.id ?? ''), note: 'Printful order created.' };
}
