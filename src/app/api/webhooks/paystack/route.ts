import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { db } from '@/lib/db';

export async function POST(req: NextRequest) {
  const body = await req.text();
  const sig = req.headers.get('x-paystack-signature') ?? '';
  const expected = crypto.createHmac('sha512', process.env.PAYSTACK_SECRET_KEY!).update(body).digest('hex');
  if (sig !== expected) return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });

  const event = JSON.parse(body);
  if (event.event === 'charge.success') {
    const ref = event.data.reference as string;
    await db.order.updateMany({ where: { paystackRef: ref }, data: { status: 'paid' } });
  }
  return NextResponse.json({ ok: true });
}
