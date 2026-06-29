import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const orgId = (session.user as any).orgId;

  const { members } = await req.json();
  if (!Array.isArray(members)) return NextResponse.json({ error: 'Invalid members data' }, { status: 400 });

  try {
    const created = await db.$transaction(
      members.map((m: any) =>
        db.member.create({
          data: {
            orgId,
            name: m.name,
            email: m.email || null,
            role: m.role || null,
            department: m.department || null,
            photoUrl: m.photoUrl || null,
          },
        })
      )
    );
    return NextResponse.json({ count: created.length }, { status: 201 });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
