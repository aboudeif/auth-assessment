import { CodedError } from '../shared/errors/coded-error';
import { ERROR_CODES } from '../shared/errors/error-codes';

export class ForbiddenOriginError extends CodedError {
  constructor() {
    super(ERROR_CODES.FORBIDDEN_ORIGIN);
  }
}
