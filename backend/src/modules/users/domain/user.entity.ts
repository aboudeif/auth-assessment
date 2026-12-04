export interface User {
  readonly id: string;
  /** Normalised (trimmed, lower-cased). */
  readonly email: string;
  readonly name: string;
  readonly passwordHash: string;
  readonly createdAt: Date;
}

export type NewUser = Omit<User, 'id' | 'createdAt'>;
