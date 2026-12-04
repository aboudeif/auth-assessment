import { type CanActivate, type ExecutionContext, Inject, Injectable } from '@nestjs/common';
import type { Request } from 'express';

import type { AppConfig } from '../config/app-config';
import { APP_CONFIG } from '../config/app-config.token';
import { ForbiddenOriginError } from './forbidden-origin.error';

const SAFE_METHODS: ReadonlySet<string> = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * CSRF defence in depth (with SameSite=Strict): every state-changing request must carry an
 * allowed Origin. A missing Origin is rejected; browsers always send it on cross-site POSTs.
 */
@Injectable()
export class OriginGuard implements CanActivate {
  private readonly allowedOrigins: ReadonlySet<string>;

  constructor(@Inject(APP_CONFIG) config: AppConfig) {
    this.allowedOrigins = new Set(config.cors.origins);
  }

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    if (SAFE_METHODS.has(request.method)) return true;

    const { origin } = request.headers;
    if (typeof origin !== 'string' || !this.allowedOrigins.has(origin)) {
      throw new ForbiddenOriginError();
    }
    return true;
  }
}
