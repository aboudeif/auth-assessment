import type { ErrorCode } from '../shared/errors/error-codes';

/**
 * Developer-facing English fallback only. Clients must branch on `code` and translate it
 * themselves; this text is never the contract.
 */
export const ERROR_MESSAGES: Readonly<Record<ErrorCode, string>> = {
  VALIDATION_FAILED: 'The request is invalid.',
  EMAIL_ALREADY_EXISTS: 'An account with this email already exists.',
  INVALID_CREDENTIALS: 'Invalid credentials.',
  UNAUTHENTICATED: 'Authentication is required.',
  FORBIDDEN_ORIGIN: 'The request origin is not allowed.',
  RATE_LIMITED: 'Too many requests.',
  NOT_FOUND: 'Resource not found.',
  PAYLOAD_TOO_LARGE: 'The request body is too large.',
  BAD_REQUEST: 'Bad request.',
  SERVICE_UNAVAILABLE: 'The service is temporarily unavailable.',
  INTERNAL_ERROR: 'Internal server error.',
};
