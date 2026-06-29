import { startPdfWorker } from './queue';

console.log('Starting PDF Worker...');
const worker = startPdfWorker();

worker.on('completed', (job) => {
  console.log(`Job ${job.id} completed`);
});

worker.on('failed', (job, err) => {
  console.error(`Job ${job?.id} failed:`, err);
});

console.log('Worker is running and waiting for jobs.');
