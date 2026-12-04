import { NodeSessionTokenGenerator } from './node-session-token-generator';

describe('NodeSessionTokenGenerator', () => {
  const generator = new NodeSessionTokenGenerator();

  it('produces 256-bit URL-safe tokens', () => {
    const { token } = generator.generate();

    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });

  it('never repeats a token', () => {
    const tokens = new Set(Array.from({ length: 100 }, () => generator.generate().token));

    expect(tokens.size).toBe(100);
  });

  it('returns a hex SHA-256 hash that matches hashToken', () => {
    const { token, tokenHash } = generator.generate();

    expect(tokenHash).toMatch(/^[0-9a-f]{64}$/);
    expect(generator.hashToken(token)).toBe(tokenHash);
    expect(tokenHash).not.toContain(token);
  });
});
