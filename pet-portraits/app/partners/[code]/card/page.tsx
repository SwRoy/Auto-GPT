import QRCode from 'qrcode';
import { notFound } from 'next/navigation';
import { config } from '@/lib/config';
import { findPartner } from '@/lib/partners';
import PrintButton from '@/components/PrintButton';

// Printable partner card. Memorial wording is deliberately passive: a quiet offer in an aftercare folder, never an upsell.
export default async function Card({ params }: { params: Promise<{ code: string }> }) {
  const p = findPartner((await params).code);
  if (!p) notFound();
  const url = `${config.baseUrl}/p/${p.code}`;
  const svg = await QRCode.toString(url, { type: 'svg', margin: 1, width: 180 });
  const pct = Math.round(p.discountPct * 100);
  return (
    <div className="card" style={{ maxWidth: 420, margin: '0 auto', textAlign: 'center' }}>
      {p.memorialSetting ? (
        <>
          <h2>Remembering your companion</h2>
          <p>If, in time, you would like a portrait to remember them by, {p.name} has arranged {pct}% off for families of our patients.</p>
        </>
      ) : (
        <>
          <h2>Welcome to the family</h2>
          <p>Celebrate your new companion with a custom portrait. Courtesy of {p.name}: {pct}% off.</p>
        </>
      )}
      <div style={{ width: 180, margin: '0 auto' }} dangerouslySetInnerHTML={{ __html: svg }} />
      <p className="muted">Scan, or visit {url.replace(/^https?:\/\//, '')}</p>
      <p className="noprint"><PrintButton /></p>
    </div>
  );
}
