import assert from "node:assert/strict";
import { test } from "node:test";
import { unstable_getResponseFromNextConfig } from "next/experimental/testing/server";
import nextConfig from "../../next.config";
import { isSameOrigin } from "./http";

const numeric = "http://127.0.0.1:3000";
const named = "http://localhost:3000";

function visit(url: string) {
  return unstable_getResponseFromNextConfig({ url, nextConfig, headers: { host: new URL(url).host } });
}

test("the local sign-in destination can load dev assets without expanding API origins", async (t) => {
  const previous = process.env;
  t.after(() => { process.env = previous; });
  process.env = { ...previous, NODE_ENV: "development", NEXT_PUBLIC_APP_URL: numeric };
  const rule = (await nextConfig.redirects!()).find(({ source }) => source === "/login");
  assert.ok(rule);
  const destination = new URL(rule.destination);
  assert.equal(destination.origin, numeric);
  assert.deepEqual(nextConfig.allowedDevOrigins, [destination.hostname]);

  for (const origin of [numeric, named, "https://unrelated.example"]) {
    const request = new Request(numeric + "/api/auth/signup", {
      method: "POST", headers: { host: destination.host, origin },
    });
    assert.equal(isSameOrigin(request), origin === numeric);
  }
});

test("development pages use the configured local address without redirecting API requests", async (t) => {
  const previous = process.env;
  t.after(() => { process.env = previous; });
  process.env = { ...previous, NODE_ENV: "development", NEXT_PUBLIC_APP_URL: numeric };
  // Next's testing helper reconstructs absolute URLs using hostname alone.
  // Check the complete destination including its port on the actual rules.
  const rules = await nextConfig.redirects!();
  for (const page of ["/", "/signup", "/login", "/forgot-password", "/reset-password", "/account"]) {
    assert.equal(rules.find((rule) => rule.source === page)?.destination, numeric + page);
    const result = await visit(named + page);
    assert.equal(result.status, 307);
    assert.equal((await visit(numeric + page)).headers.has("location"), false);
  }

  for (const url of [named + "/api/auth/login", named + "/api/wedding", "http://localhost:3100/login", "https://example.com/login"]) {
    assert.equal((await visit(url)).headers.has("location"), false);
  }
  process.env.NEXT_PUBLIC_APP_URL = "http://localhost";
  const result = await visit("http://127.0.0.1/login?afterReset=1");
  assert.equal(result.headers.get("location"), "http://localhost/login?afterReset=1");
});

test("development redirects are off for deployed or missing origins and in production", async (t) => {
  const previous = process.env;
  t.after(() => { process.env = previous; });
  for (const value of ["", "https://example.com", "http://localhost:3000.example.com", numeric + "/wrong"]) {
    process.env = { ...previous, NODE_ENV: "development", NEXT_PUBLIC_APP_URL: value };
    assert.deepEqual(await nextConfig.redirects!(), []);
  }
  process.env = { ...previous, NODE_ENV: "production", NEXT_PUBLIC_APP_URL: numeric };
  assert.deepEqual(await nextConfig.redirects!(), []);
});
