import type { NextRequest } from "next/server";
import { databaseUnavailable, signedOut } from "@/modules/auth/responses";
import { logout, SESSION_COOKIE } from "@/modules/auth/session";
import { apiError, isSameOrigin } from "@/server/http";

export async function POST(request: NextRequest) {
  try {
    if (!isSameOrigin(request)) return apiError(403, "FORBIDDEN", "Sign out from The Wedding Hub.");
    return signedOut(await logout(request.cookies.get(SESSION_COOKIE)?.value));
  } catch (error) {
    const unavailable = databaseUnavailable(error, "Sign-out");
    if (unavailable) return unavailable;
    console.error("Sign-out failed in POST /api/auth/logout.");
    return apiError(500, "INTERNAL_ERROR", "We couldn’t sign you out. Please try again.");
  }
}
