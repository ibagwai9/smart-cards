import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const orgId = (session.user as any).orgId;
  const invites = await db.invite.findMany({
    where: { orgId },
    include: { member: true },
    orderBy: { createdAt: 'desc' },
  });
  return NextResponse.json(invites);
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const orgId = (session.user as any).orgId;
  const { email } = await req.json().catch(() => ({}));
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days
  const invite = await db.invite.create({
    data: { orgId, email: email || null, expiresAt },
  });
  return NextResponse.json(invite, { status: 201 });
}
