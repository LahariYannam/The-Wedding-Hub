import "server-only";

import { connectMongoDB } from "@/server/db/mongodb";
import { membershipFor } from "./membership";
import { Session, User } from "./models";
import { passwordMatches } from "./password";
import { authRetryAfter } from "./rate-limit";
import { newSession } from "./session";
import { normalizeEmail, type LoginInput } from "./validation";

export async function login({ email, password }: LoginInput) {
  const connection = await connectMongoDB();
  const emailNormalized = normalizeEmail(email);
  const retryAfter = await authRetryAfter("login", emailNormalized);
  if (retryAfter) return { status: "limited", retryAfter } as const;

  const account = await User.findOne({ emailNormalized }).select("name email +passwordHash").lean();
  const matches = await passwordMatches(password, account?.passwordHash);
  if (!account || !matches) return { status: "invalid" } as const;

  const user = { id: account._id.toString(), name: account.name, email: account.email };
  const { wedding } = await membershipFor(user.id);
  const { token, tokenHash, expiresAt } = newSession();
  // Serialize session creation with password changes. A login that verified
  // the old password must not start a session after a concurrent reset.
  const created = await connection.transaction(async (session) => {
    const result = await User.updateOne(
      { _id: account._id, passwordHash: account.passwordHash },
      { $set: { updatedAt: new Date() } },
      { session },
    );
    if (!result.matchedCount) return false;
    await new Session({ userId: account._id, tokenHash, expiresAt }).save({ session });
    return true;
  });
  if (!created) return { status: "invalid" } as const;
  return { status: "authenticated", user, hasWedding: Boolean(wedding), token, expiresAt } as const;
}
