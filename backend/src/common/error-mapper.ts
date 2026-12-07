import { HttpException, HttpStatus } from '@nestjs/common';

import { PolicyViolationError } from '../modules/users/domain/errors';
import { CodedError } from '../shared/errors/coded-error';
import { ERROR_CODES, type ErrorCode } from '../shared/errors/error-codes';
import { ERROR_MESSAGES } from './error-messages';

export interface ApiErrorBody {
  readonly statusCode: number;
  readonly code: ErrorCode;
  readonly message: string;
  readonly details?: Readonly<Record<string, readonly string[]>>;
}

/** The only place that knows which HTTP status each stable code maps to. */
const STATUS_BY_CODE: Readonly<Record<ErrorCode, HttpStatus>> = {
  VALIDATION_FAILED: HttpStatus.BAD_REQUEST,
  EMAIL_ALREADY_EXISTS: HttpStatus.CONFLICT,
  INVALID_CREDENTIALS: HttpStatus.UNAUTHORIZED,
  UNAUTHENTICATED: HttpStatus.UNAUTHORIZED,
  FORBIDDEN_ORIGIN: HttpStatus.FORBIDDEN,
  RATE_LIMITED: HttpStatus.TOO_MANY_REQUESTS,
  NOT_FOUND: HttpStatus.NOT_FOUND,
  PAYLOAD_TOO_LARGE: HttpStatus.PAYLOAD_TOO_LARGE,
  BAD_REQUEST: HttpStatus.BAD_REQUEST,
  SERVICE_UNAVAILABLE: HttpStatus.SERVICE_UNAVAILABLE,
  INTERNAL_ERROR: HttpStatus.INTERNAL_SERVER_ERROR,
};

/** Never forwards the original message, stack or database details to the client. */
export function mapErrorToResponse(error: unknown): ApiErrorBody {
  if (error instanceof CodedError) {
    const details = error instanceof PolicyViolationError ? error.details : undefined;
    return buildBody(error.code, STATUS_BY_CODE[error.code], details);
  }
  const status = error instanceof HttpException ? error.getStatus() : extractHttpStatus(error);
  if (status !== undefined) return fromHttpStatus(status);
  return buildBody(ERROR_CODES.INTERNAL_ERROR, HttpStatus.INTERNAL_SERVER_ERROR);
}

function fromHttpStatus(status: number): ApiErrorBody {
  switch (status) {
    case HttpStatus.BAD_REQUEST:
      return buildBody(ERROR_CODES.VALIDATION_FAILED, status);
    case HttpStatus.NOT_FOUND:
      return buildBody(ERROR_CODES.NOT_FOUND, status);
    case HttpStatus.PAYLOAD_TOO_LARGE:
      return buildBody(ERROR_CODES.PAYLOAD_TOO_LARGE, status);
    case HttpStatus.TOO_MANY_REQUESTS:
      return buildBody(ERROR_CODES.RATE_LIMITED, status);
    case HttpStatus.SERVICE_UNAVAILABLE:
      return buildBody(ERROR_CODES.SERVICE_UNAVAILABLE, status);
    default:
      return status >= HttpStatus.INTERNAL_SERVER_ERROR
        ? buildBody(ERROR_CODES.INTERNAL_ERROR, status)
        : buildBody(ERROR_CODES.BAD_REQUEST, status);
  }
}

/** Errors raised by Express middleware (e.g. body-parser) carry a numeric `status`. */
function extractHttpStatus(error: unknown): number | undefined {
  if (typeof error !== 'object' || error === null) return undefined;
  const candidate =
    'status' in error ? error.status : 'statusCode' in error ? error.statusCode : null;
  return typeof candidate === 'number' && candidate >= HttpStatus.BAD_REQUEST
    ? candidate
    : undefined;
}

function buildBody(
  code: ErrorCode,
  statusCode: number,
  details?: ApiErrorBody['details'],
): ApiErrorBody {
  const body = { statusCode, code, message: ERROR_MESSAGES[code] };
  return details ? { ...body, details } : body;
}
