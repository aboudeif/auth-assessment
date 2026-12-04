import { createHash, randomBytes } from 'node:crypto';

import type {
  GeneratedSessionToken,
  SessionTokenGenerator,
} from '../application/ports/session-token-generator.port';

/** 256 bits from the CSPRNG. */
const SESSION_TOKEN_BYTES = 32;

export class NodeSessionTokenGenerator implements SessionTokenGenerator {
  generate(): GeneratedSessionToken {
    const token = randomBytes(SESSION_TOKEN_BYTES).toString('base64url');
    return { token, tokenHash: this.hashToken(token) };
  }

  /** SHA-256 is enough here: the input is high-entropy, unlike a password. */
  hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }
}
