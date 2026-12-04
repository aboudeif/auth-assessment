import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';

import { UnauthenticatedError } from '../modules/auth/application/errors';
import { ERROR_CODES } from '../shared/errors/error-codes';
import { type ApiErrorBody, mapErrorToResponse } from './error-mapper';

const SECURITY_RELEVANT_CODES: ReadonlySet<string> = new Set([
  ERROR_CODES.INVALID_CREDENTIALS,
  ERROR_CODES.UNAUTHENTICATED,
  ERROR_CODES.FORBIDDEN_ORIGIN,
  ERROR_CODES.RATE_LIMITED,
]);

/** Turns every error into the stable `ApiError` contract and logs it appropriately. */
@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const request = http.getRequest<Request>();
    const body = mapErrorToResponse(exception);
    this.log(exception, body, request);
    http.getResponse<Response>().status(body.statusCode).json(body);
  }

  private log(exception: unknown, body: ApiErrorBody, request: Request): void {
    const context = { method: request.method, path: request.path, code: body.code };
    if (body.statusCode >= HttpStatus.INTERNAL_SERVER_ERROR) {
      const stack = exception instanceof Error ? exception.stack : undefined;
      this.logger.error({ event: 'request.failed', ...context, stack });
    } else if (SECURITY_RELEVANT_CODES.has(body.code)) {
      const reason = exception instanceof UnauthenticatedError ? exception.reason : undefined;
      this.logger.warn({ event: 'security.denied', ...context, reason, ip: request.ip });
    }
  }
}
