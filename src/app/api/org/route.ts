import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';

export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { name, logoUrl } = await req.json();
  const orgId = (session.user as any).orgId;
  const org = await db.org.update({ where: { id: orgId }, data: { name, logoUrl } });
  return NextResponse.json(org);
}
