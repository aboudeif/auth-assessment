export interface Session {
  readonly id: string;
  readonly userId: string;
  /** SHA-256 of the raw token. The raw token is never stored. */
  readonly tokenHash: string;
  readonly createdAt: Date;
  readonly lastActivityAt: Date;
  /** Effective expiry = min(idle expiry, absolute expiry). Also the TTL-cleanup field. */
  readonly expiresAt: Date;
  readonly absoluteExpiresAt: Date;
  readonly rememberMe: boolean;
}

export type NewSession = Omit<Session, 'id'>;

export interface SessionActivityUpdate {
  readonly lastActivityAt: Date;
  readonly expiresAt: Date;
}
