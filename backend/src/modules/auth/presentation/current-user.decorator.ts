import { createParamDecorator, type ExecutionContext } from '@nestjs/common';

import type { AuthenticatedUser } from '../application/authenticated-user';
import { UnauthenticatedError } from '../application/errors';
import type { AuthenticatedRequest } from './authenticated-request';

/** Only valid on routes protected by `SessionAuthGuard`. */
export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthenticatedUser => {
    const { user } = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!user) throw new UnauthenticatedError('SESSION_NOT_FOUND');
    return user;
  },
);
