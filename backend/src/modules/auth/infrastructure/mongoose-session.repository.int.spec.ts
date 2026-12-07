import { type Model, Types } from 'mongoose';

import {
  MONGO_STARTUP_TIMEOUT_MS,
  MongoTestDatabase,
} from '../../../../test/support/mongo-test-database';
import { isDuplicateKeyError } from '../../../shared/mongo-errors';
import type { NewSession } from '../domain/session.entity';
import { MongooseSessionRepository } from './mongoose-session.repository';
import { SESSION_MODEL_NAME, type SessionDocument, SessionSchema } from './session.schema';

const NOW = new Date('2026-01-01T00:00:00.000Z');

function buildNewSession(overrides: Partial<NewSession> = {}): NewSession {
  return {
    userId: new Types.ObjectId().toString(),
    tokenHash: 'a'.repeat(64),
    createdAt: NOW,
    lastActivityAt: NOW,
    expiresAt: new Date(NOW.getTime() + 1_800_000),
    absoluteExpiresAt: new Date(NOW.getTime() + 28_800_000),
    rememberMe: false,
    ...overrides,
  };
}

describe('MongooseSessionRepository (integration)', () => {
  let database: MongoTestDatabase;
  let model: Model<SessionDocument>;
  let repository: MongooseSessionRepository;

  beforeAll(async () => {
    database = await MongoTestDatabase.start();
    model = database.connection.model<SessionDocument>(SESSION_MODEL_NAME, SessionSchema);
    await model.init();
    repository = new MongooseSessionRepository(model);
  }, MONGO_STARTUP_TIMEOUT_MS);

  afterAll(async () => {
    await database.stop();
  });

  beforeEach(async () => {
    await model.deleteMany({});
  });

  it('creates a session and finds it by token hash', async () => {
    const input = buildNewSession();

    const created = await repository.create(input);
    const found = await repository.findByTokenHash(input.tokenHash);

    expect(created.id).toMatch(/^[0-9a-f]{24}$/);
    expect(found).toEqual(created);
    expect(found?.userId).toBe(input.userId);
    expect(found?.expiresAt).toEqual(input.expiresAt);
  });

  it('returns null for an unknown token hash', async () => {
    await expect(repository.findByTokenHash('b'.repeat(64))).resolves.toBeNull();
  });

  it('touch updates activity and expiry only', async () => {
    const created = await repository.create(buildNewSession());
    const later = new Date(NOW.getTime() + 120_000);
    const newExpiry = new Date(later.getTime() + 1_800_000);

    await repository.touch(created.id, { lastActivityAt: later, expiresAt: newExpiry });
    const found = await repository.findByTokenHash(created.tokenHash);

    expect(found).toEqual({ ...created, lastActivityAt: later, expiresAt: newExpiry });
  });

  it('touch ignores a malformed id', async () => {
    await expect(
      repository.touch('nope', { lastActivityAt: NOW, expiresAt: NOW }),
    ).resolves.toBeUndefined();
  });

  it('deletes by token hash and is idempotent', async () => {
    const created = await repository.create(buildNewSession());

    await repository.deleteByTokenHash(created.tokenHash);
    await repository.deleteByTokenHash(created.tokenHash);

    await expect(repository.findByTokenHash(created.tokenHash)).resolves.toBeNull();
  });

  it('rejects a duplicate token hash with the MongoDB duplicate-key error', async () => {
    await repository.create(buildNewSession());

    // The session repository maps no domain error for this case (unlike
    // MongooseUserRepository, which maps E11000 to EmailAlreadyExistsError):
    // the raw MongoDB duplicate-key error propagates, so pin its code here.
    // If a mapped domain error is introduced, update this test to assert it.
    let duplicateError: unknown;
    try {
      await repository.create(buildNewSession());
    } catch (error) {
      duplicateError = error;
    }

    expect(duplicateError).toBeDefined();
    expect(isDuplicateKeyError(duplicateError)).toBe(true);
    expect((duplicateError as { readonly code?: unknown } | undefined)?.code).toBe(11_000);
  });

  it('has the unique token index and the TTL cleanup index', async () => {
    const indexes = await model.collection.indexes();

    expect(indexes).toContainEqual(
      expect.objectContaining({ key: { tokenHash: 1 }, unique: true }),
    );
    expect(indexes).toContainEqual(
      expect.objectContaining({ key: { expiresAt: 1 }, expireAfterSeconds: 0 }),
    );
  });
});
