import { Schema, type Types } from 'mongoose';

export const SESSION_MODEL_NAME = 'Session';

export interface SessionDocument {
  userId: Types.ObjectId;
  tokenHash: string;
  createdAt: Date;
  lastActivityAt: Date;
  expiresAt: Date;
  absoluteExpiresAt: Date;
  rememberMe: boolean;
}

export type SessionRecord = SessionDocument & { _id: Types.ObjectId };

export const SessionSchema = new Schema<SessionDocument>(
  {
    userId: { type: Schema.Types.ObjectId, required: true },
    tokenHash: { type: String, required: true },
    createdAt: { type: Date, required: true },
    lastActivityAt: { type: Date, required: true },
    expiresAt: { type: Date, required: true },
    absoluteExpiresAt: { type: Date, required: true },
    rememberMe: { type: Boolean, required: true },
  },
  { versionKey: false },
);

/** Lookup on every protected request. */
SessionSchema.index({ tokenHash: 1 }, { unique: true });
/**
 * Cleanup only. MongoDB deletes expired documents asynchronously, so the authentication use case
 * still checks expiry itself (ADR-003).
 */
SessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
