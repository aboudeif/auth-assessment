import type { UserRepository } from '../../../users/domain/user.repository';
import type { SessionRepository } from '../../domain/session.repository';
import {
  evaluateSession,
  isTouchDue,
  lifetimeFor,
  type SessionPolicyConfig,
  slideSessionExpiry,
} from '../../domain/session-policy';
import { type AuthenticatedUser, toAuthenticatedUser } from '../authenticated-user';
import { UnauthenticatedError, type UnauthenticatedReason } from '../errors';
import type { Clock } from '../ports/clock.port';
import type { SessionTokenGenerator } from '../ports/session-token-generator.port';

/**
 * The authorization decision for every protected request. Expiry is enforced here; the database
 * TTL index only cleans up and may lag behind.
 */
export class AuthenticateSessionUseCase {
  constructor(
    private readonly users: UserRepository,
    private readonly sessions: SessionRepository,
    private readonly tokens: SessionTokenGenerator,
    private readonly clock: Clock,
    private readonly policy: SessionPolicyConfig,
  ) {}

  async execute(rawToken: string): Promise<AuthenticatedUser> {
    const tokenHash = this.tokens.hashToken(rawToken);
    const session = await this.sessions.findByTokenHash(tokenHash);
    if (!session) throw new UnauthenticatedError('SESSION_NOT_FOUND');

    const now = this.clock.now();
    const status = evaluateSession(session, now);
    if (status !== 'active') {
      await this.sessions.deleteByTokenHash(tokenHash);
      throw new UnauthenticatedError(EXPIRY_REASON[status]);
    }

    const user = await this.users.findById(session.userId);
    if (!user) {
      await this.sessions.deleteByTokenHash(tokenHash);
      throw new UnauthenticatedError('USER_NOT_FOUND');
    }

    if (isTouchDue(session, now, this.policy.touchIntervalMs)) {
      await this.sessions.touch(session.id, {
        lastActivityAt: now,
        expiresAt: slideSessionExpiry(session, now, lifetimeFor(session.rememberMe, this.policy)),
      });
    }
    return toAuthenticatedUser(user);
  }
}

const EXPIRY_REASON: Record<'idle_expired' | 'absolute_expired', UnauthenticatedReason> = {
  idle_expired: 'SESSION_IDLE_EXPIRED',
  absolute_expired: 'SESSION_ABSOLUTE_EXPIRED',
};
