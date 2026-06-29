import { Queue, Worker, Job } from 'bullmq';
import IORedis from 'ioredis';

const connection = new IORedis(process.env.REDIS_URL || 'redis://localhost:6379', { maxRetriesPerRequest: null }) as any;

export const pdfQueue = new Queue('pdf-generation', { connection });

export interface PdfJobData {
  jobId: string;
  orgId: string;
  members: { id: string; name: string; role?: string; department?: string; photo?: string }[];
  templateConfig: Record<string, unknown>;
  layout: string;
  orgName: string;
  orgLogo?: string;
}

// Worker — only runs in worker process, not in Next.js edge/serverless
export function startPdfWorker() {
  return new Worker<PdfJobData>('pdf-generation', async (job: Job<PdfJobData>) => {
    const { db } = await import('./db');
    const { generateBulkPDF } = await import('./pdf/renderer');
    const { r2 } = await import('./storage');
    const { PutObjectCommand } = await import('@aws-sdk/client-s3');

    await db.job.update({ where: { id: job.data.jobId }, data: { status: 'processing' } });

    const cardsData = job.data.members.map(m => ({
      studentName: m.name, studentId: m.id,
      class: [m.role, m.department].filter(Boolean).join(' · '),
      photo: m.photo || '',
      schoolName: job.data.orgName,
      schoolLogo: job.data.orgLogo || '',
      schoolId: '', branchId: '',
    }));

    const blob = await generateBulkPDF(cardsData, job.data.templateConfig as any, { preset: job.data.layout as any });
    const buffer = Buffer.from(await blob.arrayBuffer());
    const key = `jobs/${job.data.jobId}/cards.pdf`;

    await r2.send(new PutObjectCommand({
      Bucket: process.env.R2_BUCKET!,
      Key: key,
      Body: buffer,
      ContentType: 'application/pdf',
    }));

    await db.job.update({ where: { id: job.data.jobId }, data: { status: 'done', pdfUrl: key } });
  }, { connection });
}
