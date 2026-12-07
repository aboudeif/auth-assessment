import { Module } from '@nestjs/common';
import { getModelToken, MongooseModule } from '@nestjs/mongoose';
import { ThrottlerModule } from '@nestjs/throttler';
import type { Model } from 'mongoose';

import type { AppConfig } from '../../config/app-config';
import { APP_CONFIG } from '../../config/app-config.token';
import type { UserRepository } from '../users/domain/user.repository';
import { MongooseUserRepository } from '../users/infrastructure/mongoose-user.repository';
import {
  USER_MODEL_NAME,
  type UserDocument,
  UserSchema,
} from '../users/infrastructure/user.schema';
import type { Clock } from './application/ports/clock.port';
import type { PasswordHasher } from './application/ports/password-hasher.port';
import type { SessionTokenGenerator } from './application/ports/session-token-generator.port';
import { SessionIssuer } from './application/session-issuer';
import { AuthenticateSessionUseCase } from './application/use-cases/authenticate-session.use-case';
import { SignInUseCase } from './application/use-cases/sign-in.use-case';
import { SignOutUseCase } from './application/use-cases/sign-out.use-case';
import { SignUpUseCase } from './application/use-cases/sign-up.use-case';
import {
  CLOCK,
  PASSWORD_HASHER,
  SESSION_REPOSITORY,
  SESSION_TOKEN_GENERATOR,
  USER_REPOSITORY,
} from './auth.tokens';
import type { SessionRepository } from './domain/session.repository';
import { Argon2PasswordHasher } from './infrastructure/argon2-password-hasher';
import { MongooseSessionRepository } from './infrastructure/mongoose-session.repository';
import { NodeSessionTokenGenerator } from './infrastructure/node-session-token-generator';
import {
  SESSION_MODEL_NAME,
  type SessionDocument,
  SessionSchema,
} from './infrastructure/session.schema';
import { SystemClock } from './infrastructure/system-clock';
import { AuthController } from './presentation/auth.controller';
import { SessionAuthGuard } from './presentation/session-auth.guard';
import { SessionCookieService } from './presentation/session-cookie.service';

/**
 * The only place where framework wiring meets the framework-free layers: use cases are built by
 * factories, so domain and application code never import NestJS.
 */
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: USER_MODEL_NAME, schema: UserSchema },
      { name: SESSION_MODEL_NAME, schema: SessionSchema },
    ]),
    ThrottlerModule.forRootAsync({
      inject: [APP_CONFIG],
      useFactory: (config: AppConfig) => ({
        // One named bucket per throttled route, both fed by the same env-driven budget
        // (THROTTLE_LIMIT / THROTTLE_TTL_SECONDS). Each route skips the bucket that
        // is not theirs (see AuthController), so sign-ups can no longer spend
        // sign-ins' budget and vice versa.
        throttlers: [
          { name: 'signup', ttl: config.rateLimit.ttlMs, limit: config.rateLimit.limit },
          { name: 'signin', ttl: config.rateLimit.ttlMs, limit: config.rateLimit.limit },
        ],
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [
    {
      provide: USER_REPOSITORY,
      inject: [getModelToken(USER_MODEL_NAME)],
      useFactory: (model: Model<UserDocument>) => new MongooseUserRepository(model),
    },
    {
      provide: SESSION_REPOSITORY,
      inject: [getModelToken(SESSION_MODEL_NAME)],
      useFactory: (model: Model<SessionDocument>) => new MongooseSessionRepository(model),
    },
    {
      provide: PASSWORD_HASHER,
      inject: [APP_CONFIG],
      useFactory: (config: AppConfig) => Argon2PasswordHasher.create(config.argon2),
    },
    { provide: SESSION_TOKEN_GENERATOR, useFactory: () => new NodeSessionTokenGenerator() },
    { provide: CLOCK, useFactory: () => new SystemClock() },
    {
      provide: SessionIssuer,
      inject: [SESSION_REPOSITORY, SESSION_TOKEN_GENERATOR, CLOCK, APP_CONFIG],
      useFactory: (
        sessions: SessionRepository,
        tokens: SessionTokenGenerator,
        clock: Clock,
        config: AppConfig,
      ) => new SessionIssuer(sessions, tokens, clock, config.session),
    },
    {
      provide: SignUpUseCase,
      inject: [USER_REPOSITORY, PASSWORD_HASHER, SessionIssuer],
      useFactory: (users: UserRepository, hasher: PasswordHasher, issuer: SessionIssuer) =>
        new SignUpUseCase(users, hasher, issuer),
    },
    {
      provide: SignInUseCase,
      inject: [USER_REPOSITORY, PASSWORD_HASHER, SessionIssuer],
      useFactory: (users: UserRepository, hasher: PasswordHasher, issuer: SessionIssuer) =>
        new SignInUseCase(users, hasher, issuer),
    },
    {
      provide: SignOutUseCase,
      inject: [SESSION_REPOSITORY, SESSION_TOKEN_GENERATOR],
      useFactory: (sessions: SessionRepository, tokens: SessionTokenGenerator) =>
        new SignOutUseCase(sessions, tokens),
    },
    {
      provide: AuthenticateSessionUseCase,
      inject: [USER_REPOSITORY, SESSION_REPOSITORY, SESSION_TOKEN_GENERATOR, CLOCK, APP_CONFIG],
      useFactory: (
        users: UserRepository,
        sessions: SessionRepository,
        tokens: SessionTokenGenerator,
        clock: Clock,
        config: AppConfig,
      ) => new AuthenticateSessionUseCase(users, sessions, tokens, clock, config.session),
    },
    {
      provide: SessionCookieService,
      inject: [APP_CONFIG],
      useFactory: (config: AppConfig) => new SessionCookieService(config.cookie),
    },
    SessionAuthGuard,
  ],
})
export class AuthModule {}
