import { getModelToken } from '@nestjs/mongoose';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { MongoMemoryServer } from 'mongodb-memory-server';
import type { Model } from 'mongoose';
import request from 'supertest';

import { AppModule } from '../../src/app.module';
import { configureApp } from '../../src/app.setup';
import { loadAppConfig } from '../../src/config/app-config';
import type { SessionTokenGenerator } from '../../src/modules/auth/application/ports/session-token-generator.port';
import { CLOCK, SESSION_TOKEN_GENERATOR } from '../../src/modules/auth/auth.tokens';
import {
  SESSION_MODEL_NAME,
  type SessionDocument,
} from '../../src/modules/auth/infrastructure/session.schema';
import {
  USER_MODEL_NAME,
  type UserDocument,
} from '../../src/modules/users/infrastructure/user.schema';
import {
  daysToMs,
  hoursToMs,
  kilobytesToBytes,
  minutesToMs,
  secondsToMs,
} from '../../src/shared/units';
import { FakeClock } from '../fakes/fake-clock';

const API_AUTH_PATH = '/api/v1/auth';
const API_HEALTH_PATH = '/api/v1/health';
const FRONTEND_ORIGIN = 'http://localhost:5173';
const COOKIE_NAME = 'sid';
const E2E_SETUP_TIMEOUT_MS = 120_000;
const THROTTLE_LIMIT = 5;
const SESSION_IDLE_TTL_MINUTES = 60;
const SESSION_ABSOLUTE_TTL_HOURS = 2;
const REMEMBER_IDLE_TTL_DAYS = 2;
const REMEMBER_ABSOLUTE_TTL_DAYS = 1;
const SESSION_ACTIVITY_TOUCH_INTERVAL_SECONDS = 60;
const BODY_LIMIT_KB = 10;
const RATE_LIMIT_TEST_IP = '203.0.113.50';
const SIGN_UP_RATE_LIMIT_TEST_IP = '203.0.113.51';

const VALID_SIGN_UP = {
  email: 'auth-e2e@example.test',
  name: 'Assessment User',
  password: 'StrongPass1!',
};

interface AuthResponseBody {
  readonly user: {
    readonly id: string;
    readonly email: string;
    readonly name: string;
    readonly createdAt: string;
  };
}

interface ApiErrorBody {
  readonly statusCode: number;
  readonly code: string;
  readonly message: string;
  readonly details?: Readonly<Record<string, readonly string[]>>;
}

type SetCookieHeader = string | readonly string[] | undefined;

function findCookieHeader(setCookieHeader: SetCookieHeader, cookieName: string): string {
  const headers = typeof setCookieHeader === 'string' ? [setCookieHeader] : (setCookieHeader ?? []);
  const cookieHeader = headers.find((header) => header.startsWith(`${cookieName}=`));
  if (!cookieHeader) throw new Error(`Expected ${cookieName} cookie in Set-Cookie response header`);
  return cookieHeader;
}

function readCookieValue(setCookieHeaders: SetCookieHeader, cookieName: string): string {
  const cookieHeader = findCookieHeader(setCookieHeaders, cookieName);
  const cookiePair = cookieHeader.split(';', 1)[0];
  if (!cookiePair) throw new Error(`Malformed ${cookieName} cookie response header`);

  return cookiePair.slice(cookieName.length + 1);
}

function firstCookieHeader(setCookieHeaders: SetCookieHeader, cookieName: string): string {
  return findCookieHeader(setCookieHeaders, cookieName);
}

describe('Authentication HTTP E2E', () => {
  interface E2eContext {
    readonly app: NestExpressApplication;
    readonly userModel: Model<UserDocument>;
    readonly sessionModel: Model<SessionDocument>;
    readonly tokenGenerator: SessionTokenGenerator;
  }

  let mongo: MongoMemoryServer | undefined;
  let appToClose: NestExpressApplication | undefined;
  let context: E2eContext | undefined;
  const clock = new FakeClock(new Date());

  function getContext(): E2eContext {
    if (!context) throw new Error('E2E application has not been initialized');
    return context;
  }

  beforeAll(async () => {
    const mongoServer = await MongoMemoryServer.create();
    mongo = mongoServer;

    const config = loadAppConfig({
      NODE_ENV: 'test',
      MONGODB_URI: mongoServer.getUri('auth_assessment_e2e'),
      CORS_ORIGINS: FRONTEND_ORIGIN,
      COOKIE_NAME: COOKIE_NAME,
      COOKIE_SECURE: 'false',
      SWAGGER_ENABLED: 'false',
      TRUST_PROXY_HOPS: '1',
      THROTTLE_LIMIT: String(THROTTLE_LIMIT),
      THROTTLE_TTL_SECONDS: '60',
      SESSION_IDLE_TTL_MINUTES: String(SESSION_IDLE_TTL_MINUTES),
      SESSION_ABSOLUTE_TTL_HOURS: String(SESSION_ABSOLUTE_TTL_HOURS),
      REMEMBER_IDLE_TTL_DAYS: String(REMEMBER_IDLE_TTL_DAYS),
      REMEMBER_ABSOLUTE_TTL_DAYS: String(REMEMBER_ABSOLUTE_TTL_DAYS),
      SESSION_ACTIVITY_TOUCH_INTERVAL_SECONDS: String(SESSION_ACTIVITY_TOUCH_INTERVAL_SECONDS),
      BODY_LIMIT_KB: String(BODY_LIMIT_KB),
    });

    const testingModule = await Test.createTestingModule({
      imports: [AppModule.forRoot(config)],
    })
      .overrideProvider(CLOCK)
      .useValue(clock)
      .compile();

    const app = testingModule.createNestApplication<NestExpressApplication>({
      bodyParser: false,
      logger: false,
    });
    appToClose = app;
    configureApp(app, config);
    await app.init();

    const userModel = app.get<Model<UserDocument>>(getModelToken(USER_MODEL_NAME));
    const sessionModel = app.get<Model<SessionDocument>>(getModelToken(SESSION_MODEL_NAME));
    const tokenGenerator = app.get<SessionTokenGenerator>(SESSION_TOKEN_GENERATOR);

    context = { app, userModel, sessionModel, tokenGenerator };
    await Promise.all([userModel.init(), sessionModel.init()]);
  }, E2E_SETUP_TIMEOUT_MS);

  afterAll(async () => {
    try {
      if (appToClose) await appToClose.close();
    } finally {
      if (mongo) await mongo.stop();
    }
  });

  function client(ip: string) {
    const server = getContext().app.getHttpServer();

    return {
      get(path: string) {
        return request(server).get(path).set('Origin', FRONTEND_ORIGIN).set('X-Forwarded-For', ip);
      },
      post(path: string) {
        return request(server).post(path).set('Origin', FRONTEND_ORIGIN).set('X-Forwarded-For', ip);
      },
    };
  }

  it('reports healthy only when the API can reach MongoDB', async () => {
    const response = await client('198.51.100.1').get(API_HEALTH_PATH).expect(200);
    expect(response.body).toEqual({ status: 'ok' });
    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['x-frame-options']).toBeDefined();
  });

  it('rejects state-changing requests with a missing or untrusted Origin', async () => {
    const missingOrigin = await request(getContext().app.getHttpServer())
      .post(`${API_AUTH_PATH}/signup`)
      .set('X-Forwarded-For', '198.51.100.2')
      .send(VALID_SIGN_UP)
      .expect(403);

    const untrustedOrigin = await request(getContext().app.getHttpServer())
      .post(`${API_AUTH_PATH}/signup`)
      .set('Origin', 'https://untrusted.example')
      .set('X-Forwarded-For', '198.51.100.3')
      .send(VALID_SIGN_UP)
      .expect(403);

    expect((missingOrigin.body as ApiErrorBody).code).toBe('FORBIDDEN_ORIGIN');
    expect((untrustedOrigin.body as ApiErrorBody).code).toBe('FORBIDDEN_ORIGIN');
  });

  it('validates business rules at the application boundary', async () => {
    const invalidEmail = await client('198.51.100.4')
      .post(`${API_AUTH_PATH}/signup`)
      .send({ ...VALID_SIGN_UP, email: 'not-an-email' })
      .expect(400);

    const weakPassword = await client('198.51.100.5')
      .post(`${API_AUTH_PATH}/signup`)
      .send({ ...VALID_SIGN_UP, email: 'weak-password@example.test', password: 'weak' })
      .expect(400);

    const invalidEmailBody = invalidEmail.body as ApiErrorBody;
    const weakPasswordBody = weakPassword.body as ApiErrorBody;

    expect(invalidEmailBody.code).toBe('VALIDATION_FAILED');
    expect(invalidEmailBody.details?.email).toContain('EMAIL_INVALID');
    expect(weakPasswordBody.code).toBe('VALIDATION_FAILED');
    expect(weakPasswordBody.details?.password).toEqual(
      expect.arrayContaining([
        'PASSWORD_TOO_SHORT',
        'PASSWORD_MISSING_NUMBER',
        'PASSWORD_MISSING_SPECIAL',
      ]),
    );
  });

  it('rejects a sign-up name shorter than the policy minimum', async () => {
    const response = await client('198.51.100.32')
      .post(`${API_AUTH_PATH}/signup`)
      .send({ ...VALID_SIGN_UP, email: 'short-name@example.test', name: 'Al' })
      .expect(400);

    const body = response.body as ApiErrorBody;
    expect(body.code).toBe('VALIDATION_FAILED');
    expect(body.details?.name).toContain('NAME_TOO_SHORT');
  });

  it('rejects unexpected properties and NoSQL operator objects', async () => {
    const unexpectedProperty = await client('198.51.100.6')
      .post(`${API_AUTH_PATH}/signup`)
      .send({ ...VALID_SIGN_UP, email: 'unexpected@example.test', isAdmin: true })
      .expect(400);

    const operatorObject = await client('198.51.100.7')
      .post(`${API_AUTH_PATH}/signup`)
      .send({ ...VALID_SIGN_UP, email: { $ne: null } })
      .expect(400);

    expect((unexpectedProperty.body as ApiErrorBody).details?.isAdmin).toContain(
      'UNEXPECTED_PROPERTY',
    );
    expect((operatorObject.body as ApiErrorBody).details?.email).toContain('MUST_BE_STRING');
  });

  it('creates a user, establishes a session cookie and stores only the token verifier', async () => {
    const response = await client('198.51.100.8')
      .post(`${API_AUTH_PATH}/signup`)
      .send(VALID_SIGN_UP)
      .expect(201);

    const body = response.body as AuthResponseBody;
    expect(body.user).toMatchObject({
      email: VALID_SIGN_UP.email,
      name: VALID_SIGN_UP.name,
    });
    expect(body.user).not.toHaveProperty('password');
    expect(body.user).not.toHaveProperty('passwordHash');

    const cookieHeader = firstCookieHeader(response.headers['set-cookie'], COOKIE_NAME);
    expect(cookieHeader).toContain('HttpOnly');
    expect(cookieHeader).toContain('SameSite=Strict');
    expect(cookieHeader).toContain('Path=/');
    expect(cookieHeader).not.toMatch(/;\s*Secure(?:;|$)/i);
    expect(cookieHeader).not.toMatch(/;\s*Expires=/i);

    const rawToken = readCookieValue(response.headers['set-cookie'], COOKIE_NAME);
    const tokenHash = getContext().tokenGenerator.hashToken(rawToken);
    const [userRecord, storedByHash, storedByRawToken] = await Promise.all([
      getContext().userModel.findOne({ email: VALID_SIGN_UP.email }).lean().exec(),
      getContext().sessionModel.findOne({ tokenHash }).lean().exec(),
      getContext().sessionModel.findOne({ tokenHash: rawToken }).lean().exec(),
    ]);

    expect(userRecord?.passwordHash).toBeDefined();
    expect(userRecord?.passwordHash).not.toBe(VALID_SIGN_UP.password);
    expect(storedByHash).not.toBeNull();
    expect(storedByRawToken).toBeNull();
  });

  it('handles concurrent duplicate sign-ups atomically at the HTTP boundary', async () => {
    const email = 'concurrent-duplicate@example.test';
    const payload = { ...VALID_SIGN_UP, email };
    const [first, second] = await Promise.all([
      client('198.51.100.27').post(`${API_AUTH_PATH}/signup`).send(payload),
      client('198.51.100.28').post(`${API_AUTH_PATH}/signup`).send(payload),
    ]);

    expect([first.status, second.status].sort()).toEqual([201, 409]);
    const conflict = first.status === 409 ? first : second;
    expect((conflict.body as ApiErrorBody).code).toBe('EMAIL_ALREADY_EXISTS');
  });

  it('rejects non-JSON, malformed JSON and oversized request bodies', async () => {
    const nonJson = await client('198.51.100.31')
      .post(`${API_AUTH_PATH}/signup`)
      .set('Content-Type', 'text/plain')
      .send(JSON.stringify(VALID_SIGN_UP))
      .expect(400);

    const malformedJson = await client('198.51.100.29')
      .post(`${API_AUTH_PATH}/signup`)
      .set('Content-Type', 'application/json')
      .send('{"email":')
      .expect(400);

    const oversizedBody = await client('198.51.100.30')
      .post(`${API_AUTH_PATH}/signup`)
      .send({ ...VALID_SIGN_UP, extra: 'x'.repeat(kilobytesToBytes(BODY_LIMIT_KB)) })
      .expect(413);

    expect((nonJson.body as ApiErrorBody).code).toBe('VALIDATION_FAILED');
    expect((malformedJson.body as ApiErrorBody).code).toBe('VALIDATION_FAILED');
    expect((oversizedBody.body as ApiErrorBody).code).toBe('PAYLOAD_TOO_LARGE');
  });

  it('rejects duplicate email addresses with a stable conflict code', async () => {
    const email = 'duplicate@example.test';
    const payload = { ...VALID_SIGN_UP, email };

    await client('198.51.100.9').post(`${API_AUTH_PATH}/signup`).send(payload).expect(201);

    const duplicate = await client('198.51.100.10')
      .post(`${API_AUTH_PATH}/signup`)
      .send(payload)
      .expect(409);

    expect((duplicate.body as ApiErrorBody).code).toBe('EMAIL_ALREADY_EXISTS');
  });

  it('returns the same sign-in error for an unknown email and a wrong password', async () => {
    await client('198.51.100.11')
      .post(`${API_AUTH_PATH}/signup`)
      .send({ ...VALID_SIGN_UP, email: 'signin-user@example.test' })
      .expect(201);

    const wrongPassword = await client('198.51.100.12')
      .post(`${API_AUTH_PATH}/signin`)
      .send({ email: 'signin-user@example.test', password: 'WrongPass1!' })
      .expect(401);

    const unknownEmail = await client('198.51.100.13')
      .post(`${API_AUTH_PATH}/signin`)
      .send({ email: 'unknown@example.test', password: 'WrongPass1!' })
      .expect(401);

    expect((wrongPassword.body as ApiErrorBody).code).toBe('INVALID_CREDENTIALS');
    expect(unknownEmail.body).toEqual(wrongPassword.body);
  });

  it('allows sign-in with Remember Me and sets a persistent cookie expiry', async () => {
    await client('198.51.100.14')
      .post(`${API_AUTH_PATH}/signup`)
      .send({ ...VALID_SIGN_UP, email: 'remember-me@example.test' })
      .expect(201);

    const response = await client('198.51.100.15')
      .post(`${API_AUTH_PATH}/signin`)
      .send({
        email: 'remember-me@example.test',
        password: VALID_SIGN_UP.password,
        rememberMe: true,
      })
      .expect(200);

    const cookieHeader = firstCookieHeader(response.headers['set-cookie'], COOKIE_NAME);
    expect(cookieHeader).toContain('HttpOnly');
    expect(cookieHeader).toContain('SameSite=Strict');
    expect(cookieHeader).toMatch(/;\s*Expires=/i);
  });

  it('signs in without Remember me and sets a session cookie with no expiry', async () => {
    await client('198.51.100.35')
      .post(`${API_AUTH_PATH}/signup`)
      .send({ ...VALID_SIGN_UP, email: 'plain-signin@example.test' })
      .expect(201);

    const response = await client('198.51.100.36')
      .post(`${API_AUTH_PATH}/signin`)
      .send({
        email: 'plain-signin@example.test',
        password: VALID_SIGN_UP.password,
        rememberMe: false,
      })
      .expect(200);

    const cookieHeader = firstCookieHeader(response.headers['set-cookie'], COOKIE_NAME);
    expect(cookieHeader).toContain('HttpOnly');
    expect(cookieHeader).toContain('SameSite=Strict');
    expect(cookieHeader).toContain('Path=/');
    expect(cookieHeader).not.toMatch(/;\s*Expires=/i);
  });

  it('protects /me and revokes the session on logout, including replay of the old cookie', async () => {
    const unauthenticated = await client('198.51.100.26').get(`${API_AUTH_PATH}/me`).expect(401);
    expect((unauthenticated.body as ApiErrorBody).code).toBe('UNAUTHENTICATED');

    const signup = await client('198.51.100.16')
      .post(`${API_AUTH_PATH}/signup`)
      .send({ ...VALID_SIGN_UP, email: 'logout@example.test' })
      .expect(201);
    const rawToken = readCookieValue(signup.headers['set-cookie'], COOKIE_NAME);
    const cookie = `${COOKIE_NAME}=${rawToken}`;

    const currentUser = await client('198.51.100.17')
      .get(`${API_AUTH_PATH}/me`)
      .set('Cookie', cookie)
      .expect(200);
    expect((currentUser.body as AuthResponseBody).user.email).toBe('logout@example.test');

    const signout = await client('198.51.100.18')
      .post(`${API_AUTH_PATH}/signout`)
      .set('Cookie', cookie)
      .expect(204);
    const clearedCookie = firstCookieHeader(signout.headers['set-cookie'], COOKIE_NAME);
    expect(clearedCookie).toMatch(/^sid=;/);
    expect(clearedCookie).toContain('HttpOnly');
    expect(clearedCookie).toContain('SameSite=Strict');

    const replay = await client('198.51.100.19')
      .get(`${API_AUTH_PATH}/me`)
      .set('Cookie', cookie)
      .expect(401);
    expect((replay.body as ApiErrorBody).code).toBe('UNAUTHENTICATED');

    await client('198.51.100.20')
      .post(`${API_AUTH_PATH}/signout`)
      .set('Cookie', cookie)
      .expect(204);
  });

  it('rejects forged and malformed session cookies on /me', async () => {
    const forgedToken = 'A'.repeat(43);
    const forged = await client('198.51.100.33')
      .get(`${API_AUTH_PATH}/me`)
      .set('Cookie', `${COOKIE_NAME}=${forgedToken}`)
      .expect(401);
    expect((forged.body as ApiErrorBody).code).toBe('UNAUTHENTICATED');

    const malformed = await client('198.51.100.34')
      .get(`${API_AUTH_PATH}/me`)
      .set('Cookie', `${COOKIE_NAME}=not-a-session-token`)
      .expect(401);
    expect((malformed.body as ApiErrorBody).code).toBe('UNAUTHENTICATED');
  });

  it('enforces the idle timeout even when the TTL cleanup has not run', async () => {
    const signup = await client('198.51.100.21')
      .post(`${API_AUTH_PATH}/signup`)
      .send({ ...VALID_SIGN_UP, email: 'idle-expired@example.test' })
      .expect(201);
    const rawToken = readCookieValue(signup.headers['set-cookie'], COOKIE_NAME);

    clock.advance(minutesToMs(SESSION_IDLE_TTL_MINUTES));

    const tokenHash = getContext().tokenGenerator.hashToken(rawToken);
    const sessionBeforeGuard = await getContext().sessionModel.findOne({ tokenHash }).lean().exec();
    expect(sessionBeforeGuard).not.toBeNull();

    const expired = await client('198.51.100.22')
      .get(`${API_AUTH_PATH}/me`)
      .set('Cookie', `${COOKIE_NAME}=${rawToken}`)
      .expect(401);

    expect((expired.body as ApiErrorBody).code).toBe('UNAUTHENTICATED');
    await expect(
      getContext().sessionModel.findOne({ tokenHash }).lean().exec(),
    ).resolves.toBeNull();
  });

  it('enforces the absolute timeout for remembered sessions', async () => {
    await client('198.51.100.23')
      .post(`${API_AUTH_PATH}/signup`)
      .send({ ...VALID_SIGN_UP, email: 'absolute-expired@example.test' })
      .expect(201);

    const signin = await client('198.51.100.24')
      .post(`${API_AUTH_PATH}/signin`)
      .send({
        email: 'absolute-expired@example.test',
        password: VALID_SIGN_UP.password,
        rememberMe: true,
      })
      .expect(200);
    const rawToken = readCookieValue(signin.headers['set-cookie'], COOKIE_NAME);

    clock.advance(daysToMs(REMEMBER_ABSOLUTE_TTL_DAYS));

    const tokenHash = getContext().tokenGenerator.hashToken(rawToken);
    const sessionBeforeGuard = await getContext().sessionModel.findOne({ tokenHash }).lean().exec();
    expect(sessionBeforeGuard).not.toBeNull();

    const expired = await client('198.51.100.25')
      .get(`${API_AUTH_PATH}/me`)
      .set('Cookie', `${COOKIE_NAME}=${rawToken}`)
      .expect(401);

    expect((expired.body as ApiErrorBody).code).toBe('UNAUTHENTICATED');
    await expect(
      getContext().sessionModel.findOne({ tokenHash }).lean().exec(),
    ).resolves.toBeNull();
  });

  it('slides the idle expiry forward only after the touch interval', async () => {
    const signup = await client('198.51.100.37')
      .post(`${API_AUTH_PATH}/signup`)
      .send({ ...VALID_SIGN_UP, email: 'sliding-touch@example.test' })
      .expect(201);
    const rawToken = readCookieValue(signup.headers['set-cookie'], COOKIE_NAME);
    const tokenHash = getContext().tokenGenerator.hashToken(rawToken);

    const startedAt = clock.now();
    const readSession = () =>
      getContext().sessionModel.findOne({ tokenHash }).lean().exec();

    const initial = await readSession();
    expect(initial).not.toBeNull();
    expect(initial?.expiresAt).toEqual(
      new Date(startedAt.getTime() + minutesToMs(SESSION_IDLE_TTL_MINUTES)),
    );
    expect(initial?.absoluteExpiresAt).toEqual(
      new Date(startedAt.getTime() + hoursToMs(SESSION_ABSOLUTE_TTL_HOURS)),
    );

    // Activity inside the touch interval is served without persisting a new expiry.
    clock.advance(secondsToMs(30));
    await client('198.51.100.38')
      .get(`${API_AUTH_PATH}/me`)
      .set('Cookie', `${COOKIE_NAME}=${rawToken}`)
      .expect(200);

    const untouched = await readSession();
    expect(untouched?.lastActivityAt).toEqual(initial?.lastActivityAt);
    expect(untouched?.expiresAt).toEqual(initial?.expiresAt);

    // Activity after the touch interval slides the idle expiry forward.
    clock.advance(secondsToMs(31));
    await client('198.51.100.39')
      .get(`${API_AUTH_PATH}/me`)
      .set('Cookie', `${COOKIE_NAME}=${rawToken}`)
      .expect(200);

    const slid = await readSession();
    expect(slid?.lastActivityAt).toEqual(new Date(startedAt.getTime() + secondsToMs(61)));
    expect(slid?.expiresAt).toEqual(
      new Date(
        startedAt.getTime() + secondsToMs(61) + minutesToMs(SESSION_IDLE_TTL_MINUTES),
      ),
    );
  });

  it('caps the slid expiry at the absolute limit', async () => {
    const signup = await client('198.51.100.40')
      .post(`${API_AUTH_PATH}/signup`)
      .send({ ...VALID_SIGN_UP, email: 'sliding-cap@example.test' })
      .expect(201);
    const rawToken = readCookieValue(signup.headers['set-cookie'], COOKIE_NAME);
    const tokenHash = getContext().tokenGenerator.hashToken(rawToken);

    const startedAt = clock.now();
    const readSession = () =>
      getContext().sessionModel.findOne({ tokenHash }).lean().exec();

    // Slide the expiry once so the session is still active near the absolute limit.
    clock.advance(secondsToMs(61));
    await client('198.51.100.41')
      .get(`${API_AUTH_PATH}/me`)
      .set('Cookie', `${COOKIE_NAME}=${rawToken}`)
      .expect(200);

    // Activity this close to the absolute limit cannot extend the session past it.
    clock.advance(minutesToMs(59) + secondsToMs(29));
    await client('198.51.100.42')
      .get(`${API_AUTH_PATH}/me`)
      .set('Cookie', `${COOKIE_NAME}=${rawToken}`)
      .expect(200);

    const capped = await readSession();
    expect(capped).not.toBeNull();
    expect(capped?.lastActivityAt).toEqual(
      new Date(startedAt.getTime() + minutesToMs(60) + secondsToMs(30)),
    );
    expect(capped?.expiresAt).toEqual(capped?.absoluteExpiresAt);
    expect(capped?.absoluteExpiresAt).toEqual(
      new Date(startedAt.getTime() + hoursToMs(SESSION_ABSOLUTE_TTL_HOURS)),
    );
  });

  it('rate-limits repeated sign-in attempts from the same client IP', async () => {
    const statuses: number[] = [];
    let finalResponseCode = '';

    for (let attempt = 0; attempt <= THROTTLE_LIMIT; attempt += 1) {
      const response = await client(RATE_LIMIT_TEST_IP)
        .post(`${API_AUTH_PATH}/signin`)
        .send({ email: 'rate-limit@example.test', password: VALID_SIGN_UP.password });
      statuses.push(response.status);
      if (attempt === THROTTLE_LIMIT) {
        finalResponseCode = (response.body as ApiErrorBody).code;
      }
    }

    expect(statuses.slice(0, THROTTLE_LIMIT)).toEqual(
      Array.from({ length: THROTTLE_LIMIT }, () => 401),
    );
    expect(statuses[THROTTLE_LIMIT]).toBe(429);
    expect(finalResponseCode).toBe('RATE_LIMITED');
  });

  // The sign-up and sign-in routes share one throttler bucket keyed by IP, so this
  // test uses a dedicated IP to isolate it from the sign-in rate-limit test.
  it('rate-limits repeated sign-up attempts from the same client IP', async () => {
    const statuses: number[] = [];
    let finalResponseCode = '';

    for (let attempt = 0; attempt <= THROTTLE_LIMIT; attempt += 1) {
      const response = await client(SIGN_UP_RATE_LIMIT_TEST_IP)
        .post(`${API_AUTH_PATH}/signup`)
        .send({ ...VALID_SIGN_UP, email: 'not-an-email' });
      statuses.push(response.status);
      if (attempt === THROTTLE_LIMIT) {
        finalResponseCode = (response.body as ApiErrorBody).code;
      }
    }

    expect(statuses.slice(0, THROTTLE_LIMIT)).toEqual(
      Array.from({ length: THROTTLE_LIMIT }, () => 400),
    );
    expect(statuses[THROTTLE_LIMIT]).toBe(429);
    expect(finalResponseCode).toBe('RATE_LIMITED');
  });

  describe('production cookie configuration', () => {
    const PROD_FRONTEND_ORIGIN = 'https://localhost:5173';
    const PROD_COOKIE_NAME = '__Host-sid';
    const prodClock = new FakeClock(new Date());

    let prodMongo: MongoMemoryServer | undefined;
    let prodApp: NestExpressApplication | undefined;

    beforeAll(async () => {
      const mongoServer = await MongoMemoryServer.create();
      prodMongo = mongoServer;

      const prodConfig = loadAppConfig({
        NODE_ENV: 'production',
        MONGODB_URI: mongoServer.getUri('auth_assessment_e2e_prod'),
        CORS_ORIGINS: PROD_FRONTEND_ORIGIN,
        COOKIE_NAME: PROD_COOKIE_NAME,
        COOKIE_SECURE: 'true',
        SWAGGER_ENABLED: 'false',
        TRUST_PROXY_HOPS: '1',
        THROTTLE_LIMIT: String(THROTTLE_LIMIT),
        THROTTLE_TTL_SECONDS: '60',
        SESSION_IDLE_TTL_MINUTES: String(SESSION_IDLE_TTL_MINUTES),
        SESSION_ABSOLUTE_TTL_HOURS: String(SESSION_ABSOLUTE_TTL_HOURS),
        REMEMBER_IDLE_TTL_DAYS: String(REMEMBER_IDLE_TTL_DAYS),
        REMEMBER_ABSOLUTE_TTL_DAYS: String(REMEMBER_ABSOLUTE_TTL_DAYS),
        SESSION_ACTIVITY_TOUCH_INTERVAL_SECONDS: String(SESSION_ACTIVITY_TOUCH_INTERVAL_SECONDS),
        BODY_LIMIT_KB: String(BODY_LIMIT_KB),
      });

      const testingModule = await Test.createTestingModule({
        imports: [AppModule.forRoot(prodConfig)],
      })
        .overrideProvider(CLOCK)
        .useValue(prodClock)
        .compile();

      const app = testingModule.createNestApplication<NestExpressApplication>({
        bodyParser: false,
        logger: false,
      });
      prodApp = app;
      configureApp(app, prodConfig);
      await app.init();
    }, E2E_SETUP_TIMEOUT_MS);

    afterAll(async () => {
      try {
        if (prodApp) await prodApp.close();
      } finally {
        if (prodMongo) await prodMongo.stop();
      }
    });

    it('sets a Secure __Host- session cookie in production configuration', async () => {
      if (!prodApp) throw new Error('Production E2E application has not been initialized');

      const response = await request(prodApp.getHttpServer())
        .post(`${API_AUTH_PATH}/signup`)
        .set('Origin', PROD_FRONTEND_ORIGIN)
        .set('X-Forwarded-For', '198.51.100.43')
        .send({ ...VALID_SIGN_UP, email: 'prod-cookie@example.test' })
        .expect(201);

      const cookieHeader = firstCookieHeader(response.headers['set-cookie'], PROD_COOKIE_NAME);
      expect(cookieHeader).toContain('Secure');
      expect(cookieHeader).toContain('HttpOnly');
      expect(cookieHeader).toContain('SameSite=Strict');
      expect(cookieHeader).toContain('Path=/');
      expect(cookieHeader.toLowerCase()).not.toContain('domain=');
    });
  });

  it('reports unavailable when MongoDB stops responding', async () => {
    // This test stops the shared in-memory MongoDB, so it must stay the last
    // test in this file: no later test can reach the database after it runs.
    // `mongo` is cleared so afterAll does not stop the server a second time.
    const server = mongo;
    if (!server) throw new Error('E2E MongoDB has not been initialized');
    await server.stop();
    mongo = undefined;

    const connection = getContext().userModel.db;
    if (connection.readyState === 1) {
      await new Promise<void>((resolve) => {
        connection.once('disconnected', () => resolve());
      });
    }

    // Only the status is asserted: the 503 error-body code is covered separately.
    const response = await client('198.51.100.44').get(API_HEALTH_PATH).expect(503);
    expect((response.body as ApiErrorBody).statusCode).toBe(503);
  });
});
