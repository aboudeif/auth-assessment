import { HttpException, HttpStatus, NotFoundException } from '@nestjs/common';

import { InvalidCredentialsError, UnauthenticatedError } from '../modules/auth/application/errors';
import { EmailAlreadyExistsError, PolicyViolationError } from '../modules/users/domain/errors';
import { mapErrorToResponse } from './error-mapper';
import { ForbiddenOriginError } from './forbidden-origin.error';

describe('mapErrorToResponse', () => {
  it.each([
    ['invalid credentials', new InvalidCredentialsError(), 401, 'INVALID_CREDENTIALS'],
    ['duplicate email', new EmailAlreadyExistsError(), 409, 'EMAIL_ALREADY_EXISTS'],
    ['forbidden origin', new ForbiddenOriginError(), 403, 'FORBIDDEN_ORIGIN'],
    ['unauthenticated', new UnauthenticatedError('SESSION_NOT_FOUND'), 401, 'UNAUTHENTICATED'],
  ])('maps %s to a stable code and status', (_label, error, statusCode, code) => {
    expect(mapErrorToResponse(error)).toMatchObject({ statusCode, code });
  });

  it('never reveals why a session was rejected', () => {
    const body = mapErrorToResponse(new UnauthenticatedError('SESSION_IDLE_EXPIRED'));

    expect(JSON.stringify(body)).not.toContain('IDLE');
    expect(body).not.toHaveProperty('reason');
  });

  it('includes field violation codes for policy violations', () => {
    const body = mapErrorToResponse(new PolicyViolationError({ password: ['PASSWORD_TOO_SHORT'] }));

    expect(body).toMatchObject({
      statusCode: 400,
      code: 'VALIDATION_FAILED',
      details: { password: ['PASSWORD_TOO_SHORT'] },
    });
  });

  it('maps framework HTTP exceptions', () => {
    expect(mapErrorToResponse(new NotFoundException())).toMatchObject({ code: 'NOT_FOUND' });
    expect(
      mapErrorToResponse(new HttpException('slow down', HttpStatus.TOO_MANY_REQUESTS)),
    ).toMatchObject({ statusCode: 429, code: 'RATE_LIMITED' });
  });

  it('maps middleware errors such as body-parser failures by their status', () => {
    expect(mapErrorToResponse({ status: 413 })).toMatchObject({ code: 'PAYLOAD_TOO_LARGE' });
    expect(mapErrorToResponse({ status: 400, type: 'entity.parse.failed' })).toMatchObject({
      statusCode: 400,
      code: 'VALIDATION_FAILED',
    });
  });

  it('hides unexpected errors behind a generic 500', () => {
    const body = mapErrorToResponse(new Error('mongodb://user:secret@host failed'));

    expect(body).toMatchObject({ statusCode: 500, code: 'INTERNAL_ERROR' });
    expect(JSON.stringify(body)).not.toContain('secret');
  });
});
