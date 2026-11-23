import { PUBLIC_SKUS, formatUsd } from '@/lib/catalog';
import { cookies } from 'next/headers';
import { findPartner } from '@/lib/partners';

const SECTIONS = [
  { line: 'memorial', title: 'In memory', blurb: 'A lasting portrait of a companion who has passed, with their name and dates. Upload up to three photos; we check each one and re-proof for free until it feels right.' },
  { line: 'person-pet', title: 'You and your pet', blurb: 'Made from two separate photos, so you do not need one of you together. A thoughtful gift for a parent, a partner or a new adopter.' },
  { line: 'tiles', title: 'Story tiles', blurb: 'Restickable 8×8 tiles that tell a story across a wall: from adoption day to first birthday, or a gentle memorial set.' },
] as const;

export default async function Home() {
  const partner = findPartner((await cookies()).get('ref')?.value);
  return (
    <>
      <h1>Portraits of the companions we love</h1>
      <p className="muted">Created from your photos, printed and framed in the US. You approve every portrait before it is made.</p>
      {partner && <p className="card">Welcome from {partner.name}. Your {Math.round(partner.discountPct * 100)}% partner discount is applied at checkout.</p>}
      {SECTIONS.map((s) => (
        <section key={s.line} id={s.line}>
          <h2>{s.title}</h2>
          <p className="muted">{s.blurb}</p>
          <div className="grid">
            {PUBLIC_SKUS.filter((k) => k.line === s.line).map((k) => (
              <div className="card" key={k.id}>
                <h3 style={{ marginTop: 0 }}>{k.name}</h3>
                <p className="muted">{k.description}</p>
                <p><strong>{formatUsd(k.priceCents)}</strong></p>
                <a className="btn" href={`/create/${k.id}`}>Start with your photos</a>
              </div>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
