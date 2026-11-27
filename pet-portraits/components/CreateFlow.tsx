'use client';
import { useState } from 'react';
import { checkPhoto, PhotoCheck } from '@/lib/photoCheck';

interface Props { sku: { id: string; line: string; maxPhotos: number; needed: number }; styles: { id: string; name: string }[]; prepaidCode?: string; }

export default function CreateFlow({ sku, styles, prepaidCode }: Props) {
  const memorial = sku.line === 'memorial' || sku.id.includes('rainbow') || !!prepaidCode;
  const [address, setAddress] = useState({ name: '', address1: '', address2: '', city: '', state: '', zip: '', email: '' });
  const [files, setFiles] = useState<File[]>([]);
  const [checks, setChecks] = useState<PhotoCheck[]>([]);
  const [petName, setPetName] = useState('');
  const [dates, setDates] = useState('');
  const [styleId, setStyleId] = useState(memorial ? 'halo' : styles[0].id);
  const [buyerRole, setBuyerRole] = useState<'owner' | 'gift'>('owner');
  const [uploadId, setUploadId] = useState<string | null>(null);
  const [preview, setPreview] = useState<{ previewId: string; url: string; mock: boolean; remaining: number } | null>(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  async function onFiles(list: FileList | null) {
    setError(''); setUploadId(null); setPreview(null);
    const picked = Array.from(list ?? []).slice(0, sku.maxPhotos);
    setFiles(picked);
    setChecks(await Promise.all(picked.map((f) => checkPhoto(f, sku.needed).catch(() => ({ width: 0, height: 0, longEdge: 0, needed: sku.needed, sharpness: 0, resolutionOk: false, blurry: false })))));
  }

  async function makePreview() {
    setError('');
    try {
      let id = uploadId;
      if (!id) {
        setBusy('Uploading your photos…');
        const fd = new FormData(); fd.set('skuId', sku.id); files.forEach((f) => fd.append('photos', f));
        const r = await fetch('/api/preview', { method: 'POST', body: fd }); const j = await r.json();
        if (!r.ok) throw new Error(j.error); id = j.uploadId as string; setUploadId(id);
      }
      setBusy('Creating your portrait. This can take up to a minute…');
      const r = await fetch('/api/preview', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ uploadId: id, styleId, petName }) });
      const j = await r.json(); if (!r.ok) throw new Error(j.error); setPreview(j);
    } catch (e) { setError((e as Error).message); } finally { setBusy(''); }
  }

  async function checkout() {
    setError(''); setBusy(prepaidCode ? 'Placing your order…' : 'Opening secure checkout…');
    try {
      const r = prepaidCode
        ? await fetch('/api/redeem', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code: prepaidCode, previewId: preview!.previewId, styleId, petName, dates, address }) })
        : await fetch('/api/checkout', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ skuId: sku.id, previewId: preview!.previewId, styleId, petName, dates, buyerRole }) });
      const j = await r.json(); if (!r.ok) throw new Error(j.error); window.location.href = j.url;
    } catch (e) { setError((e as Error).message); setBusy(''); }
  }

  return (
    <div className="card">
      <label htmlFor="photos">1. Your photos (up to {sku.maxPhotos}{sku.line === 'person-pet' ? ': one of you, one of your pet' : ''})</label>
      <input id="photos" type="file" accept="image/jpeg,image/png,image/webp,image/heic" multiple onChange={(e) => onFiles(e.target.files)} />
      {checks.map((c, i) => (
        <p key={i} className={c.resolutionOk && !c.blurry ? 'ok' : 'warn'}>
          {files[i]?.name}: {c.width}×{c.height}px. {c.resolutionOk ? 'Sharp enough for this size.' : `Smaller than the ${c.needed}px we like for this print; we will enhance it, and you will see the result before paying.`}
          {c.blurry ? ' This photo looks soft or blurred; a clearer one will give a better likeness.' : ''}
        </p>
      ))}

      <label htmlFor="name">2. {memorial ? 'Their name' : 'Pet name'} (optional)</label>
      <input id="name" type="text" maxLength={60} value={petName} onChange={(e) => setPetName(e.target.value)} />
      {memorial && (<><label htmlFor="dates">Dates (optional)</label><input id="dates" type="text" maxLength={40} placeholder="2011 – 2026" value={dates} onChange={(e) => setDates(e.target.value)} /></>)}

      <label>3. Style</label>
      <div className="styles">{styles.map((s) => <button key={s.id} type="button" aria-pressed={styleId === s.id} onClick={() => setStyleId(s.id)}>{s.name}</button>)}</div>

      <p><button className="btn" disabled={!files.length || !!busy} onClick={makePreview}>{preview ? 'Try another version' : 'Create my preview'}</button></p>
      {busy && <p className="muted" role="status">{busy}</p>}
      {error && <p className="warn" role="alert">{error}</p>}

      {preview && (
        <div className="preview">
          <img src={preview.url} alt="Portrait preview" />
          {preview.mock && <p className="warn">Test preview: the AI service is not connected yet.</p>}
          <p className="muted">Not quite right? Choose another style or try again ({preview.remaining} versions left). If the coat color or markings are off, we will fix it by hand after you order, free.</p>
          {prepaidCode && (
            <div>
              <h3>Where should we send it?</h3>
              {([['name', 'Full name'], ['address1', 'Street address'], ['address2', 'Apartment, suite (optional)'], ['city', 'City'], ['state', 'State (e.g. NY)'], ['zip', 'ZIP code'], ['email', 'Email for the shipping notice (optional)']] as const).map(([k, l]) => (
                <div key={k}><label htmlFor={`a-${k}`}>{l}</label><input id={`a-${k}`} type="text" value={address[k]} onChange={(e) => setAddress({ ...address, [k]: e.target.value })} /></div>
              ))}
            </div>
          )}
          {memorial && !prepaidCode && (<><label htmlFor="role">Who is this for?</label>
            <select id="role" value={buyerRole} onChange={(e) => setBuyerRole(e.target.value as 'owner' | 'gift')}><option value="owner">My own companion</option><option value="gift">A sympathy gift for someone else</option></select></>)}
          <p><button className="btn" disabled={!!busy} onClick={checkout}>{prepaidCode ? 'Send my portrait' : 'Order this portrait'}</button></p>
        </div>
      )}
    </div>
  );
}
