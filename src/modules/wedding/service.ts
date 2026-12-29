import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { mongo, Types } from "mongoose";
import { authDigest } from "@/modules/auth/session";
import { connectMongoDB } from "@/server/db/mongodb";
import { Wedding, WeddingMembership } from "./models";
import type { WeddingInput } from "./validation";

function baseSlug({ brideName, groomName, weddingDate }: WeddingInput) {
  const names = [brideName, groomName].join("-").normalize("NFKD").toLowerCase()
    .replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-")
    .slice(0, 80).replace(/^-|-$/g, "");
  return (names || "wedding") + "-" + weddingDate.split("-").reverse().join("");
}

export async function createWedding(userId: string, input: WeddingInput) {
  const db = await connectMongoDB();
  await Promise.all([Wedding.init(), WeddingMembership.init()]);
  if (await WeddingMembership.exists({ userId })) return null;

  const id = new Types.ObjectId();
  // The same wedding and server key can reproduce a stable link. Persist only
  // its digest. No gallery access is enabled or returned by onboarding.
  const galleryToken = authDigest("gallery-link", id.toHexString());
  const tokenHash = createHash("sha256").update(galleryToken).digest("hex");
  const base = baseSlug(input);
  for (let attempt = 0; ; attempt++) {
    const slug = attempt === 0 ? base : base + "-" + (attempt === 1 ? "2" : randomBytes(6).toString("hex"));
    try {
      return await db.transaction(async (session) => {
        const wedding = await new Wedding({
          ...input, _id: id, createdByUserId: userId, website: { slug }, gallery: { tokenHash },
        }).save({ session });
        await new WeddingMembership({ userId, weddingId: id, role: "ADMIN" }).save({ session });
        return {
          id: id.toString(), brideName: wedding.brideName, groomName: wedding.groomName,
          weddingDate: wedding.weddingDate, website: { slug },
        };
      });
    } catch (error) {
      // Unique indexes also protect two tabs that both passed the early check.
      if (!(error instanceof mongo.MongoServerError) || error.code !== 11000) throw error;
      if (error.keyPattern?.userId) return null;
      if (!error.keyPattern?.["website.slug"] || attempt >= 3) throw error;
    }
  }
}

export async function weddingFor(userId: string) {
  await connectMongoDB();
  const member = await WeddingMembership.findOne({ userId }).select("weddingId role").lean();
  if (!member) return null;

  const wedding = await Wedding.findOne({ _id: member.weddingId, deletedAt: null })
    .select("brideName groomName title description weddingDate timeZone location website gallery.isEnabled gallery.guestUploadsEnabled livestream")
    .lean();
  // A broken reference is not permission to create another wedding.
  if (!wedding) throw new Error("Wedding membership is unavailable.");

  const { _id, ...details } = wedding;
  return { role: member.role, wedding: { id: _id.toString(), ...details } };
}
