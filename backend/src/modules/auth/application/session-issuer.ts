import type { SessionRepository } from '../domain/session.repository';
import {
  createSessionWindow,
  lifetimeFor,
  type SessionPolicyConfig,
} from '../domain/session-policy';
import type { Clock } from './ports/clock.port';
import type { SessionTokenGenerator } from './ports/session-token-generator.port';

export interface IssuedSession {
  /** Raw token for the cookie. */
  readonly token: string;
  readonly expiresAt: Date;
  readonly absoluteExpiresAt: Date;
  readonly rememberMe: boolean;
}

/** Creates a fresh session (new token every time: no session fixation). */
export class SessionIssuer {
  constructor(
    private readonly sessions: SessionRepository,
    private readonly tokens: SessionTokenGenerator,
    private readonly clock: Clock,
    private readonly policy: SessionPolicyConfig,
  ) {}

  async issue(userId: string, rememberMe: boolean): Promise<IssuedSession> {
    const now = this.clock.now();
    const { token, tokenHash } = this.tokens.generate();
    const window = createSessionWindow(now, lifetimeFor(rememberMe, this.policy));
    await this.sessions.create({
      userId,
      tokenHash,
      createdAt: now,
      lastActivityAt: now,
      expiresAt: window.expiresAt,
      absoluteExpiresAt: window.absoluteExpiresAt,
      rememberMe,
    });
    return { token, ...window, rememberMe };
  }
}
