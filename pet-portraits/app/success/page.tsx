import { getOrder } from '@/lib/orders';
import { getSku } from '@/lib/catalog';

export default async function Success({ searchParams }: { searchParams: Promise<{ order?: string }> }) {
  const o = await getOrder(String((await searchParams).order ?? ''));
  if (!o) return <p>We could not find that order. If you were charged, reply to your receipt email and we will help.</p>;
  const sku = getSku(o.skuId);
  return (
    <div className="card">
      <h1>Thank you{o.petName ? `, for ${o.petName}` : ''}</h1>
      <p>Your {sku.name.toLowerCase()} is confirmed. {sku.supplier === 'digital' ? <a href={`/api/file/${o.previewId}`}>Download your portrait</a> : 'We will email you once it ships, and that is the only email you will get from us.'}</p>
      {o.mock && <p className="warn">Test mode: no payment was taken and nothing will be printed.</p>}
    </div>
  );
}
