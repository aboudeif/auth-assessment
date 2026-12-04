import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose, { type Connection } from 'mongoose';

/** Isolated in-memory MongoDB with its own connection (no global mongoose state). */
export class MongoTestDatabase {
  private constructor(
    private readonly server: MongoMemoryServer,
    readonly connection: Connection,
  ) {}

  static async start(): Promise<MongoTestDatabase> {
    const server = await MongoMemoryServer.create();
    const connection = await mongoose.createConnection(server.getUri()).asPromise();
    return new MongoTestDatabase(server, connection);
  }

  async stop(): Promise<void> {
    await this.connection.close();
    await this.server.stop();
  }
}

/** First start downloads a mongod binary; allow time for it. */
export const MONGO_STARTUP_TIMEOUT_MS = 120_000;
