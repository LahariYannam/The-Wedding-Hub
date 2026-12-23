import assert from "node:assert/strict";
import { test } from "node:test";
import { Types } from "mongoose";
import { PasswordResetToken, Session, User } from "./models";

test("user documents derive the email key and exclude password hashes from JSON", async () => {
  const data = { name: "Meera", email: "  Meera+plan@example.com ", passwordHash: "test-digest" };
  const user = new User({ ...data, emailNormalized: "incorrect" });
  await user.validate();
  assert.equal(user.email, "Meera+plan@example.com");
  assert.equal(user.emailNormalized, "meera+plan@example.com");
  assert.equal(user.passwordHash, data.passwordHash);
  assert.doesNotMatch(JSON.stringify(user), /passwordHash|test-digest/);
  await assert.rejects(new User({ ...data, email: "bad@" }).validate(), /email/);
  assert.throws(() => new User({ ...data, password: "plain" }), /strict mode/);
});

test("session and reset documents require an expiry and a digest and omit the digest from JSON", async () => {
  const fields = { userId: new Types.ObjectId(), tokenHash: "a".repeat(64), expiresAt: new Date() };
  for (const Model of [Session, PasswordResetToken]) {
    const token = new Model(fields);
    await token.validate();
    assert.equal(token.tokenHash, fields.tokenHash);
    assert.doesNotMatch(JSON.stringify(token), /tokenHash/);
    await assert.rejects(new Model({ ...fields, expiresAt: undefined }).validate(), /expiresAt/);
    await assert.rejects(new Model({ ...fields, tokenHash: "invalid" }).validate(), /tokenHash/);
    assert.throws(() => new Model({ ...fields, token: "plain" }), /strict mode/);
  }
});
