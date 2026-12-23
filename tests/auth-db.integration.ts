import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { test } from "node:test";
import { promisify } from "node:util";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server-core";
import { PasswordResetToken, Session, User } from "../src/modules/auth/models";
import { connectMongoDB } from "../src/server/db/mongodb";

test("authentication storage in a disposable, loopback-only MongoDB", async (t) => {
  // Never connect to the developer's database, even if a URI is already set.
  const server = await MongoMemoryServer.create({ instance: { ip: "127.0.0.1" } });
  const previousUri = process.env.MONGODB_URI;
  process.env.MONGODB_URI = server.getUri("wedding_hub_test");
  t.after(async () => {
    if (previousUri === undefined) delete process.env.MONGODB_URI;
    else process.env.MONGODB_URI = previousUri;
    try {
      await mongoose.disconnect();
    } finally {
      await server.stop();
    }
  });

  const { stdout } = await promisify(execFile)(
    process.execPath,
    ["--conditions=react-server", "--import", "tsx", "scripts/check-db.ts"],
    { windowsHide: true },
  );
  assert.match(stdout, /ping succeeded/);

  const [first, second] = await Promise.all([connectMongoDB(), connectMongoDB()]);
  assert.equal(first, second);
  assert.equal(first.name, "wedding_hub_test");
  assert.equal(first, await connectMongoDB());
  await Promise.all([User.init(), Session.init(), PasswordResetToken.init()]);

  const account = { name: "Ananya", email: "Ada.L+plan@example.com", passwordHash: "test-digest" };
  const user = await User.create(account);
  assert.equal(user.email, account.email);
  assert.equal(user.emailNormalized, "ada.l+plan@example.com");
  assert.equal((await User.findById(user.id).orFail()).passwordHash, undefined);
  const stored = await User.findById(user.id).select("+passwordHash").orFail();
  assert.equal(stored.passwordHash, account.passwordHash);
  assert.doesNotMatch(JSON.stringify(stored), /passwordHash|test-digest/);
  await assert.rejects(User.create({ ...account, email: "  ADA.L+PLAN@example.com " }), { code: 11000 });

  const token = {
    userId: user._id,
    tokenHash: "a".repeat(64),
    expiresAt: new Date(Date.now() + 60_000),
  };
  await Session.create(token);
  await PasswordResetToken.create(token);
  assert.equal((await Session.findOne().orFail()).tokenHash, undefined);
  assert.equal((await PasswordResetToken.findOne().orFail()).tokenHash, undefined);
  await assert.rejects(Session.create(token), { code: 11000 });
  await assert.rejects(PasswordResetToken.create(token), { code: 11000 });

  for (const collection of [Session.collection, PasswordResetToken.collection]) {
    const indexes = await collection.indexes();
    assert.ok(indexes.some((index) => index.key.userId === 1));
    assert.ok(indexes.some((index) => index.key.expiresAt === 1 && index.expireAfterSeconds === 0));
  }
});
