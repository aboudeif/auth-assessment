import { ConfigError, COOKIE_HOST_PREFIX, loadAppConfig } from './app-config';

const REQUIRED_ENV = {
  MONGODB_URI: 'mongodb://localhost:27017/test',
  CORS_ORIGINS: 'http://localhost:5173',
};

const PRODUCTION_ENV = {
  ...REQUIRED_ENV,
  NODE_ENV: 'production',
  CORS_ORIGINS: 'https://app.example.com',
  COOKIE_NAME: `${COOKIE_HOST_PREFIX}sid`,
  COOKIE_SECURE: 'true',
};

describe('loadAppConfig', () => {
  it('applies defaults and converts units', () => {
    const config = loadAppConfig(REQUIRED_ENV);

    expect(config.environment).toBe('development');
    expect(config.session.normal).toEqual({ idleMs: 1_800_000, absoluteMs: 28_800_000 });
    expect(config.session.remembered).toEqual({ idleMs: 604_800_000, absoluteMs: 2_592_000_000 });
    expect(config.session.touchIntervalMs).toBe(60_000);
    expect(config.rateLimit).toEqual({ limit: 5, ttlMs: 60_000 });
    expect(config.http.bodyLimitBytes).toBe(10_240);
    expect(config.http.requestReceiveTimeoutMs).toBe(10_000);
    expect(config.argon2).toEqual({ memoryKiB: 19_456, timeCost: 2, parallelism: 1 });
    expect(config.swaggerEnabled).toBe(false);
    expect(config.http.trustProxyHops).toBe(0);
  });

  it('reads string values the way process.env supplies them', () => {
    const config = loadAppConfig({
      ...REQUIRED_ENV,
      PORT: '4000',
      SESSION_IDLE_TTL_MINUTES: '15',
      COOKIE_SECURE: 'true',
      SWAGGER_ENABLED: 'true',
      REQUEST_TIMEOUT_MS: '15000',
    });

    expect(config.port).toBe(4000);
    expect(config.session.normal.idleMs).toBe(900_000);
    expect(config.cookie.secure).toBe(true);
    expect(config.swaggerEnabled).toBe(true);
    expect(config.http.requestReceiveTimeoutMs).toBe(15_000);
  });

  it('fails fast when required variables are missing', () => {
    expect(() => loadAppConfig({})).toThrow(ConfigError);
  });

  it('reports every problem, not just the first', () => {
    expect(() => loadAppConfig({ PORT: 'abc' })).toThrow(
      /MONGODB_URI.*CORS_ORIGINS|CORS_ORIGINS.*MONGODB_URI/,
    );
  });

  it('rejects a wildcard CORS origin', () => {
    expect(() => loadAppConfig({ ...REQUIRED_ENV, CORS_ORIGINS: '*' })).toThrow(ConfigError);
  });

  it('rejects weak Argon2 memory settings', () => {
    expect(() => loadAppConfig({ ...REQUIRED_ENV, ARGON2_MEMORY_KIB: '1024' })).toThrow(
      ConfigError,
    );
  });

  it('rejects an Argon2 time cost the library would refuse', () => {
    expect(() => loadAppConfig({ ...REQUIRED_ENV, ARGON2_TIME_COST: '1' })).toThrow(ConfigError);
  });

  it('rejects non-positive numeric policies', () => {
    expect(() => loadAppConfig({ ...REQUIRED_ENV, THROTTLE_LIMIT: '0' })).toThrow(ConfigError);
  });

  it('accepts a safe production configuration', () => {
    expect(loadAppConfig(PRODUCTION_ENV).cookie).toEqual({
      name: `${COOKIE_HOST_PREFIX}sid`,
      secure: true,
    });
  });

  it.each([
    ['Swagger enabled', { SWAGGER_ENABLED: 'true' }],
    ['insecure cookie', { COOKIE_SECURE: 'false' }],
    ['cookie without __Host- prefix', { COOKIE_NAME: 'sid' }],
    ['non-https origin', { CORS_ORIGINS: 'http://app.example.com' }],
  ])('refuses to boot in production with %s', (_label, override) => {
    expect(() => loadAppConfig({ ...PRODUCTION_ENV, ...override })).toThrow(ConfigError);
  });
});
