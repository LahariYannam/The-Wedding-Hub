import assert from "node:assert/strict";
import { after, test } from "node:test";
import { resetOrigin } from "@/modules/auth/password-recovery";
import { POST as forgot } from "./forgot-password/route";
import { POST as reset } from "./reset-password/route";

const previous = process.env;
process.env = {
  ...previous, MONGODB_URI: "", RESEND_API_KEY: "", RESEND_FROM_EMAIL: "",
  NEXT_PUBLIC_APP_URL: "http://localhost",
};
after(() => { process.env = previous; });

function request(body: unknown, origin = "http://localhost") {
  return new Request("http://localhost/api/auth", {
    method: "POST",
    headers: { host: "localhost", origin, "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

test("only a configured HTTPS origin or loopback can receive reset links", (t) => {
  t.after(() => { process.env.NEXT_PUBLIC_APP_URL = "http://localhost"; });
  for (const unsafe of ["", "invalid", "http://example.com", "https://user@example.com",
    "https://example.com/path", "https://example.com?q=1", "https://example.com/#x"]) {
    process.env.NEXT_PUBLIC_APP_URL = unsafe;
    assert.equal(resetOrigin(), null);
  }
  for (const safe of ["http://localhost:3000", "http://127.0.0.1:3000", "https://app.example.com"]) {
    process.env.NEXT_PUBLIC_APP_URL = safe + "/";
    assert.equal(resetOrigin(), safe);
  }
});

test("both recovery endpoints enforce origin, input and body limits before database access", async () => {
  for (const post of [forgot, reset]) {
    for (const origin of ["", "https://foreign.example"]) {
      assert.equal((await post(request({}, origin))).status, 403);
    }
    for (const body of [{}, { role: "ADMIN" }, { token: "x".repeat(8192) }]) {
      const response = await post(request(body));
      assert.equal(response.status, 400);
      assert.equal((await response.json()).error.code, "VALIDATION_ERROR");
      assert.equal(response.headers.has("set-cookie"), false);
    }
  }
  const response = await reset(request({ token: "sample", password: "short" }));
  assert.deepEqual((await response.json()).error.details, { password: "Use at least 15 characters." });
});

test("missing delivery settings return a generic outage before any account lookup", async () => {
  const response = await forgot(request({ email: "visitor@example.com" }));
  assert.equal(response.status, 503);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.equal((await response.json()).error.code, "EXTERNAL_SERVICE_ERROR");
});
