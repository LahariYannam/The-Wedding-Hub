import assert from "node:assert/strict";
import { after, test } from "node:test";
import mongoose from "mongoose";
import { POST } from "./route";

const previous = process.env;
process.env = { ...previous, MONGODB_URI: "", NEXT_PUBLIC_APP_URL: "http://localhost" };
after(() => { process.env = previous; });

function request(body: string, origin = "http://localhost", contentType = "application/json") {
  return POST(new Request("http://localhost/api/auth/signup", {
    method: "POST",
    headers: { "content-type": contentType, origin, host: "localhost" },
    body,
  }));
}

test("signup requires a same-origin JSON request", async () => {
  for (const origin of ["", "https://elsewhere.example", "https://localhost", "null"]) {
    const response = await request("{}", origin);
    assert.equal(response.status, 403);
    assert.equal((await response.json()).error.code, "FORBIDDEN");
  }
});

test("signup rejects malformed, oversized and non-JSON requests", async () => {
  const valid = JSON.stringify({ name: "Ada", email: "ada@example.com", password: "a long enough phrase" });
  for (const response of [
    await request("{"),
    await request(valid + " ".repeat(8192)),
    await request(valid, undefined, "text/plain"),
    await request(JSON.stringify({ ...JSON.parse(valid), weddingId: "other" })),
  ]) {
    assert.equal(response.status, 400);
    assert.equal((await response.json()).error.code, "VALIDATION_ERROR");
    assert.equal(response.headers.has("set-cookie"), false);
  }
});

test("validation reports safe field messages without echoing the input", async () => {
  const response = await request(JSON.stringify({ name: " ", email: "bad@", password: "short" }));
  assert.equal(response.status, 400);
  assert.deepEqual((await response.json()).error.details, {
    name: "Enter your name.",
    email: "Enter a valid email address.",
    password: "Use at least 15 characters.",
  });
});

test("an unreachable database returns a retryable signup error and keeps diagnostics on the server", async (t) => {
  process.env.MONGODB_URI = "mongodb://127.0.0.1/example";
  t.after(() => { process.env.MONGODB_URI = ""; });
  const log = t.mock.method(console, "error", () => {});
  t.mock.method(mongoose, "connect", async () => {
    throw new mongoose.Error.MongooseServerSelectionError("Private driver details");
  });
  const response = await request(JSON.stringify({
    name: "Ada", email: "ada@example.com", password: "a long enough phrase",
  }));
  assert.equal(response.status, 503);
  assert.equal(response.headers.has("set-cookie"), false);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.deepEqual(await response.json(), {
    error: {
      code: "EXTERNAL_SERVICE_ERROR",
      message: "Sign-up is temporarily unavailable. Please try again in a few minutes.",
    },
  });
  const diagnostic = log.mock.calls[0].arguments.join(" ");
  assert.match(diagnostic, /IP Access List/);
  assert.doesNotMatch(diagnostic, /Private driver details|127\.0\.0\.1|ada@example\.com/);
});
