import { NextRequest, NextResponse } from 'next/server';
import { getSku } from '@/lib/catalog';
import { DEFAULT_ASSUMPTIONS } from '@/lib/economics';
import { generatePortrait } from '@/lib/gemini';
import { buildPrompt, STYLES } from '@/lib/styles';
import { getRecord, isId, newId, putFile, putRecord } from '@/lib/store';

const MAX_BYTES = 15 * 1024 * 1024;
const OK_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic'];

interface Upload { id: string; skuId: string; refIds: string[]; mimes: string[]; previews: number; }

// Step 1: POST multipart with photos -> creates an upload. Step 2: POST json {uploadId, styleId} -> one preview.
// Previews per upload are capped at the modeled count so AI spend per uploader matches the economics.
export async function POST(req: NextRequest) {
  const type = req.headers.get('content-type') ?? '';
  if (type.startsWith('multipart/form-data')) {
    const form = await req.formData();
    let sku;
    try { sku = getSku(String(form.get('skuId'))); } catch { return NextResponse.json({ error: 'unknown product' }, { status: 400 }); }
    const files = form.getAll('photos').filter((f): f is File => f instanceof File);
    if (files.length < 1 || files.length > sku.maxPhotos) return NextResponse.json({ error: `upload 1 to ${sku.maxPhotos} photos` }, { status: 400 });
    const upload: Upload = { id: newId(), skuId: sku.id, refIds: [], mimes: [], previews: 0 };
    for (const f of files) {
      if (!OK_TYPES.includes(f.type)) return NextResponse.json({ error: `unsupported file type ${f.type}` }, { status: 400 });
      if (f.size > MAX_BYTES) return NextResponse.json({ error: 'each photo must be under 15 MB' }, { status: 400 });
      const id = newId();
      await putFile(id, Buffer.from(await f.arrayBuffer()), f.type);
      upload.refIds.push(id);
      upload.mimes.push(f.type);
    }
    await putRecord('uploads', upload.id, upload);
    return NextResponse.json({ uploadId: upload.id });
  }

  const b = await req.json().catch(() => null);
  const uploadId = String(b?.uploadId ?? '');
  const styleId = String(b?.styleId ?? '');
  if (!isId(uploadId) || !STYLES.some((s) => s.id === styleId)) return NextResponse.json({ error: 'bad request' }, { status: 400 });
  const upload = await getRecord<Upload>('uploads', uploadId);
  if (!upload) return NextResponse.json({ error: 'upload not found' }, { status: 404 });
  if (upload.previews >= DEFAULT_ASSUMPTIONS.previewsPerUpload) return NextResponse.json({ error: 'preview limit reached for these photos. Contact us and we will re-proof by hand.' }, { status: 429 });

  const { readFile } = await import('node:fs/promises');
  const path = await import('node:path');
  const refs = await Promise.all(upload.refIds.map(async (id, i) => ({ mime: upload.mimes[i], data: await readFile(path.join(process.cwd(), process.env.DATA_DIR ?? '.data', 'files', id)) })));
  const sku = getSku(upload.skuId);
  try {
    const img = await generatePortrait(buildPrompt(styleId, { personAndPet: sku.line === 'person-pet' }), refs, String(b?.petName ?? 'Your portrait'));
    const previewId = newId();
    await putFile(previewId, img.data, img.mime);
    await putRecord('previews', previewId, { id: previewId, uploadId, styleId, mock: img.mock, createdAt: new Date().toISOString() });
    upload.previews += 1;
    await putRecord('uploads', upload.id, upload);
    return NextResponse.json({ previewId, url: `/api/file/${previewId}`, mock: img.mock, remaining: DEFAULT_ASSUMPTIONS.previewsPerUpload - upload.previews });
  } catch (e) {
    return NextResponse.json({ error: 'We could not create the portrait this time. Please try again or use a different photo.', detail: (e as Error).message.slice(0, 200) }, { status: 502 });
  }
}
