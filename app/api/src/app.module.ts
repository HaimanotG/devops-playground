import { Module, OnModuleInit } from '@nestjs/common';
import { JobsController } from './jobs.controller';
import { imageQueue, initBullMetrics } from './bullmq';
import { QUEUE_TOKEN } from './queue.constants';

@Module({
  controllers: [JobsController],
  providers: [
    {
      provide: QUEUE_TOKEN,
      useValue: imageQueue,
    },
  ],
})
export class AppModule implements OnModuleInit {
  async onModuleInit() {
    await initBullMetrics();
  }
}
