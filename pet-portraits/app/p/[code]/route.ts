import { NextRequest, NextResponse } from 'next/server';
import { findPartner } from '@/lib/partners';

// QR-card target. Stores the partner code for 30 days and sends the visitor to the right starting page.
export async function GET(req: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const p = findPartner((await params).code);
  const dest = new URL(p?.kind === 'clinic' || p?.kind === 'aftercare' ? '/#memorial' : '/', req.url);
  const res = NextResponse.redirect(dest);
  if (p) res.cookies.set('ref', p.code, { maxAge: 60 * 60 * 24 * 30, httpOnly: true, sameSite: 'lax', path: '/' });
  return res;
}
