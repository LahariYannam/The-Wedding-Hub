import assert from "node:assert/strict";
import { test } from "node:test";
import {
  forgotPasswordSchema,
  loginSchema,
  normalizeEmail,
  resetPasswordSchema,
  signupSchema,
} from "./validation";

const email = "Ananya.R+plan@example.com";
const password = "  a long phrase with spaces  ";

test("signup trims names and email but preserves password and email spelling", () => {
  const account = signupSchema.parse({ name: "  Ananya Rao ", email: ` ${email} `, password });
  assert.deepEqual(account, { name: "Ananya Rao", email, password });
  assert.equal(normalizeEmail(account.email), "ananya.r+plan@example.com");
});

test("reject empty names, invalid email and unexpected authority fields", () => {
  const account = { name: "Ananya", email, password };
  for (const extra of [{ name: " " }, { email: "bad@" }, { role: "ADMIN" }, { weddingId: "other" }]) {
    assert.equal(signupSchema.safeParse({ ...account, ...extra }).success, false);
  }
});

test("signup and reset count Unicode characters and apply the same password limits", () => {
  for (const length of [14, 15, 128, 129]) {
    const value = "🌸".repeat(length);
    const expected = length === 15 || length === 128;
    assert.equal(signupSchema.safeParse({ name: "A", email, password: value }).success, expected);
    assert.equal(resetPasswordSchema.safeParse({ token: "sample", password: value }).success, expected);
  }
});

test("sign-in requires credentials without imposing a new password minimum", () => {
  assert.equal(loginSchema.safeParse({ email, password: "existing" }).success, true);
  assert.equal(loginSchema.safeParse({ email, password: "" }).success, false);
  assert.equal(loginSchema.safeParse({ email: { $ne: null }, password }).success, false);
});

test("recovery requests need only an email, reset requires a token", () => {
  assert.deepEqual(forgotPasswordSchema.parse({ email }), { email });
  assert.equal(forgotPasswordSchema.safeParse({ email: "ananya@" }).success, false);
  assert.equal(resetPasswordSchema.safeParse({ token: " ", password }).success, false);
  assert.equal(resetPasswordSchema.safeParse({ password }).success, false);
});
