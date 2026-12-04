import { CodedError } from '../../../shared/errors/coded-error';
import { ERROR_CODES } from '../../../shared/errors/error-codes';

/** Field name -> violation codes (e.g. `PASSWORD_TOO_SHORT`). */
export type FieldViolations = Readonly<Record<string, readonly string[]>>;

export class PolicyViolationError extends CodedError {
  constructor(readonly details: FieldViolations) {
    super(ERROR_CODES.VALIDATION_FAILED);
  }
}

export class EmailAlreadyExistsError extends CodedError {
  constructor() {
    super(ERROR_CODES.EMAIL_ALREADY_EXISTS);
  }
}
