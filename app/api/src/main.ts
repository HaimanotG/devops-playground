import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import * as bodyParser from 'body-parser';
import { AppModule } from './app.module';
import { startTracing } from './tracing';

async function bootstrap() {
  await startTracing();

  const app = await NestFactory.create(AppModule, {
    bufferLogs: true,
  });

  app.use(bodyParser.json());

  const port = process.env.PORT ?? 4000;
  await app.listen(port);

  console.log(`API listening on port ${port}`);
}

bootstrap().catch((error) => {
  console.error('Failed to bootstrap application', error);
  process.exit(1);
});
