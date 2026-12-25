import { rateLimited, signedIn } from "@/modules/auth/responses";
import { signup } from "@/modules/auth/signup";
import { authErrors, signupSchema } from "@/modules/auth/validation";
import { DatabaseConnectionError } from "@/server/db/mongodb";
import { apiError, isSameOrigin, readJson } from "@/server/http";

export async function POST(request: Request) {
  try {
    if (!isSameOrigin(request)) {
      return apiError(403, "FORBIDDEN", "Create your account from The Wedding Hub.");
    }
    const input = signupSchema.safeParse(await readJson(request, 8192));
    if (!input.success) {
      return apiError(400, "VALIDATION_ERROR", "Invalid request data", authErrors(input.error));
    }

    const result = await signup(input.data);
    if (result.status === "limited") return rateLimited(result.retryAfter);
    if (result.status === "duplicate") {
      return apiError(409, "EMAIL_ALREADY_EXISTS", "An account already exists for this email address.");
    }

    return signedIn(result, false, 201);
  } catch (error) {
    if (error instanceof DatabaseConnectionError) {
      console.error("Sign-up unavailable.", error.message);
      return apiError(503, "EXTERNAL_SERVICE_ERROR", "Sign-up is temporarily unavailable. Please try again in a few minutes.");
    }
    console.error("Account creation failed in POST /api/auth/signup.");
    return apiError(500, "INTERNAL_ERROR", "We couldn’t create your account. Please try again.");
  }
}
