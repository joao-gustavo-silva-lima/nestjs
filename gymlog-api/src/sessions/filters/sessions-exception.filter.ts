import { ArgumentsHost, Catch, ExceptionFilter } from '@nestjs/common';
import { SessionExceedsDailyVolumeError } from '../errors/domain/session-exceeds-daily-volume.error.js';
import { SessionInFutureError } from '../errors/domain/session-in-future.error.js';
import { SessionNotFoundError } from '../errors/domain/session-not-found.error.js';
import { SessionPhysiologicalIncoherenceError } from '../errors/domain/session-physiological-incoherence.error.js';
import { SessionTooOldForMutationError } from '../errors/domain/session-too-old-for-mutation.error.js';

@Catch(
  SessionInFutureError,
  SessionNotFoundError,
  SessionTooOldForMutationError,
  SessionExceedsDailyVolumeError,
  SessionPhysiologicalIncoherenceError,
)
export class SessionsExceptionFilter implements ExceptionFilter {
  private readonly mappedStatus = new Map<Function, number>([
    [SessionInFutureError, 422],
    [SessionNotFoundError, 404],
    [SessionTooOldForMutationError, 422],
    [SessionExceedsDailyVolumeError, 422],
    [SessionPhysiologicalIncoherenceError, 422],
  ]);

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
    const status = this.mappedStatus.get(exception.constructor);

    response.status(status).json({
      ...details,
      statusCode: status,
    });
  }
}
