import type { User } from '../domain/user.entity';
import type { UserRecord } from './user.schema';

export function toUser(record: UserRecord): User {
  return {
    id: record._id.toString(),
    email: record.email,
    name: record.name,
    passwordHash: record.passwordHash,
    createdAt: record.createdAt,
  };
}
