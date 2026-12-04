import type { NewSession, Session, SessionActivityUpdate } from './session.entity';

export interface SessionRepository {
  create(session: NewSession): Promise<Session>;
  findByTokenHash(tokenHash: string): Promise<Session | null>;
  touch(id: string, update: SessionActivityUpdate): Promise<void>;
  /** Idempotent: deleting a missing session is not an error. */
  deleteByTokenHash(tokenHash: string): Promise<void>;
}
