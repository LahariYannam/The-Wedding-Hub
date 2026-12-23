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
    { _id: `signup:${key}:${end}` },
    { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date(end) } },
    { upsert: true, returnDocument: "after" },
  ).orFail();
  return counter.count > limit ? Math.ceil((end - now) / 1000) : 0;
}

export async function signupRetryAfter(emailNormalized: string) {
  const key = authDigest("signup-limit", emailNormalized);
  await Limit.init();
  return (await attempt("all", 60_000, 60)) || attempt(key, 15 * 60_000, 5);
}
