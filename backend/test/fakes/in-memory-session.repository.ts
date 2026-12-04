import type {
  NewSession,
  Session,
  SessionActivityUpdate,
} from '../../src/modules/auth/domain/session.entity';
import type { SessionRepository } from '../../src/modules/auth/domain/session.repository';

export class InMemorySessionRepository implements SessionRepository {
  private readonly sessions = new Map<string, Session>();
  private sequence = 0;

  get count(): number {
    return this.sessions.size;
  }

  create(newSession: NewSession): Promise<Session> {
    this.sequence += 1;
    const session: Session = { ...newSession, id: `session-${this.sequence}` };
    this.sessions.set(session.tokenHash, session);
    return Promise.resolve(session);
  }

  findByTokenHash(tokenHash: string): Promise<Session | null> {
    return Promise.resolve(this.sessions.get(tokenHash) ?? null);
  }

  touch(id: string, update: SessionActivityUpdate): Promise<void> {
    for (const [tokenHash, session] of this.sessions) {
      if (session.id === id) this.sessions.set(tokenHash, { ...session, ...update });
    }
    return Promise.resolve();
  }

  deleteByTokenHash(tokenHash: string): Promise<void> {
    this.sessions.delete(tokenHash);
    return Promise.resolve();
  }

  /** Test helper: read without going through the use case. */
  peek(tokenHash: string): Session | undefined {
    return this.sessions.get(tokenHash);
  }
}
