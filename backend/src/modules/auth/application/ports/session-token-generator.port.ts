export interface GeneratedSessionToken {
  /** Goes to the browser only. */
  readonly token: string;
  /** Goes to the database only. */
  readonly tokenHash: string;
}

export interface SessionTokenGenerator {
  generate(): GeneratedSessionToken;
  hashToken(token: string): string;
}
