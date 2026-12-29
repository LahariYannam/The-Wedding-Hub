import "server-only";

import { createHmac, randomBytes } from "node:crypto";
import { connectMongoDB } from "@/server/db/mongodb";
import { Session, User } from "./models";
import type { AuthAction } from "./rate-limit";

export const SESSION_COOKIE = "wedding_hub_session";

export function authDigest(purpose: "session" | "reset-token" | "gallery-link" | `${AuthAction}-limit`, value: string) {
  const key = process.env.AUTH_SECRET;
  if (!key || !/^[0-9a-f]{64}$/i.test(key)) {
    throw new Error("Configure AUTH_SECRET with a 32-byte hex key.");
  }
  return createHmac("sha256", Buffer.from(key, "hex")).update(purpose + ":" + value).digest("hex");
}

export function newSession() {
  const token = randomBytes(32).toString("base64url");
  return {
    token,
    tokenHash: authDigest("session", token),
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  };
}

async function activeSession(token?: string) {
  if (!token || !/^[\w-]{43}$/.test(token)) return null;
  await connectMongoDB();
  // The TTL monitor may not have removed expired documents yet.
  return { tokenHash: authDigest("session", token), expiresAt: { $gt: new Date() } };
}

export async function sessionUser(token?: string) {
  const filter = await activeSession(token);
  if (!filter) return null;
  const session = await Session.findOne(filter).select("userId").lean();
  if (!session) return null;
  const user = await User.findById(session.userId).select("name email").lean();
  return user ? { id: user._id.toString(), name: user.name, email: user.email } : null;
}

export async function logout(token?: string) {
  const filter = await activeSession(token);
  if (!filter) return false;
  return (await Session.deleteOne(filter)).deletedCount === 1;
}
