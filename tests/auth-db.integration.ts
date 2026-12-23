import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { randomBytes } from "node:crypto";
import { test } from "node:test";
import { promisify } from "node:util";
import { verify } from "argon2";
import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server-core";
import { POST } from "../src/app/api/auth/signup/route";
import { PasswordResetToken, Session, User } from "../src/modules/auth/models";
import { authDigest, hasActiveSession, SESSION_COOKIE } from "../src/modules/auth/session";
import { connectMongoDB } from "../src/server/db/mongodb";

const registration = {
  name: "  Asha Rao  ",
  email: "Asha+planning@example.com",
  password: "  a long phrase with spaces  ",
};

function register(email = registration.email) {
  return POST(new Request("http://localhost/api/auth/signup", {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: "http://localhost", Host: "localhost" },
    body: JSON.stringify({ ...registration, email }),
  }));
}

test("authentication storage in a disposable, loopback-only MongoDB", async (t) => {
  // Never connect to the developer's database, even if a URI is already set.
  const server = await MongoMemoryReplSet.create({ replSet: { count: 1, ip: "127.0.0.1" } });
  const previous = process.env;
  process.env = {
    ...previous,
    MONGODB_URI: server.getUri("wedding_hub_test"),
    AUTH_SECRET: randomBytes(32).toString("hex"),
    NEXT_PUBLIC_APP_URL: "http://localhost",
    NODE_ENV: "production",
  };
  t.after(async () => {
    process.env = previous;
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

  await t.test("concurrent registrations create one user and one private session", async () => {
    const responses = await Promise.all([register(), register("  ASHA+PLANNING@example.com  ")]);
    const [created, duplicate] = responses.sort((a, b) => a.status - b.status);
    assert.equal(created.status, 201);
    assert.equal(duplicate.status, 409);
    assert.equal((await duplicate.json()).error.code, "EMAIL_ALREADY_EXISTS");
    assert.equal(duplicate.headers.has("set-cookie"), false);

    const query = { emailNormalized: registration.email.toLowerCase() };
    assert.equal(await User.countDocuments(query), 1);
    const record = await User.findOne(query).select("+passwordHash").orFail();
    assert.match(record.passwordHash, /^\$argon2id\$/);
    assert.ok(await verify(record.passwordHash, registration.password));
    assert.deepEqual(await created.json(), {
      data: { user: { id: record.id, name: "Asha Rao", email: record.email }, hasWedding: false },
    });
    const cookie = created.cookies.get(SESSION_COOKIE);
    assert.ok(cookie?.httpOnly && cookie.secure && cookie.sameSite === "lax" && cookie.path === "/");
    assert.equal(await Session.countDocuments({ userId: record._id }), 1);
    const session = await Session.findOne({ userId: record._id }).select("+tokenHash").orFail();
    assert.equal(session.tokenHash, authDigest("session", cookie.value));
    assert.notEqual(cookie.value, session.tokenHash);
    assert.equal(Number(cookie.expires), session.expiresAt.getTime());
    assert.equal(await hasActiveSession(cookie.value), true);
    assert.equal(await hasActiveSession("x".repeat(43)), false);
    await Session.updateOne({ _id: session._id }, { expiresAt: new Date(0) });
    assert.equal(await hasActiveSession(cookie.value), false);
  });

  await t.test("a session write failure rolls back account creation", async (t) => {
    const log = t.mock.method(console, "error", () => {});
    t.mock.method(Session.prototype, "save", async () => { throw new Error("Private database error"); });
    const response = await register("rollback@example.com");
    assert.equal(response.status, 500);
    assert.equal(response.headers.has("set-cookie"), false);
    assert.doesNotMatch(await response.text(), /Private database error/);
    assert.deepEqual(log.mock.calls[0].arguments, ["Account creation failed in POST /api/auth/signup."]);
    assert.equal(await User.exists({ emailNormalized: "rollback@example.com" }), null);
  });

  await t.test("attempts use a shared limit for all spellings of one email", async (t) => {
    // Keep all test requests in one window even at a quarter-hour boundary.
    const start = Date.now();
    const clock = t.mock.method(Date, "now", () => start);
    for (let i = 0; i < 5; i++) {
      assert.equal((await register(account.email)).status, 409);
    }
    const response = await register(account.email.toUpperCase());
    assert.equal(response.status, 429);
    assert.ok(Number(response.headers.get("retry-after")) > 0);
    assert.equal((await response.json()).error.code, "RATE_LIMITED");
    assert.equal(response.headers.has("set-cookie"), false);
    clock.mock.mockImplementation(() => start + 15 * 60_000);
    assert.equal((await register(account.email)).status, 409);
  });
});
