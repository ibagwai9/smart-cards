import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';
import { getDownloadUrl } from '@/lib/storage';

export async function GET(_: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const job = await db.job.findUnique({ where: { id: params.id } });
  if (!job || job.orgId !== (session.user as any).orgId) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  if (!job.pdfUrl) return NextResponse.json({ error: 'PDF not ready' }, { status: 400 });

  let url: string;
  if (job.pdfUrl.startsWith('local://')) {
    url = `/api/jobs/${job.id}/file`;
  } else {
    url = await getDownloadUrl(job.pdfUrl);
  }
  return NextResponse.json({ url });
}
