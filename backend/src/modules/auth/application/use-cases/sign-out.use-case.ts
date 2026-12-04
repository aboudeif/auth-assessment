import type { SessionRepository } from '../../domain/session.repository';
import type { SessionTokenGenerator } from '../ports/session-token-generator.port';

export class SignOutUseCase {
  constructor(
    private readonly sessions: SessionRepository,
    private readonly tokens: SessionTokenGenerator,
  ) {}

  /** Idempotent: signing out an unknown or already revoked session succeeds. */
  async execute(rawToken: string): Promise<void> {
    await this.sessions.deleteByTokenHash(this.tokens.hashToken(rawToken));
  }
}
