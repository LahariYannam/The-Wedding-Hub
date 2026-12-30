import assert from "node:assert/strict";
import { test } from "node:test";
import mongoose from "mongoose";
import { NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/modules/auth/session";
import { GET as readWedding, PATCH as editWedding, POST as createWedding } from "../wedding/route";
import { POST as forgot } from "./forgot-password/route";
import { POST as login } from "./login/route";
import { POST as logout } from "./logout/route";
import { GET as me } from "./me/route";
import { POST as reset } from "./reset-password/route";
import { POST as signup } from "./signup/route";

test("auth and wedding endpoints report database outages without changing the session", async (t) => {
  const previous = process.env;
  const origin = "http://127.0.0.1:3000";
  process.env = {
    ...previous, NEXT_PUBLIC_APP_URL: origin, MONGODB_URI: "mongodb://127.0.0.1/test",
    RESEND_API_KEY: "test-only", RESEND_FROM_EMAIL: "sender@example.com",
  };
  t.after(() => { process.env = previous; });
  t.mock.method(console, "error", () => {});
  t.mock.method(mongoose, "connect", async () => {
    throw new mongoose.Error.MongooseServerSelectionError("Private connection details");
  });

  const email = "review@example.com";
  const password = "a long test passphrase";
  const routes = [
    ["auth/signup", signup, { name: "Sam", email, password }],
    ["auth/login", login, { email, password }],
    ["auth/logout", logout, undefined],
    ["auth/me", me, undefined],
    ["auth/forgot-password", forgot, { email }],
    ["auth/reset-password", reset, { password, token: "t".repeat(43) }],
    ["wedding", createWedding, {}],
    ["wedding", editWedding, { title: "Our day" }],
    ["wedding", readWedding, undefined],
  ] as const;

  for (const [path, handler, body] of routes) {
    const request = new NextRequest(`${origin}/api/${path}`, {
      method: handler === me || handler === readWedding ? "GET" : handler === editWedding ? "PATCH" : "POST",
      headers: {
        Host: new URL(origin).host, Origin: origin, "Content-Type": "application/json",
        Cookie: `${SESSION_COOKIE}=${"s".repeat(43)}`,
      },
      body: JSON.stringify(body),
    });
    const response = await handler(request);
    assert.equal(response.status, 503, path);
    assert.equal(response.headers.get("cache-control"), "no-store", path);
    assert.equal(response.headers.has("set-cookie"), false, path);
    const payload = await response.json();
    assert.equal(payload.error.code, "EXTERNAL_SERVICE_ERROR", path);
    assert.match(payload.error.message, /temporarily unavailable/i);
    assert.doesNotMatch(JSON.stringify(payload), /Private connection details|127\.0\.0\.1|MongoDB|review@example/i);
  }
});
