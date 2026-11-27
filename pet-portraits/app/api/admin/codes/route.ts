import { NextRequest, NextResponse } from 'next/server';
import { isAdmin } from '@/lib/adminAuth';
import { createBatch } from '@/lib/prepaid';

// Form POST from /admin: creates a prepaid code pack for a partner and opens its printable sheet.
export async function POST(req: NextRequest) {
  const form = await req.formData();
  const token = String(form.get('token') ?? '');
  if (!isAdmin(token)) return new NextResponse('not found', { status: 404 });
  try {
    const batch = await createBatch(String(form.get('partner') ?? ''), Number(form.get('count')));
    return NextResponse.redirect(new URL(`/admin/codes/${batch.id}?token=${encodeURIComponent(token)}`, req.url), 303);
  } catch (e) {
    return new NextResponse((e as Error).message, { status: 400 });
  }
}
