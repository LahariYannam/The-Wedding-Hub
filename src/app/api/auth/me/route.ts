import { type NextRequest, NextResponse } from "next/server";
import { membershipFor } from "@/modules/auth/membership";
import { databaseUnavailable } from "@/modules/auth/responses";
import { SESSION_COOKIE, sessionUser } from "@/modules/auth/session";
import { apiError } from "@/server/http";

export async function GET(request: NextRequest) {
  try {
    const user = await sessionUser(request.cookies.get(SESSION_COOKIE)?.value);
    if (!user) return apiError(401, "UNAUTHENTICATED", "Please sign in.");
    const { membership, wedding } = await membershipFor(user.id);
    return NextResponse.json(
      { data: { user, membership, wedding } },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    const unavailable = databaseUnavailable(error, "Account lookup");
    if (unavailable) return unavailable;
    console.error("Account lookup failed in GET /api/auth/me.");
    return apiError(500, "INTERNAL_ERROR", "We couldn’t check your account. Please try again.");
  }
}
