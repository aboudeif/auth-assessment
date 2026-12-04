import type { Session } from '../domain/session.entity';
import type { SessionRecord } from './session.schema';

export function toSession(record: SessionRecord): Session {
  return {
    id: record._id.toString(),
    userId: record.userId.toString(),
    tokenHash: record.tokenHash,
    createdAt: record.createdAt,
    lastActivityAt: record.lastActivityAt,
    expiresAt: record.expiresAt,
    absoluteExpiresAt: record.absoluteExpiresAt,
    rememberMe: record.rememberMe,
  };
}
