import { NextResponse } from 'next/server';
import { getFile } from '@/lib/store';

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const f = await getFile((await params).id);
  if (!f) return new NextResponse('not found', { status: 404 });
  return new NextResponse(new Uint8Array(f.buf), { headers: { 'content-type': f.mime, 'cache-control': 'private, max-age=86400', 'x-content-type-options': 'nosniff' } });
}
