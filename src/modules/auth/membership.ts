import "server-only";

import { Types } from "mongoose";
import { connectMongoDB } from "@/server/db/mongodb";

type Membership = { userId: Types.ObjectId; weddingId: Types.ObjectId; role: "ADMIN" | "MANAGER" };
type Wedding = { brideName: string; groomName: string; weddingDate: string; deletedAt?: Date | null };

// Read only the fields described by /api/auth/me, using the authenticated user's ID.
export async function membershipFor(userId: string) {
  const { db } = await connectMongoDB();
  if (!db) throw new Error("Database unavailable.");
  const none = { membership: null, wedding: null };
  const member = await db.collection<Membership>("wedding_memberships").findOne(
    { userId: new Types.ObjectId(userId) },
    { projection: { role: 1, weddingId: 1 } },
  );
  if (!member || !(member.weddingId instanceof Types.ObjectId)) return none;

  const wedding = await db.collection<Wedding>("weddings").findOne(
    { _id: member.weddingId, deletedAt: null },
    { projection: { brideName: 1, groomName: 1, weddingDate: 1 } },
  );
  if (!wedding) return none;

  const { brideName, groomName, weddingDate } = wedding;
  return {
    membership: { role: member.role },
    wedding: { id: wedding._id.toString(), brideName, groomName, weddingDate },
  };
}
