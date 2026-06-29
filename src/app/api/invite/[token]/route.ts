import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(_: NextRequest, { params }: { params: { token: string } }) {
  const invite = await db.invite.findUnique({
    where: { token: params.token },
    include: { org: { select: { name: true, logoUrl: true } } },
  });
  if (!invite) return NextResponse.json({ error: 'Invalid invite' }, { status: 404 });
  if (invite.usedAt) return NextResponse.json({ error: 'Invite already used' }, { status: 410 });
  if (invite.expiresAt < new Date()) return NextResponse.json({ error: 'Invite expired' }, { status: 410 });
  return NextResponse.json({ orgName: invite.org.name, orgLogo: invite.org.logoUrl, email: invite.email });
}

export async function POST(req: NextRequest, { params }: { params: { token: string } }) {
  const invite = await db.invite.findUnique({ where: { token: params.token } });
  if (!invite) return NextResponse.json({ error: 'Invalid invite' }, { status: 404 });
  if (invite.usedAt) return NextResponse.json({ error: 'Invite already used' }, { status: 410 });
  if (invite.expiresAt < new Date()) return NextResponse.json({ error: 'Invite expired' }, { status: 410 });

  const { name, email, role, department, photoUrl } = await req.json();
  if (!name || !email) return NextResponse.json({ error: 'name and email required' }, { status: 400 });

  const member = await db.$transaction(async (tx) => {
    const m = await tx.member.create({
      data: { orgId: invite.orgId, inviteId: invite.id, name, email, role, department, photoUrl },
    });
    await tx.invite.update({ where: { id: invite.id }, data: { usedAt: new Date() } });
    return m;
  });

  return NextResponse.json(member, { status: 201 });
}
