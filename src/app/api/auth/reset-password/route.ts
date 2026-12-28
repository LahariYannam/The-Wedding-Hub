import { NextResponse } from "next/server";
import { resetPassword } from "@/modules/auth/password-recovery";
import { databaseUnavailable, rateLimited } from "@/modules/auth/responses";
import { authErrors, resetPasswordSchema } from "@/modules/auth/validation";
import { apiError, isSameOrigin, readJson } from "@/server/http";

export async function POST(request: Request) {
  try {
    if (!isSameOrigin(request)) return apiError(403, "FORBIDDEN", "Reset your password from The Wedding Hub.");
    const input = resetPasswordSchema.safeParse(await readJson(request, 8192));
    if (!input.success) {
      return apiError(400, "VALIDATION_ERROR", "Invalid request data", authErrors(input.error));
    }

    const result = await resetPassword(input.data);
    if (result.status === "limited") return rateLimited(result.retryAfter);
    if (result.status === "expired") return apiError(400, "TOKEN_EXPIRED", "This reset link has expired.");
    if (result.status === "invalid") return apiError(400, "INVALID_TOKEN", "This reset link is no longer valid.");
    return NextResponse.json({ success: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const unavailable = databaseUnavailable(error, "Password reset");
    if (unavailable) return unavailable;
    console.error("Password update failed in POST /api/auth/reset-password.");
    return apiError(500, "INTERNAL_ERROR", "We couldn’t save your password. Please try again.");
  }
}
