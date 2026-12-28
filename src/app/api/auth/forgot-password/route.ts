import { after, NextResponse } from "next/server";
import { requestPasswordReset } from "@/modules/auth/password-recovery";
import { databaseUnavailable, rateLimited } from "@/modules/auth/responses";
import { authErrors, forgotPasswordSchema } from "@/modules/auth/validation";
import { apiError, isSameOrigin, readJson } from "@/server/http";

export async function POST(request: Request) {
  try {
    if (!isSameOrigin(request)) return apiError(403, "FORBIDDEN", "Request a link from The Wedding Hub.");
    const input = forgotPasswordSchema.safeParse(await readJson(request, 8192));
    if (!input.success) {
      return apiError(400, "VALIDATION_ERROR", "Invalid request data", authErrors(input.error));
    }
    const result = await requestPasswordReset(input.data.email);
    if (result.status === "limited") return rateLimited(result.retryAfter);
    if (result.status === "unavailable") {
      return apiError(503, "EXTERNAL_SERVICE_ERROR", "Password reset emails are unavailable. Please try again later.");
    }
    after(async () => {
      try {
        await result.deliver();
      } catch {
        console.error("Password reset delivery failed. Check the database and email service.");
      }
    });
    return NextResponse.json({ success: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const unavailable = databaseUnavailable(error, "Password recovery");
    if (unavailable) return unavailable;
    console.error("Reset request failed in POST /api/auth/forgot-password.");
    return apiError(500, "INTERNAL_ERROR", "We couldn’t process your request. Please try again.");
  }
}
