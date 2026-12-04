import { isValidObjectId, type Model, Types } from 'mongoose';

import type { NewSession, Session, SessionActivityUpdate } from '../domain/session.entity';
import type { SessionRepository } from '../domain/session.repository';
import { toSession } from './session.mapper';
import type { SessionDocument, SessionRecord } from './session.schema';

export class MongooseSessionRepository implements SessionRepository {
  constructor(private readonly model: Model<SessionDocument>) {}

  async create(session: NewSession): Promise<Session> {
    const created = await this.model.create({
      ...session,
      userId: new Types.ObjectId(session.userId),
    });
    return toSession(created.toObject() as SessionRecord);
  }

  async findByTokenHash(tokenHash: string): Promise<Session | null> {
    const record = await this.model.findOne({ tokenHash }).lean<SessionRecord>().exec();
    return record ? toSession(record) : null;
  }

  async touch(id: string, update: SessionActivityUpdate): Promise<void> {
    if (!isValidObjectId(id)) return;
    await this.model.updateOne({ _id: id }, { $set: update }).exec();
  }

  async deleteByTokenHash(tokenHash: string): Promise<void> {
    await this.model.deleteOne({ tokenHash }).exec();
  }
}
