import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { db } from '@/lib/db';

export async function POST(req: NextRequest) {
  try {
    const { orgName, name, email, password, logo } = await req.json();
    if (!orgName || !name || !email || !password) return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
    const exists = await db.user.findUnique({ where: { email } });
    if (exists) return NextResponse.json({ error: 'Email already registered' }, { status: 409 });
    const org = await db.org.create({ data: { name: orgName, logoUrl: logo || null } });
    const passwordHash = await bcrypt.hash(password, 12);
    await db.user.create({ data: { orgId: org.id, name, email, passwordHash, role: 'owner' } });
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
