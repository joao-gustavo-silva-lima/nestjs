import { CallHandler, ExecutionContext, NestInterceptor } from '@nestjs/common';
import { Response } from 'express';
import { Observable, tap } from 'rxjs';

export class ResponseTimeInterceptor implements NestInterceptor {
  intercept(
    context: ExecutionContext,
    next: CallHandler<any>,
  ): Observable<any> | Promise<Observable<any>> {
    const res = context.switchToHttp().getResponse<Response>();
    const initialTime = performance.now();

    return next.handle().pipe(
      tap(() => {
        const responseTime = performance.now() - initialTime;

        res.setHeader('X-Response-Time', `${responseTime.toFixed(2)}ms`);
      }),
    );
  }
}
