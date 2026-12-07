import type { Model } from 'mongoose';

import {
  MONGO_STARTUP_TIMEOUT_MS,
  MongoTestDatabase,
} from '../../../../test/support/mongo-test-database';
import { EmailAlreadyExistsError } from '../domain/errors';
import { MongooseUserRepository } from './mongoose-user.repository';
import { USER_MODEL_NAME, type UserDocument, UserSchema } from './user.schema';

const NEW_USER = { email: 'user@example.com', name: 'Abdallah', passwordHash: '$argon2id$x' };

describe('MongooseUserRepository (integration)', () => {
  let database: MongoTestDatabase;
  let model: Model<UserDocument>;
  let repository: MongooseUserRepository;

  beforeAll(async () => {
    database = await MongoTestDatabase.start();
    model = database.connection.model<UserDocument>(USER_MODEL_NAME, UserSchema);
    await model.init();
    repository = new MongooseUserRepository(model);
  }, MONGO_STARTUP_TIMEOUT_MS);

  afterAll(async () => {
    await database.stop();
  });

  beforeEach(async () => {
    await model.deleteMany({});
  });

  it('creates a user and finds it by id and by email', async () => {
    const created = await repository.create(NEW_USER);

    expect(created.id).toMatch(/^[0-9a-f]{24}$/);
    expect(created.createdAt).toBeInstanceOf(Date);
    await expect(repository.findById(created.id)).resolves.toMatchObject(NEW_USER);
    await expect(repository.findByEmail(NEW_USER.email)).resolves.toMatchObject({ id: created.id });
  });

  it('returns null for unknown or malformed ids and unknown emails', async () => {
    await expect(repository.findById('not-an-object-id')).resolves.toBeNull();
    await expect(repository.findById('0'.repeat(24))).resolves.toBeNull();
    await expect(repository.findByEmail('ghost@example.com')).resolves.toBeNull();
  });

  it('maps a duplicate email to EmailAlreadyExistsError', async () => {
    await repository.create(NEW_USER);

    await expect(repository.create(NEW_USER)).rejects.toBeInstanceOf(EmailAlreadyExistsError);
  });

  it('lets exactly one of several concurrent creates succeed (unique index)', async () => {
    const outcomes = await Promise.allSettled(
      Array.from({ length: 10 }, () => repository.create(NEW_USER)),
    );

    const fulfilled = outcomes.filter((outcome) => outcome.status === 'fulfilled');
    const rejected = outcomes.filter((outcome) => outcome.status === 'rejected');
    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(9);
    for (const outcome of rejected) {
      expect(outcome.reason).toBeInstanceOf(EmailAlreadyExistsError);
    }
    await expect(model.countDocuments({})).resolves.toBe(1);
  });

  it('treats differently-cased emails as distinct at the repository layer', async () => {
    // The repository stores emails verbatim and its unique index is
    // case-sensitive, so differently-cased variants do not collide here.
    // Case-insensitive duplicate protection lives above this layer:
    // SignUpUseCase normalises the email before calling create (see
    // 'rejects a duplicate email regardless of case' in the use-case spec).
    const variants = ['User@Example.com', 'user@example.com', 'USER@EXAMPLE.COM'];

    const outcomes = await Promise.allSettled(
      variants.map((email) => repository.create({ ...NEW_USER, email })),
    );

    expect(outcomes.filter((outcome) => outcome.status === 'fulfilled')).toHaveLength(3);
    await expect(model.countDocuments({})).resolves.toBe(3);
    await expect(repository.findByEmail('user@example.com')).resolves.toMatchObject({
      email: 'user@example.com',
    });
  });

  it('has the unique email index', async () => {
    const indexes = await model.collection.indexes();

    expect(indexes).toContainEqual(expect.objectContaining({ key: { email: 1 }, unique: true }));
  });
});
