import { QueueEvents, Worker } from 'bullmq';
import IORedis from 'ioredis';
import { startTracing } from './tracing';

const redisUrl = process.env.REDIS_URL ?? 'redis://redis:6379';

const connection = new IORedis(redisUrl, {
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
});

async function bootstrap() {
  await startTracing();

  const worker = new Worker(
    'image-jobs',
    async (job) => {
      console.log(`Working on job ${job.id} of type ${job.name}`);
      await new Promise((resolve) => setTimeout(resolve, 1000));
      console.log(`Completed job ${job.id}`);
      return { processedAt: new Date().toISOString() };
    },
    {
      connection,
    },
  );

  worker.on('failed', (job, err) => {
    console.error(`Job ${job?.id} failed`, err);
  });

  const events = new QueueEvents('image-jobs', {
    connection,
  });

  events.on('waiting', ({ jobId }) => {
    console.log(`Job ${jobId} waiting`);
  });

  const shutdown = async () => {
    await Promise.allSettled([worker.close(), events.close(), connection.quit()]);
  };

  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}

bootstrap().catch((error) => {
  console.error('Worker failed to start', error);
  process.exit(1);
});
