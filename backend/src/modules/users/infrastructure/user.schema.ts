import { Schema, type Types } from 'mongoose';

export const USER_MODEL_NAME = 'User';

export interface UserDocument {
  email: string;
  name: string;
  passwordHash: string;
  createdAt: Date;
}

/** A lean (plain object) user read from MongoDB. Never leaves the infrastructure layer. */
export type UserRecord = UserDocument & { _id: Types.ObjectId };

export const UserSchema = new Schema<UserDocument>(
  {
    email: { type: String, required: true },
    name: { type: String, required: true },
    passwordHash: { type: String, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false },
);

/** Uniqueness is enforced here, atomically, not by an existence check (no signup race). */
UserSchema.index({ email: 1 }, { unique: true });
