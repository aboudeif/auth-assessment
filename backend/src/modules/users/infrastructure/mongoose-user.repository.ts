import { isValidObjectId, type Model } from 'mongoose';

import { isDuplicateKeyError } from '../../../shared/mongo-errors';
import { EmailAlreadyExistsError } from '../domain/errors';
import type { NewUser, User } from '../domain/user.entity';
import type { UserRepository } from '../domain/user.repository';
import { toUser } from './user.mapper';
import type { UserDocument, UserRecord } from './user.schema';

export class MongooseUserRepository implements UserRepository {
  constructor(private readonly model: Model<UserDocument>) {}

  async findById(id: string): Promise<User | null> {
    if (!isValidObjectId(id)) return null;
    const record = await this.model.findById(id).lean<UserRecord>().exec();
    return record ? toUser(record) : null;
  }

  async findByEmail(email: string): Promise<User | null> {
    const record = await this.model.findOne({ email }).lean<UserRecord>().exec();
    return record ? toUser(record) : null;
  }

  async create(user: NewUser): Promise<User> {
    try {
      const created = await this.model.create(user);
      return toUser(created.toObject() as UserRecord);
    } catch (error) {
      if (isDuplicateKeyError(error)) throw new EmailAlreadyExistsError();
      throw error;
    }
  }
}
