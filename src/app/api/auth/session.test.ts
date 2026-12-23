import assert from "node:assert/strict";
import { after, test } from "node:test";
import { NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/modules/auth/session";
import { POST as login } from "./login/route";
import { POST as logout } from "./logout/route";
import { GET as me } from "./me/route";

const previous = process.env;
process.env = { ...previous, MONGODB_URI: "", NEXT_PUBLIC_APP_URL: "http://localhost" };
after(() => { process.env = previous; });

function request(action: "login" | "logout", body?: string, origin = "http://localhost") {
  return new NextRequest("http://localhost/api/auth/" + action, {
    method: "POST",
    headers: { host: "localhost", origin, "content-type": "application/json" },
    body,
  });
}

test("login and logout reject foreign or missing origins without setting cookies", async () => {
  for (const origin of ["", "null", "https://elsewhere.example"]) {
    const results = [await login(request("login", "{}", origin)), await logout(request("logout", undefined, origin))];
    for (const response of results) {
      assert.equal(response.status, 403);
      assert.equal(response.headers.has("set-cookie"), false);
    }
  }
});

test("invalid login input is rejected before using the database", async () => {
  for (const payload of ["{", JSON.stringify({ email: "ada@example.com", password: "existing", role: "ADMIN" })]) {
    const response = await login(request("login", payload));
    assert.equal(response.status, 400);
    assert.equal((await response.json()).error.code, "VALIDATION_ERROR");
  }
  const response = await login(request("login", JSON.stringify({ email: "wrong", password: "" })));
  assert.deepEqual((await response.json()).error.details, {
    email: "Enter a valid email address.", password: "Enter your password.",
  });
});

test("missing and malformed cookies cannot authorize a request", async () => {
  for (const token of ["", "malformed"]) {
    const headers = { cookie: SESSION_COOKIE + "=" + token };
    const current = await me(new NextRequest("http://localhost/api/auth/me", { headers }));
    assert.equal(current.status, 401);
    assert.equal(current.headers.get("cache-control"), "no-store");
    const signOut = request("logout");
    if (token) signOut.cookies.set(SESSION_COOKIE, token);
    const ended = await logout(signOut);
    assert.equal(ended.status, 401);
    assert.equal(ended.cookies.get(SESSION_COOKIE)?.maxAge, 0);
  }
});
