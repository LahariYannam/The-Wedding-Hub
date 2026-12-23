import "server-only";

import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { emailSchema, normalizeEmail } from "./validation";

// Projection protects normal reads. Serialization must also protect newly created documents.
const toJSON = {
  transform(_document: unknown, values: Record<string, unknown>) {
    delete values.passwordHash;
    delete values.tokenHash;
  },
};

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: {
      type: String,
      required: true,
      trim: true,
      validate: (value: string) => emailSchema.safeParse(value).success,
    },
    emailNormalized: { type: String, required: true, unique: true },
    passwordHash: { type: String, required: true, select: false },
  },
  { collection: "users", strict: "throw", timestamps: true },
);
userSchema.set("toJSON", toJSON);

userSchema.pre("validate", function () {
  if (this.email) this.emailNormalized = normalizeEmail(this.email);
});

// Sessions and password resets store only a hex-encoded SHA-256 token digest.
const tokenFields = {
  userId: { type: Schema.Types.ObjectId, required: true, index: true, ref: "User" },
  tokenHash: { type: String, required: true, unique: true, select: false, match: /^[a-f0-9]{64}$/ },
  expiresAt: { type: Date, required: true, expires: 0 },
} as const;

const sessionSchema = new Schema(
  { ...tokenFields, lastUsedAt: Date },
  { collection: "sessions", strict: "throw", timestamps: { createdAt: true, updatedAt: false } },
);
sessionSchema.set("toJSON", toJSON);

const resetTokenSchema = new Schema(
  { ...tokenFields, usedAt: Date },
  { collection: "password_reset_tokens", strict: "throw", timestamps: { createdAt: true, updatedAt: false } },
);
resetTokenSchema.set("toJSON", toJSON);

// Reuse registered models when Next.js reloads the module in development.
type User = InferSchemaType<typeof userSchema>;
type Session = InferSchemaType<typeof sessionSchema>;
type PasswordResetToken = InferSchemaType<typeof resetTokenSchema>;

export const User: Model<User> = models.User ?? model("User", userSchema);
export const Session: Model<Session> = models.Session ?? model("Session", sessionSchema);
export const PasswordResetToken: Model<PasswordResetToken> =
  models.PasswordResetToken ?? model("PasswordResetToken", resetTokenSchema);
