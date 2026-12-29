import { NextResponse, type NextRequest } from "next/server";
import { databaseUnavailable } from "@/modules/auth/responses";
import { SESSION_COOKIE, sessionUser } from "@/modules/auth/session";
import { createWedding, weddingFor } from "@/modules/wedding/service";
import { fieldErrors, weddingSchema } from "@/modules/wedding/validation";
import { apiError, isSameOrigin, readJson } from "@/server/http";

const headers = { "Cache-Control": "private, no-store" };

function signedOut() {
  return apiError(401, "UNAUTHENTICATED", "Sign in to access your wedding.");
}

function failed(error: unknown) {
  const unavailable = databaseUnavailable(error, "Wedding setup");
  if (unavailable) return unavailable;
  console.error("Wedding request failed at /api/wedding.");
  return apiError(500, "INTERNAL_ERROR", "We couldn’t access your wedding. Please try again.");
}

export async function POST(request: NextRequest) {
  try {
    if (!isSameOrigin(request)) return apiError(403, "FORBIDDEN", "Create your wedding from The Wedding Hub.");
    const user = await sessionUser(request.cookies.get(SESSION_COOKIE)?.value);
    if (!user) return signedOut();

    // A stale tab may still hold a draft for the previous signed-in user.
    // This header can only reject a save. Ownership always comes from the session.
    const expectedUser = request.headers.get("X-Expected-User-Id");
    if (expectedUser !== null && expectedUser !== user.id) {
      return apiError(409, "ACCOUNT_CHANGED", "The signed-in account changed. Reload your wedding details.");
    }

    const result = weddingSchema.safeParse(await readJson(request, 16_384));
    if (!result.success) {
      return apiError(400, "VALIDATION_ERROR", "Invalid request data", fieldErrors(result.error));
    }
    const data = await createWedding(user.id, result.data);
    if (!data) return apiError(409, "ALREADY_HAS_WEDDING", "You already belong to a wedding.");
    return NextResponse.json({ data }, { status: 201, headers });
  } catch (error) {
    return failed(error);
  }
}

export async function GET(request: NextRequest) {
  try {
    const user = await sessionUser(request.cookies.get(SESSION_COOKIE)?.value);
    if (!user) return signedOut();
    const current = await weddingFor(user.id);
    if (!current) return apiError(404, "NOT_FOUND", "You haven’t created a wedding yet.");
    return NextResponse.json({ data: current.wedding }, { headers });
  } catch (error) {
    return failed(error);
  }
}
