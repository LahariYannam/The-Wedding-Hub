import "server-only";

import { createHmac, randomBytes } from "node:crypto";
import { connectMongoDB } from "@/server/db/mongodb";
import { Session } from "./models";

export const SESSION_COOKIE = "wedding_hub_session";

export function authDigest(purpose: "session" | "signup-limit", value: string) {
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

export async function hasActiveSession(token?: string) {
  if (!token || !/^[\w-]{43}$/.test(token)) return false;
  const tokenHash = authDigest("session", token);
  await connectMongoDB();
  // The TTL monitor may not have removed expired documents yet.
  return Boolean(await Session.exists({ tokenHash, expiresAt: { $gt: new Date() } }));
}
