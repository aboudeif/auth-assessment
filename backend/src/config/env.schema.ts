import Joi from 'joi';

export const NODE_ENVIRONMENTS = ['development', 'test', 'production'] as const;
export const LOG_LEVELS = ['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'] as const;

/** Single source of truth for defaults. `.env.example` mirrors these for documentation. */
export const ENV_DEFAULTS = {
  PORT: 3000,
  SESSION_IDLE_TTL_MINUTES: 30,
  SESSION_ABSOLUTE_TTL_HOURS: 8,
  REMEMBER_IDLE_TTL_DAYS: 7,
  REMEMBER_ABSOLUTE_TTL_DAYS: 30,
  SESSION_ACTIVITY_TOUCH_INTERVAL_SECONDS: 60,
  ARGON2_MEMORY_KIB: 19_456,
  ARGON2_TIME_COST: 2,
  ARGON2_PARALLELISM: 1,
  THROTTLE_LIMIT: 5,
  THROTTLE_TTL_SECONDS: 60,
  BODY_LIMIT_KB: 10,
  REQUEST_TIMEOUT_MS: 10_000,
  TRUST_PROXY_HOPS: 0,
} as const;

/** Accepts multi-host replica-set URIs, which a strict URL parser would reject. */
const MONGODB_URI_PATTERN = /^mongodb(\+srv)?:\/\/\S+$/;

/** OWASP minimum for Argon2id is 19 MiB; refuse anything weaker. */
const ARGON2_MIN_MEMORY_KIB = 19_456;

/** The argon2 library itself rejects a time cost below 2, so validate it at startup. */
const ARGON2_MIN_TIME_COST = 2;

export interface ValidatedEnv {
  NODE_ENV: (typeof NODE_ENVIRONMENTS)[number];
  PORT: number;
  LOG_LEVEL: (typeof LOG_LEVELS)[number];
  SWAGGER_ENABLED: boolean;
  MONGODB_URI: string;
  CORS_ORIGINS: string;
  COOKIE_NAME: string;
  COOKIE_SECURE: boolean;
  SESSION_IDLE_TTL_MINUTES: number;
  SESSION_ABSOLUTE_TTL_HOURS: number;
  REMEMBER_IDLE_TTL_DAYS: number;
  REMEMBER_ABSOLUTE_TTL_DAYS: number;
  SESSION_ACTIVITY_TOUCH_INTERVAL_SECONDS: number;
  ARGON2_MEMORY_KIB: number;
  ARGON2_TIME_COST: number;
  ARGON2_PARALLELISM: number;
  THROTTLE_LIMIT: number;
  THROTTLE_TTL_SECONDS: number;
  BODY_LIMIT_KB: number;
  REQUEST_TIMEOUT_MS: number;
  TRUST_PROXY_HOPS: number;
}

const positiveInteger = (defaultValue: number): Joi.NumberSchema =>
  Joi.number().integer().positive().default(defaultValue);

export const envSchema = Joi.object<ValidatedEnv>({
  NODE_ENV: Joi.string()
    .valid(...NODE_ENVIRONMENTS)
    .default('development'),
  PORT: Joi.number().port().default(ENV_DEFAULTS.PORT),
  LOG_LEVEL: Joi.string()
    .valid(...LOG_LEVELS)
    .default('info'),
  SWAGGER_ENABLED: Joi.boolean().default(false),
  MONGODB_URI: Joi.string().pattern(MONGODB_URI_PATTERN).required(),
  CORS_ORIGINS: Joi.string().required(),
  COOKIE_NAME: Joi.string()
    .pattern(/^[A-Za-z0-9_-]+$/)
    .default('sid'),
  COOKIE_SECURE: Joi.boolean().default(false),
  SESSION_IDLE_TTL_MINUTES: positiveInteger(ENV_DEFAULTS.SESSION_IDLE_TTL_MINUTES),
  SESSION_ABSOLUTE_TTL_HOURS: positiveInteger(ENV_DEFAULTS.SESSION_ABSOLUTE_TTL_HOURS),
  REMEMBER_IDLE_TTL_DAYS: positiveInteger(ENV_DEFAULTS.REMEMBER_IDLE_TTL_DAYS),
  REMEMBER_ABSOLUTE_TTL_DAYS: positiveInteger(ENV_DEFAULTS.REMEMBER_ABSOLUTE_TTL_DAYS),
  SESSION_ACTIVITY_TOUCH_INTERVAL_SECONDS: positiveInteger(
    ENV_DEFAULTS.SESSION_ACTIVITY_TOUCH_INTERVAL_SECONDS,
  ),
  ARGON2_MEMORY_KIB: Joi.number()
    .integer()
    .min(ARGON2_MIN_MEMORY_KIB)
    .default(ENV_DEFAULTS.ARGON2_MEMORY_KIB),
  ARGON2_TIME_COST: Joi.number()
    .integer()
    .min(ARGON2_MIN_TIME_COST)
    .default(ENV_DEFAULTS.ARGON2_TIME_COST),
  ARGON2_PARALLELISM: positiveInteger(ENV_DEFAULTS.ARGON2_PARALLELISM),
  THROTTLE_LIMIT: positiveInteger(ENV_DEFAULTS.THROTTLE_LIMIT),
  THROTTLE_TTL_SECONDS: positiveInteger(ENV_DEFAULTS.THROTTLE_TTL_SECONDS),
  BODY_LIMIT_KB: positiveInteger(ENV_DEFAULTS.BODY_LIMIT_KB),
  REQUEST_TIMEOUT_MS: positiveInteger(ENV_DEFAULTS.REQUEST_TIMEOUT_MS),
  TRUST_PROXY_HOPS: Joi.number().integer().min(0).default(ENV_DEFAULTS.TRUST_PROXY_HOPS),
});
