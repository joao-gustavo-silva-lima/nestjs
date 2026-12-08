import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { type Request } from 'express';
import { Observable } from 'rxjs';
import { UnauthorizedError } from '../../errors/application/unauthorized.error.js';

@Injectable()
export class AuthorizationGuard implements CanActivate {
  canActivate(
    context: ExecutionContext,
  ): boolean | Promise<boolean> | Observable<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const apiKey = request.headers['x-api-key'];
    const isAuthorized = apiKey === process.env.API_KEY!;

    if (!isAuthorized) {
      throw new UnauthorizedError();
    }

    return true;
  }
}
