import { type CanActivate, type ExecutionContext, Injectable } from '@nestjs/common';
import type { Response } from 'express';

import { UnauthenticatedError } from '../application/errors';
import { AuthenticateSessionUseCase } from '../application/use-cases/authenticate-session.use-case';
import type { AuthenticatedRequest } from './authenticated-request';
import { SessionCookieService } from './session-cookie.service';

@Injectable()
export class SessionAuthGuard implements CanActivate {
  constructor(
    private readonly authenticateSession: AuthenticateSessionUseCase,
    private readonly cookies: SessionCookieService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const http = context.switchToHttp();
    const request = http.getRequest<AuthenticatedRequest>();
    const token = this.cookies.read(request);
    if (!token) throw new UnauthenticatedError('SESSION_NOT_FOUND');

    try {
      request.user = await this.authenticateSession.execute(token);
      return true;
    } catch (error) {
      if (error instanceof UnauthenticatedError) this.cookies.clear(http.getResponse<Response>());
      throw error;
    }
  }
}
