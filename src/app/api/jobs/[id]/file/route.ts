import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';

export async function GET(_: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const job = await db.job.findUnique({ where: { id: params.id } });
  if (!job || job.orgId !== (session.user as any).orgId) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  if (!job.pdfUrl?.startsWith('local://')) return NextResponse.json({ error: 'Not available' }, { status: 400 });

  const { readFileSync } = await import('fs');
  const filePath = job.pdfUrl.slice(7);
  const buffer = readFileSync(filePath);
  return new NextResponse(buffer, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="ID_Cards_${job.id}.pdf"`,
    },
  });
}
