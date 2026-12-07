import {
  BadRequestException,
  INestApplication,
  ValidationPipe,
} from '@nestjs/common';
import { GlobalExceptionFilter } from '../http/filters/global-exception.filter.js';

export function configureApp(app: INestApplication) {
  app.useGlobalFilters(new GlobalExceptionFilter());
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      exceptionFactory: (errors) => {
        if (process.env.NODE_ENV === 'test') {
          console.dir(errors, { depth: null });
        }

        return new BadRequestException(errors);
      },
    }),
  );
}
