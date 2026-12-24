import "server-only";

import { model, models, Schema, type InferSchemaType, type Model } from "mongoose";
import { authDigest } from "./session";

// Fixed windows shared by all server instances. Never store the email in a counter.
const limitSchema = new Schema({
  _id: { type: String, required: true },
  count: { type: Number, required: true },
  expiresAt: { type: Date, required: true, expires: 0 },
}, { collection: "rate_limits", versionKey: false });

const Limit: Model<InferSchemaType<typeof limitSchema>> =
  models.RateLimit ?? model("RateLimit", limitSchema);

async function attempt(key: string, windowMs: number, limit: number) {
  const now = Date.now();
  const end = (Math.floor(now / windowMs) + 1) * windowMs;
  const counter = await Limit.findOneAndUpdate(
    { _id: `${key}:${end}` },
    { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date(end) } },
    { upsert: true, returnDocument: "after" },
  ).orFail();
  return counter.count > limit ? Math.ceil((end - now) / 1000) : 0;
}

const limits = {
  signup: { total: 60, perKey: 5 },
  login: { total: 120, perKey: 10 },
  "forgot-password": { total: 30, perKey: 3 },
  "reset-password": { total: 60, perKey: 5 },
};

export type AuthAction = keyof typeof limits;

export async function authRetryAfter(action: AuthAction, identifier: string) {
  const key = authDigest(`${action}-limit`, identifier);
  const { total, perKey } = limits[action];
  await Limit.init();
  return (await attempt(`${action}:all`, 60_000, total))
    || attempt(`${action}:${key}`, 15 * 60_000, perKey);
}
