import QRCode from 'qrcode';
import { notFound } from 'next/navigation';
import { isAdmin } from '@/lib/adminAuth';
import { config } from '@/lib/config';
import { findPartner } from '@/lib/partners';
import { getRecord } from '@/lib/store';
import type { CodeBatch } from '@/lib/prepaid';
import PrintButton from '@/components/PrintButton';

export const dynamic = 'force-dynamic';

// Printable sheet of prepaid code cards for a clinic: one passive card per family.
export default async function Sheet({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ token?: string }> }) {
  if (!isAdmin((await searchParams).token)) notFound();
  const batch = await getRecord<CodeBatch>('batches', (await params).id);
  if (!batch) notFound();
  const partner = findPartner(batch.partnerCode);
  const cards = await Promise.all(batch.codes.map(async (code) => ({ code, svg: await QRCode.toString(`${config.baseUrl}/redeem?code=${code}`, { type: 'svg', margin: 1, width: 110 }) })));
  return (
    <>
      <p className="noprint">{batch.count} codes for {partner?.name ?? batch.partnerCode}. <PrintButton label="Print sheet" /></p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 12 }}>
        {cards.map((c) => (
          <div key={c.code} className="card" style={{ breakInside: 'avoid', textAlign: 'center' }}>
            <p style={{ margin: 0 }}>With care from {partner?.name ?? 'your clinic'}</p>
            <p className="muted" style={{ fontSize: '.9rem' }}>A framed portrait to remember them by, already paid for. Whenever you are ready.</p>
            <div style={{ width: 110, margin: '0 auto' }} dangerouslySetInnerHTML={{ __html: c.svg }} />
            <p style={{ fontFamily: 'monospace', fontSize: '1.1rem', letterSpacing: 1 }}>{c.code}</p>
            <p className="muted" style={{ fontSize: '.8rem' }}>{config.baseUrl.replace(/^https?:\/\//, '')}/redeem</p>
          </div>
        ))}
      </div>
    </>
  );
}
