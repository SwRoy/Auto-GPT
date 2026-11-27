import { notFound, redirect } from 'next/navigation';
import { SKUS, formatUsd } from '@/lib/catalog';
import { minLongEdgePx } from '@/lib/economics';
import { STYLES } from '@/lib/styles';
import CreateFlow from '@/components/CreateFlow';
import { lookupCode } from '@/lib/prepaid';

export default async function Create({ params, searchParams }: { params: Promise<{ sku: string }>; searchParams: Promise<{ code?: string }> }) {
  const { sku: id } = await params;
  const sku = SKUS.find((s) => s.id === id);
  if (!sku) notFound();
  let prepaidCode: string | undefined;
  if (sku.line === 'b2b') {
    // B2B SKUs are only reachable with a valid, unused prepaid code for that SKU.
    const raw = (await searchParams).code;
    const state = await lookupCode(raw);
    if (!state.ok || state.code.skuId !== sku.id) redirect(raw ? `/redeem?code=${encodeURIComponent(raw)}` : '/redeem');
    prepaidCode = state.code.code;
  }
  return (
    <>
      <h1>{sku.name}</h1>
      <p className="muted">{sku.description}{prepaidCode ? ' Already paid for by your clinic.' : ` ${formatUsd(sku.priceCents)}.`}</p>
      <CreateFlow
        sku={{ id: sku.id, line: sku.line, maxPhotos: sku.maxPhotos, needed: sku.printInches ? minLongEdgePx(sku.printInches) : 1024 }}
        styles={STYLES.map(({ id, name }) => ({ id, name }))}
        prepaidCode={prepaidCode}
      />
    </>
  );
}
