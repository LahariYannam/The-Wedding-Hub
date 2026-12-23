import "server-only";

import { mongo } from "mongoose";
import { connectMongoDB } from "@/server/db/mongodb";
import { Session, User } from "./models";
import { newSession } from "./session";
import { hashPassword } from "./password";
import { authRetryAfter } from "./rate-limit";
import { normalizeEmail, type SignupInput } from "./validation";

export async function signup({ name, email, password }: SignupInput) {
  const connection = await connectMongoDB();
  const emailNormalized = normalizeEmail(email);
  const retryAfter = await authRetryAfter("signup", emailNormalized);
  if (retryAfter) return { status: "limited", retryAfter } as const;

  // The unique index must be ready before the first concurrent registrations.
  await Promise.all([User.init(), Session.init()]);
  if (await User.exists({ emailNormalized })) return { status: "duplicate" } as const;

  const passwordHash = await hashPassword(password);
  const { token, tokenHash, expiresAt } = newSession();
  try {
    // A failed session insert must not leave a new account behind.
    const user = await connection.transaction(async (session) => {
      const account = await new User({ name, email, passwordHash }).save({ session });
      await new Session({ userId: account._id, tokenHash, expiresAt }).save({ session });
      return { id: account._id.toString(), name: account.name, email: account.email };
    });
    return { status: "created", user, token, expiresAt } as const;
  } catch (error) {
    if (error instanceof mongo.MongoServerError && error.code === 11000 && error.keyPattern?.emailNormalized) {
      return { status: "duplicate" } as const;
    }
    throw error;
  }
}
