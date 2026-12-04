import type {
  GeneratedSessionToken,
  SessionTokenGenerator,
} from '../../src/modules/auth/application/ports/session-token-generator.port';

export class FakeSessionTokenGenerator implements SessionTokenGenerator {
  private sequence = 0;

  generate(): GeneratedSessionToken {
    this.sequence += 1;
    const token = `token-${this.sequence}`;
    return { token, tokenHash: this.hashToken(token) };
  }

  hashToken(token: string): string {
    return `hash(${token})`;
  }
}
