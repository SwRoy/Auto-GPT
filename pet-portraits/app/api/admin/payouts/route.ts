import { NextRequest, NextResponse } from 'next/server';
import { isAdmin } from '@/lib/adminAuth';
import { listOrders } from '@/lib/orders';
import { payoutLines, toCsv } from '@/lib/payouts';

export async function GET(req: NextRequest) {
  if (!isAdmin(req.nextUrl.searchParams.get('token'))) return new NextResponse('not found', { status: 404 });
  return new NextResponse(toCsv(payoutLines(await listOrders())), { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': 'attachment; filename="partner-payouts.csv"' } });
}
