import { ArgumentsHost, Catch, ExceptionFilter } from '@nestjs/common';
import { UnauthorizedError } from '../../errors/application/unauthorized.error.js';

@Catch(UnauthorizedError)
export class UnauthorizedExceptionFilter implements ExceptionFilter {
  catch(exception: any, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const request = ctx.getRequest();
    const response = ctx.getResponse();

    response.status(401).json({
      error: exception.code,
      path: request.originalUrl,
      message: exception.message,
      timestamp: new Date().toISOString(),
      statusCode: 401,
    });
  }
}
