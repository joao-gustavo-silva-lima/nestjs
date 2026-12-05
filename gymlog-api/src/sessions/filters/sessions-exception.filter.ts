import { ArgumentsHost, Catch, ExceptionFilter } from '@nestjs/common';
import { SessionExceedsDailyVolumeError } from '../errors/domain/session-exceeds-daily-volume.error.js';
import { SessionInFutureError } from '../errors/domain/session-in-future.error.js';
import { SessionPhysiologicalIncoherenceError } from '../errors/domain/session-physiological-incoherence.error.js';

@Catch(
  SessionInFutureError,
  SessionExceedsDailyVolumeError,
  SessionPhysiologicalIncoherenceError,
)
export class SessionsExceptionFilter implements ExceptionFilter {
  catch(exception: Error & { readonly code: string }, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const request = ctx.getRequest();
    const response = ctx.getResponse();

    const details = {
      error: exception.code,
      path: request.originalUrl,
      message: exception.message,
      timestamp: new Date().toISOString(),
    };

    if (
      exception instanceof SessionInFutureError ||
      exception instanceof SessionExceedsDailyVolumeError ||
      exception instanceof SessionPhysiologicalIncoherenceError
    ) {
      response.status(422).json({
        ...details,
        statusCode: 422,
      });
      return;
    }
  }
}
