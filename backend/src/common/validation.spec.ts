import type { ValidationError } from 'class-validator';

import { toValidationFailure } from './validation';

describe('toValidationFailure', () => {
  it('turns class-validator errors into field violation codes', () => {
    const errors = [
      { property: 'email', constraints: { isString: 'email must be a string' } },
      { property: 'isAdmin', constraints: { whitelistValidation: 'should not exist' } },
      { property: 'rememberMe', constraints: { somethingNew: 'x' } },
    ] as ValidationError[];

    const failure = toValidationFailure(errors);

    expect(failure.code).toBe('VALIDATION_FAILED');
    expect(failure.details).toEqual({
      email: ['MUST_BE_STRING'],
      isAdmin: ['UNEXPECTED_PROPERTY'],
      rememberMe: ['INVALID'],
    });
  });
});
