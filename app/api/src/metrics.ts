import { collectDefaultMetrics, Gauge, Histogram, Registry } from 'prom-client';
import type { Request, Response } from 'express';

export const registry = new Registry();

collectDefaultMetrics({
  register: registry,
  prefix: 'api_',
});

export const httpRequestDuration = new Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.05, 0.1, 0.3, 0.5, 1, 2, 5],
  registers: [registry],
});

export const bullActiveGauge = new Gauge({
  name: 'bullmq_active',
  help: 'Number of active BullMQ jobs',
  registers: [registry],
});

export const bullWaitingGauge = new Gauge({
  name: 'bullmq_waiting',
  help: 'Number of waiting BullMQ jobs',
  registers: [registry],
});

export const metricsHandler = async (_req: Request, res: Response) => {
  res.setHeader('Content-Type', registry.contentType);
  res.status(200).send(await registry.metrics());
};
