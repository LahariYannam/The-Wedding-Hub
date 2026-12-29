import "server-only";

import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const weddingSchema = new Schema({
  brideName: { type: String, required: true },
  groomName: { type: String, required: true },
  title: String,
  description: String,
  weddingDate: { type: String, required: true },
  timeZone: { type: String, required: true },
  location: {
    city: { type: String, required: true },
    state: String,
    country: String,
    formattedAddress: String,
    latitude: Number,
    longitude: Number,
    googlePlaceId: String,
  },
  website: {
    slug: { type: String, required: true, unique: true, immutable: true },
    isPublished: { type: Boolean, default: false },
  },
  gallery: {
    tokenHash: { type: String, required: true, unique: true, select: false },
    isEnabled: { type: Boolean, default: false },
    guestUploadsEnabled: { type: Boolean, default: false },
  },
  livestream: { isEnabled: { type: Boolean, default: false } },
  createdByUserId: { type: Schema.Types.ObjectId, required: true, ref: "User", immutable: true },
  deletedAt: Date,
}, { collection: "weddings", timestamps: true, strict: "throw" });
weddingSchema.index({ createdAt: 1 });

const membershipSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, required: true, ref: "User", unique: true },
  weddingId: { type: Schema.Types.ObjectId, required: true, ref: "Wedding" },
  role: { type: String, required: true, enum: ["ADMIN", "MANAGER"] },
  joinedAt: { type: Date, default: Date.now },
}, { collection: "wedding_memberships", timestamps: true, strict: "throw" });
membershipSchema.index({ weddingId: 1, userId: 1 }, { unique: true });
membershipSchema.index({ weddingId: 1, role: 1 });

type Wedding = InferSchemaType<typeof weddingSchema>;
type WeddingMembership = InferSchemaType<typeof membershipSchema>;

export const Wedding: Model<Wedding> = models.Wedding ?? model("Wedding", weddingSchema);
export const WeddingMembership: Model<WeddingMembership> =
  models.WeddingMembership ?? model("WeddingMembership", membershipSchema);
