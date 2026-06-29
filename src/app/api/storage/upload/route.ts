import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getUploadUrl } from '@/lib/storage';

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { key, contentType } = await req.json();
  if (!key || !contentType) return NextResponse.json({ error: 'Missing key or contentType' }, { status: 400 });
  const url = await getUploadUrl(key, contentType);
  return NextResponse.json({ url });
}
