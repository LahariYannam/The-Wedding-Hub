import { NextResponse } from "next/server";
import { SESSION_COOKIE } from "@/modules/auth/session";
import { signup } from "@/modules/auth/signup";
import { signupErrors, signupSchema } from "@/modules/auth/validation";
import { apiError, isSameOrigin, readJson } from "@/server/http";

export async function POST(request: Request) {
  try {
    if (!isSameOrigin(request)) {
      return apiError(403, "FORBIDDEN", "Create your account from The Wedding Hub.");
    }
    const input = signupSchema.safeParse(await readJson(request, 8192));
    if (!input.success) {
      return apiError(400, "VALIDATION_ERROR", "Invalid request data", signupErrors(input.error));
    }

    const result = await signup(input.data);
    if (result.status === "limited") {
      const response = apiError(429, "RATE_LIMITED", "Too many sign-up attempts. Please try again later.");
      response.headers.set("Retry-After", String(result.retryAfter));
      return response;
    }
    if (result.status === "duplicate") {
      return apiError(409, "EMAIL_ALREADY_EXISTS", "An account already exists for this email address.");
    }

    const response = NextResponse.json(
      { data: { user: result.user, hasWedding: false } },
      { status: 201, headers: { "Cache-Control": "no-store" } },
    );
    response.cookies.set(SESSION_COOKIE, result.token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      expires: result.expiresAt,
    });
    return response;
  } catch {
    console.error("Account creation failed in POST /api/auth/signup.");
    return apiError(500, "INTERNAL_ERROR", "We couldn’t create your account. Please try again.");
  }
}
