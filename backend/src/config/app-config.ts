import type { SessionPolicyConfig } from '../modules/auth/domain/session-policy';
import { daysToMs, hoursToMs, kilobytesToBytes, minutesToMs, secondsToMs } from '../shared/units';
import { parseCorsOrigins } from './cors-origins';
import { envSchema, type ValidatedEnv } from './env.schema';

export const COOKIE_HOST_PREFIX = '__Host-';

export interface AppConfig {
  readonly environment: ValidatedEnv['NODE_ENV'];
  readonly port: number;
  readonly logLevel: ValidatedEnv['LOG_LEVEL'];
  readonly swaggerEnabled: boolean;
  readonly database: { readonly uri: string };
  readonly cors: { readonly origins: readonly string[] };
  readonly cookie: { readonly name: string; readonly secure: boolean };
  readonly session: SessionPolicyConfig;
  readonly argon2: {
    readonly memoryKiB: number;
    readonly timeCost: number;
    readonly parallelism: number;
  };
  readonly rateLimit: { readonly limit: number; readonly ttlMs: number };
  readonly http: {
    readonly bodyLimitBytes: number;
    readonly requestReceiveTimeoutMs: number;
    /** Reverse proxies in front of the API (0 = none). Needed for correct client IPs. */
    readonly trustProxyHops: number;
  };
}

export class ConfigError extends Error {
  constructor(problems: readonly string[]) {
    super(`Invalid configuration: ${problems.join('; ')}`);
    this.name = 'ConfigError';
  }
}

/** Validates the environment and returns typed config. Throws `ConfigError` (fail fast at boot). */
export function loadAppConfig(env: Readonly<Record<string, unknown>>): AppConfig {
  const { value, error } = envSchema.validate(env, {
    abortEarly: false,
    allowUnknown: true,
    convert: true,
  });
  if (error) throw new ConfigError(error.details.map((detail) => detail.message));

  const origins = parseCorsOriginsOrThrow(value.CORS_ORIGINS);
  const config: AppConfig = {
    environment: value.NODE_ENV,
    port: value.PORT,
    logLevel: value.LOG_LEVEL,
    swaggerEnabled: value.SWAGGER_ENABLED,
    database: { uri: value.MONGODB_URI },
    cors: { origins },
    cookie: { name: value.COOKIE_NAME, secure: value.COOKIE_SECURE },
    session: {
      normal: {
        idleMs: minutesToMs(value.SESSION_IDLE_TTL_MINUTES),
        absoluteMs: hoursToMs(value.SESSION_ABSOLUTE_TTL_HOURS),
      },
      remembered: {
        idleMs: daysToMs(value.REMEMBER_IDLE_TTL_DAYS),
        absoluteMs: daysToMs(value.REMEMBER_ABSOLUTE_TTL_DAYS),
      },
      touchIntervalMs: secondsToMs(value.SESSION_ACTIVITY_TOUCH_INTERVAL_SECONDS),
    },
    argon2: {
      memoryKiB: value.ARGON2_MEMORY_KIB,
      timeCost: value.ARGON2_TIME_COST,
      parallelism: value.ARGON2_PARALLELISM,
    },
    rateLimit: { limit: value.THROTTLE_LIMIT, ttlMs: secondsToMs(value.THROTTLE_TTL_SECONDS) },
    http: {
      bodyLimitBytes: kilobytesToBytes(value.BODY_LIMIT_KB),
      requestReceiveTimeoutMs: value.REQUEST_TIMEOUT_MS,
      trustProxyHops: value.TRUST_PROXY_HOPS,
    },
  };

  assertProductionSafe(config);
  return config;
}

function parseCorsOriginsOrThrow(raw: string): string[] {
  try {
    return parseCorsOrigins(raw);
  } catch (cause) {
    throw new ConfigError([cause instanceof Error ? cause.message : 'invalid CORS_ORIGINS']);
  }
}

/** Production refuses to boot with settings that would weaken ADR-003 guarantees. */
function assertProductionSafe(config: AppConfig): void {
  if (config.environment !== 'production') return;
  const problems: string[] = [];
  if (config.swaggerEnabled) problems.push('SWAGGER_ENABLED must be false in production');
  if (!config.cookie.secure) problems.push('COOKIE_SECURE must be true in production');
  if (!config.cookie.name.startsWith(COOKIE_HOST_PREFIX)) {
    problems.push(`COOKIE_NAME must start with ${COOKIE_HOST_PREFIX} in production`);
  }
  if (config.cors.origins.some((origin) => !origin.startsWith('https://'))) {
    problems.push('CORS_ORIGINS must all be https in production');
  }
  if (problems.length > 0) throw new ConfigError(problems);
}
