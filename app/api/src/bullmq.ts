import { Queue, QueueEvents } from 'bullmq';
import IORedis from 'ioredis';
import { bullActiveGauge, bullWaitingGauge } from './metrics';

const redisUrl = process.env.REDIS_URL ?? 'redis://redis:6379';

const connection = new IORedis(redisUrl, {
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
});

export const imageQueue = new Queue('image-jobs', {
  connection,
});

const queueEvents = new QueueEvents('image-jobs', {
  connection,
});

const refreshGauges = async () => {
  try {
    const counts = await imageQueue.getJobCounts('active', 'waiting');
    bullActiveGauge.set(counts.active ?? 0);
    bullWaitingGauge.set(counts.waiting ?? 0);
  } catch (error) {
    // Avoid throwing inside interval; just log the error.
    console.error('Failed to refresh BullMQ gauges', error);
  }
};

queueEvents.on('waiting', refreshGauges);
queueEvents.on('completed', refreshGauges);
queueEvents.on('active', refreshGauges);
queueEvents.on('failed', refreshGauges);
queueEvents.on('stalled', refreshGauges);

export const initBullMetrics = async () => {
  await imageQueue.waitUntilReady();
  await refreshGauges();
  const timer = setInterval(refreshGauges, 5000);
  timer.unref();
};

process.on('SIGTERM', async () => {
  await Promise.allSettled([queueEvents.close(), imageQueue.close(), connection.quit()]);
});

process.on('SIGINT', async () => {
  await Promise.allSettled([queueEvents.close(), imageQueue.close(), connection.quit()]);
});
