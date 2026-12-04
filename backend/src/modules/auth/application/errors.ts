import { CodedError } from '../../../shared/errors/coded-error';
import { ERROR_CODES } from '../../../shared/errors/error-codes';

/** Same error for unknown email and wrong password (no account enumeration). */
export class InvalidCredentialsError extends CodedError {
  constructor() {
    super(ERROR_CODES.INVALID_CREDENTIALS);
  }
}

export type UnauthenticatedReason =
  'SESSION_NOT_FOUND' | 'SESSION_IDLE_EXPIRED' | 'SESSION_ABSOLUTE_EXPIRED' | 'USER_NOT_FOUND';

/** `reason` is for server-side logs only; clients always see the same response. */
export class UnauthenticatedError extends CodedError {
  constructor(readonly reason: UnauthenticatedReason) {
    super(ERROR_CODES.UNAUTHENTICATED);
  }
}
