import { ValidationPipe } from '@nestjs/common';
import type { ValidationError } from 'class-validator';

import { PolicyViolationError } from '../modules/users/domain/errors';

const CODE_BY_CONSTRAINT: Readonly<Record<string, string>> = {
  isString: 'MUST_BE_STRING',
  isBoolean: 'MUST_BE_BOOLEAN',
  whitelistValidation: 'UNEXPECTED_PROPERTY',
};
const FALLBACK_CODE = 'INVALID';

function toViolationCodes(error: ValidationError): string[] {
  const constraints = Object.keys(error.constraints ?? {});
  return constraints.map((constraint) => CODE_BY_CONSTRAINT[constraint] ?? FALLBACK_CODE);
}

/** Converts class-validator output into the same error the domain policy raises. */
export function toValidationFailure(errors: ValidationError[]): PolicyViolationError {
  const details = Object.fromEntries(
    errors.map((error) => [error.property, toViolationCodes(error)]),
  );
  return new PolicyViolationError(details);
}

/**
 * Whitelisting drops unknown fields silently by default; forbidding them instead turns
 * mass-assignment attempts into explicit errors. Type checks also stop NoSQL operator objects.
 */
export function createValidationPipe(): ValidationPipe {
  return new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    exceptionFactory: toValidationFailure,
  });
}
