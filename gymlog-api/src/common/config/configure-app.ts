import {
  BadRequestException,
  INestApplication,
  ValidationPipe,
} from '@nestjs/common';
import { MissingEnvironmentVariablesError } from '../errors/infrastructure/missing-environment-variables.error.js';
import { GlobalExceptionFilter } from '../http/filters/global-exception.filter.js';
import { UnauthorizedExceptionFilter } from '../http/filters/unauthorized-exception.filter.js';
import { AuthorizationGuard } from '../http/guards/authorization.guard.js';
import { ResponseTimeInterceptor } from '../http/interceptors/response-time.interceptor.js';

const environmentVariables = ['API_KEY'];

export function configureApp(app: INestApplication) {
  app.useGlobalFilters(
    new GlobalExceptionFilter(),
    new UnauthorizedExceptionFilter(),
  );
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
  app.useGlobalGuards(new AuthorizationGuard());
  app.useGlobalInterceptors(new ResponseTimeInterceptor());

  const missingEnvironmentVariables = environmentVariables.filter(
    (variable) => process.env[variable] === undefined,
  );

  if (missingEnvironmentVariables.length > 0) {
    throw new MissingEnvironmentVariablesError(...missingEnvironmentVariables);
  }
}
