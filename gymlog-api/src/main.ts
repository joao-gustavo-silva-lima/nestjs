import { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { configureApp } from './common/config/configure-app.js';

async function bootstrap() {
  let app: INestApplication | undefined;

  try {
    app = await NestFactory.create(AppModule);

    configureApp(app);

    await app.listen(process.env.PORT ?? 3000);
  } catch (error) {
    console.error('Application bootstrap failed:', error);

    await app?.close();

    process.exitCode = 1;
  }
}
await bootstrap();
