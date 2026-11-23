import { notFound } from 'next/navigation';
import { SKUS, formatUsd } from '@/lib/catalog';
import { minLongEdgePx } from '@/lib/economics';
import { STYLES } from '@/lib/styles';
import CreateFlow from '@/components/CreateFlow';

export default async function Create({ params }: { params: Promise<{ sku: string }> }) {
  const { sku: id } = await params;
  const sku = SKUS.find((s) => s.id === id && s.line !== 'b2b');
  if (!sku) notFound();
  return (
    <>
      <h1>{sku.name}</h1>
      <p className="muted">{sku.description} {formatUsd(sku.priceCents)}.</p>
      <CreateFlow
        sku={{ id: sku.id, line: sku.line, maxPhotos: sku.maxPhotos, needed: sku.printInches ? minLongEdgePx(sku.printInches) : 1024 }}
        styles={STYLES.map(({ id, name }) => ({ id, name }))}
      />
    </>
  );
}
