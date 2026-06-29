import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const orgId = (session.user as any).orgId;
  const jobs = await db.job.findMany({ where: { orgId }, orderBy: { createdAt: 'desc' }, take: 50 });
  return NextResponse.json(jobs);
}

async function generatePdf(jobId: string, orgId: string, members: any[], templateConfig: any, layout: string, orgName: string, orgLogo?: string) {
  await db.job.update({ where: { id: jobId }, data: { status: 'processing' } });

  try {
    const { generateBulkPDF } = await import('@/components/PDFRenderer');

    const cardsData = members.map((m: any) => ({
      studentName: m.name,
      studentId: m.id,
      class: [m.role, m.department].filter(Boolean).join(' · '),
      photo: m.photo || '',
      schoolName: orgName,
      schoolLogo: orgLogo || '',
      schoolId: '', branchId: '',
    }));

    const blob = await generateBulkPDF(cardsData, templateConfig, { preset: layout as any });
    const buffer = Buffer.from(await blob.arrayBuffer());

    const { writeFileSync, mkdirSync } = await import('fs');
    const { join } = await import('path');
    const dir = join('/tmp', 'smartcard-jobs');
    mkdirSync(dir, { recursive: true });
    const filePath = join(dir, `${jobId}.pdf`);
    writeFileSync(filePath, buffer);

    await db.job.update({ where: { id: jobId }, data: { status: 'done', pdfUrl: `local://${filePath}` } });
  } catch (e: any) {
    await db.job.update({ where: { id: jobId }, data: { status: 'failed', errorMsg: e.message } });
  }
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const orgId = (session.user as any).orgId;
  let { layout, members, templateConfig } = await req.json();

  if (!members) {
    members = await db.member.findMany({
      where: { orgId },
      select: { name: true, role: true, department: true, photoUrl: true, id: true }
    });
    members = members.map((m: any) => ({
      name: m.name,
      role: m.role,
      department: m.department,
      photo: m.photoUrl,
      id: m.id
    }));
  }

  const job = await db.job.create({ data: { orgId, cardCount: members?.length ?? 0, status: 'pending' } });

  let enqueued = false;
  try {
    const { pdfQueue } = await import('@/lib/queue');
    await pdfQueue.add('generate', { 
      jobId: job.id, 
      orgId, 
      members: members ?? [], 
      templateConfig: templateConfig ?? {}, 
      layout: layout ?? 'a4-5up', 
      orgName: (session.user as any).orgName, 
      orgLogo: (session.user as any).orgLogo 
    });
    enqueued = true;
  } catch { /* Redis not available — will process inline */ }

  if (!enqueued) {
    generatePdf(job.id, orgId, members ?? [], templateConfig ?? {}, layout ?? 'a4-5up', (session.user as any).orgName, (session.user as any).orgLogo);
  }

  return NextResponse.json(job, { status: 201 });
}
