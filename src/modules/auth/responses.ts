import "server-only";

import { NextResponse } from "next/server";
import { DatabaseConnectionError } from "@/server/db/mongodb";
import { apiError } from "@/server/http";
import { SESSION_COOKIE } from "./session";

// Keep driver details out of the response. Only the connection wrapper supplies safe diagnostics.
export function databaseUnavailable(error: unknown, operation: string) {
  if (!(error instanceof DatabaseConnectionError)) return null;
  console.error(`${operation} unavailable.`, error.message);
  return apiError(503, "EXTERNAL_SERVICE_ERROR",
    `${operation} is temporarily unavailable. Please try again in a few minutes.`);
}

function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
  };
}

export function signedIn(
  result: { user: { id: string; name: string; email: string }; token: string; expiresAt: Date },
  hasWedding: boolean,
  status: 200 | 201,
) {
  const response = NextResponse.json(
    { data: { user: result.user, hasWedding } },
    { status, headers: { "Cache-Control": "no-store" } },
  );
  response.cookies.set(SESSION_COOKIE, result.token, { ...cookieOptions(), expires: result.expiresAt });
  return response;
}

export function signedOut(revoked: boolean) {
  const response = revoked
    ? NextResponse.json({ success: true }, { headers: { "Cache-Control": "no-store" } })
    : apiError(401, "UNAUTHENTICATED", "You’re already signed out.");
  response.cookies.set(SESSION_COOKIE, "", { ...cookieOptions(), expires: new Date(0), maxAge: 0 });
  return response;
}

export function rateLimited(retryAfter: number) {
  const response = apiError(429, "RATE_LIMITED", "Too many attempts. Please try again later.");
  response.headers.set("Retry-After", String(retryAfter));
  return response;
}
