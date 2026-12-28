import { login } from "@/modules/auth/login";
import { databaseUnavailable, rateLimited, signedIn } from "@/modules/auth/responses";
import { authErrors, loginSchema } from "@/modules/auth/validation";
import { apiError, isSameOrigin, readJson } from "@/server/http";

export async function POST(request: Request) {
  try {
    if (!isSameOrigin(request)) return apiError(403, "FORBIDDEN", "Sign in from The Wedding Hub.");

    const input = loginSchema.safeParse(await readJson(request, 8192));
    if (!input.success) {
      return apiError(400, "VALIDATION_ERROR", "Invalid request data", authErrors(input.error));
    }
    const result = await login(input.data);
    if (result.status === "limited") return rateLimited(result.retryAfter);
    if (result.status === "invalid") {
      return apiError(401, "UNAUTHENTICATED", "Invalid email or password.");
    }
    return signedIn(result, result.hasWedding, 200);
  } catch (error) {
    const unavailable = databaseUnavailable(error, "Sign-in");
    if (unavailable) return unavailable;
    console.error("Sign-in failed in POST /api/auth/login.");
    return apiError(500, "INTERNAL_ERROR", "We couldn’t sign you in. Please try again.");
  }
}
