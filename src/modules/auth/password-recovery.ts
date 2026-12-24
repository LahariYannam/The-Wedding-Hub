import "server-only";

import { randomBytes } from "node:crypto";
import { connectMongoDB } from "@/server/db/mongodb";
import { emailConfig, sendEmail } from "@/server/email/resend";
import { PasswordResetToken, Session, User } from "./models";
import { hashPassword } from "./password";
import { authRetryAfter } from "./rate-limit";
import { authDigest } from "./session";
import { normalizeEmail, RESET_LINK_MINUTES, type ResetPasswordInput } from "./validation";

export function resetOrigin() {
  const value = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (!value || !URL.canParse(value)) return null;
  const url = new URL(value);
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (url.protocol !== "https:" && !(local && url.protocol === "http:")) return null;
  if (url.username || url.password || url.pathname !== "/" || url.search || url.hash) return null;
  return url.origin;
}

export async function requestPasswordReset(email: string) {
  const origin = resetOrigin();
  const config = emailConfig();
  if (!origin || !config) return { status: "unavailable" } as const;

  await connectMongoDB();
  const emailNormalized = normalizeEmail(email);
  const retryAfter = await authRetryAfter("forgot-password", emailNormalized);
  if (retryAfter) return { status: "limited", retryAfter } as const;

  // Defer all account-dependent work until after the same response goes out.
  const deliver = async () => {
    const user = await User.findOne({ emailNormalized }).select("email").lean();
    if (!user) return;
    const token = randomBytes(32).toString("base64url");
    const link = new URL("/reset-password", origin);
    // Fragments stay in the browser and out of HTTP request URLs and logs.
    link.hash = "token=" + token;
    await PasswordResetToken.init();
    const saved = await PasswordResetToken.create({
      userId: user._id,
      tokenHash: authDigest("reset-token", token),
      expiresAt: new Date(Date.now() + RESET_LINK_MINUTES * 60_000),
    });
    try {
      await sendEmail(config, {
        to: user.email,
        subject: "Reset your Wedding Hub password",
        text: [
          "Use this link to choose a new password for The Wedding Hub.",
          link.href,
          `This link works once and expires in ${RESET_LINK_MINUTES} minutes.`,
          "If you didn’t request this email, you can ignore it. Your password will stay the same.",
        ].join("\n\n"),
      });
    } catch (error) {
      await PasswordResetToken.deleteOne({ _id: saved._id });
      throw error;
    }
  };
  return { status: "accepted", deliver } as const;
}

export async function resetPassword({ token, password }: ResetPasswordInput) {
  const connection = await connectMongoDB();
  const retryAfter = await authRetryAfter("reset-password", token);
  if (retryAfter) return { status: "limited", retryAfter } as const;

  const filter = { tokenHash: authDigest("reset-token", token), usedAt: null };
  const candidate = await PasswordResetToken.findOne(filter).select("expiresAt").lean();
  if (!candidate) return { status: "invalid" } as const;
  if (candidate.expiresAt.getTime() <= Date.now()) return { status: "expired" } as const;

  // Hash outside the transaction, then check expiry and single use again
  // while claiming the token. A failed write rolls back the entire reset.
  const passwordHash = await hashPassword(password);
  return connection.transaction(async (session) => {
    const now = new Date();
    const claimed = await PasswordResetToken.findOneAndUpdate(
      { ...filter, expiresAt: { $gt: now } }, { $set: { usedAt: now } }, { session },
    );
    if (!claimed) {
      return candidate.expiresAt <= now ? { status: "expired" } as const : { status: "invalid" } as const;
    }
    const userId = claimed.userId;
    const result = await User.updateOne({ _id: userId }, { $set: { passwordHash } }, { session });
    if (!result.matchedCount) return { status: "invalid" } as const;
    await PasswordResetToken.updateMany({ userId, usedAt: null }, { $set: { usedAt: now } }, { session });
    await Session.deleteMany({ userId }, { session });
    return { status: "updated" } as const;
  });
}
