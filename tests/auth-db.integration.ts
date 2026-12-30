import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { randomBytes } from "node:crypto";
import { test } from "node:test";
import { promisify } from "node:util";
import { verify } from "argon2";
import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server-core";
import { NextRequest } from "next/server";
import { POST as login } from "../src/app/api/auth/login/route";
import { POST as logout } from "../src/app/api/auth/logout/route";
import { GET as me } from "../src/app/api/auth/me/route";
import { POST as reset } from "../src/app/api/auth/reset-password/route";
import { POST } from "../src/app/api/auth/signup/route";
import { POST as createWedding, GET as getWedding, PATCH as editWedding } from "../src/app/api/wedding/route";
import { Wedding, WeddingMembership } from "../src/modules/wedding/models";
import { PasswordResetToken, Session, User } from "../src/modules/auth/models";
import { requestPasswordReset } from "../src/modules/auth/password-recovery";
import { authDigest, sessionUser, SESSION_COOKIE } from "../src/modules/auth/session";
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

function authRequest(action: "login" | "logout" | "me" | "reset-password", token?: string, payload?: unknown) {
  return new NextRequest("http://localhost/api/auth/" + action, {
    method: action === "me" ? "GET" : "POST",
    headers: {
      "Content-Type": "application/json", Origin: "http://localhost", Host: "localhost",
      Cookie: token ? SESSION_COOKIE + "=" + token : "",
    },
    body: JSON.stringify(payload),
  });
}

const weddingDetails = {
  brideName: "Ananya", groomName: "Aarav", weddingDate: "2028-02-29",
  timeZone: "Asia/Kolkata", location: { city: "Hyderabad" },
};

function weddingRequest(token?: string, body?: unknown, origin = "http://localhost") {
  return new NextRequest("http://localhost/api/wedding", {
    method: body ? "POST" : "GET",
    headers: {
      Host: "localhost", Origin: origin, "Content-Type": "application/json",
      Cookie: token ? SESSION_COOKIE + "=" + token : "",
    },
    body: JSON.stringify(body),
  });
}

function editRequest(token: string | undefined, body: unknown, version?: string) {
  const { url, headers } = weddingRequest(token);
  if (version) headers.set("X-Wedding-Version", version);
  return new NextRequest(url, { method: "PATCH", headers, body: JSON.stringify(body) });
}

function changePassword(token: string, password = "a much newer passphrase") {
  return reset(authRequest("reset-password", undefined, { token, password }));
}

async function deliver(email: string) {
  const request = await requestPasswordReset(email);
  assert.equal(request.status, "accepted");
  await request.deliver();
}

test("authentication storage in a disposable, loopback-only MongoDB", async (t) => {
  // Never connect to the developer's database, even if a URI is already set.
  const server = await MongoMemoryReplSet.create({
    replSet: { count: 1, ip: "127.0.0.1" },
    instanceOpts: [{ launchTimeout: 90_000 }],
  });
  const previous = process.env;
  process.env = {
    ...previous,
    MONGODB_URI: server.getUri("wedding_hub_test"),
    AUTH_SECRET: randomBytes(32).toString("hex"),
    NEXT_PUBLIC_APP_URL: "http://localhost",
    RESEND_API_KEY: "test-only",
    RESEND_FROM_EMAIL: "sender@example.com",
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
    assert.equal((await sessionUser(cookie.value))?.id, record.id);
    assert.equal(await sessionUser("x".repeat(43)), null);
    await Session.updateOne({ _id: session._id }, { expiresAt: new Date(0) });
    assert.equal(await sessionUser(cookie.value), null);
    assert.equal((await me(authRequest("me", cookie.value))).status, 401);
    assert.equal((await logout(authRequest("logout", cookie.value))).status, 401);
  });

  await t.test("login checks the password, creates a fresh session and logout revokes only that session", async () => {
    const email = "Cora+plan@example.com";
    const created = await register(email);
    const original = created.cookies.get(SESSION_COOKIE)!.value;
    const { data } = await created.json();
    const credentials = { email: "  " + email.toUpperCase() + " ", password: registration.password };
    const response = await login(authRequest("login", undefined, credentials));
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { data });
    const cookie = response.cookies.get(SESSION_COOKIE)!;
    assert.ok(cookie.httpOnly && cookie.secure && cookie.sameSite === "lax" && cookie.path === "/");
    assert.notEqual(cookie.value, original);
    const current = await me(authRequest("me", cookie.value));
    assert.equal(current.status, 200);
    assert.match(current.headers.get("cache-control")!, /no-store/);
    assert.deepEqual(await current.json(), { data: { user: data.user, membership: null, wedding: null } });

    const ended = await logout(authRequest("logout", cookie.value));
    assert.equal(ended.status, 200);
    assert.deepEqual(await ended.json(), { success: true });
    assert.equal(ended.cookies.get(SESSION_COOKIE)?.maxAge, 0);
    assert.equal((await me(authRequest("me", cookie.value))).status, 401);
    assert.equal((await logout(authRequest("logout", cookie.value))).status, 401);
    assert.equal((await me(authRequest("me", original))).status, 200);
  });

  await t.test("current wedding comes only from the authenticated user's membership", async () => {
    const email = "family@example.com";
    const created = await register(email);
    const { data: { user } } = await created.json();
    const db = first.db!;
    const wedding = { brideName: "Ria", groomName: "Jay", weddingDate: "2028-10-16" };
    const { insertedId: weddingId } = await db.collection("weddings").insertOne({ ...wedding, description: "private" });
    await db.collection("wedding_memberships").insertOne({
      userId: new mongoose.Types.ObjectId(user.id), weddingId, role: "MANAGER",
    });
    const loggedIn = await login(authRequest("login", undefined, { email, password: registration.password }));
    assert.deepEqual(await loggedIn.json(), { data: { user, hasWedding: true } });
    const cookie = loggedIn.cookies.get(SESSION_COOKIE)!.value;
    const current = await me(authRequest("me", cookie));
    assert.deepEqual(await current.json(), {
      data: { user, membership: { role: "MANAGER" }, wedding: { ...wedding, id: weddingId.toString() } },
    });
    const other = await register("other@example.com");
    const unrelated = await me(authRequest("me", other.cookies.get(SESSION_COOKIE)!.value));
    assert.equal((await unrelated.json()).data.wedding, null);
    await User.deleteOne({ _id: user.id });
    assert.equal((await me(authRequest("me", cookie))).status, 401);
  });

  await t.test("wedding creation requires an authenticated, same-origin request with valid details", async () => {
    assert.equal((await createWedding(weddingRequest(undefined, weddingDetails))).status, 401);
    assert.equal((await getWedding(weddingRequest())).status, 401);
    const token = (await register("setup@example.com")).cookies.get(SESSION_COOKIE)!.value;
    assert.equal((await createWedding(weddingRequest(token, weddingDetails, "https://other.example"))).status, 403);
    const invalid = await createWedding(weddingRequest(token, { ...weddingDetails, weddingDate: "2027-02-29" }));
    assert.equal(invalid.status, 400);
    assert.ok((await invalid.json()).error.details.weddingDate);
    assert.equal((await createWedding(weddingRequest(token, { ...weddingDetails, role: "MANAGER" }))).status, 400);
    assert.equal((await getWedding(weddingRequest(token))).status, 404);
  });

  await t.test("a stale form or revoked session cannot create a wedding for another user", async () => {
    const signup = await register("switched@example.com");
    const token = signup.cookies.get(SESSION_COOKIE)!.value;
    const request = weddingRequest(token, weddingDetails);
    request.headers.set("X-Expected-User-Id", new mongoose.Types.ObjectId().toString());
    const stale = await createWedding(request);
    assert.equal(stale.status, 409);
    assert.equal((await stale.json()).error.code, "ACCOUNT_CHANGED");
    assert.equal((await getWedding(weddingRequest(token))).status, 404);
    await logout(authRequest("logout", token));
    assert.equal((await createWedding(weddingRequest(token, weddingDetails))).status, 401);
    assert.equal((await getWedding(weddingRequest(token))).status, 401);
  });

  await t.test("non-JSON, malformed and oversized wedding submissions leave the account ready to retry", async () => {
    const signup = await register("payload@example.com");
    const token = signup.cookies.get(SESSION_COOKIE)!.value;
    const { data: { user } } = await signup.json();
    const body = JSON.stringify(weddingDetails);
    for (const [contentType, raw] of [
      ["text/plain", body], ["application/json", "{"], ["application/json", " ".repeat(16_384) + body],
    ]) {
      const { url, headers } = weddingRequest(token);
      headers.set("Content-Type", contentType);
      const response = await createWedding(new NextRequest(url, { method: "POST", headers, body: raw }));
      assert.equal(response.status, 400);
      assert.equal((await response.json()).error.code, "VALIDATION_ERROR");
    }
    assert.equal((await getWedding(weddingRequest(token))).status, 404);
    const retry = weddingRequest(token, { ...weddingDetails, brideName: "రాధ", groomName: "జయ్" });
    retry.headers.set("X-Expected-User-Id", user.id);
    const created = await createWedding(retry);
    assert.equal(created.status, 201);
    assert.equal((await created.json()).data.website.slug, "wedding-29022028");
  });

  await t.test("two tabs create just one wedding and Admin, visible only to its member after login", async () => {
    const email = "creator@example.com";
    const signup = await register(email);
    const { data: { user } } = await signup.json();
    const token = signup.cookies.get(SESSION_COOKIE)!.value;
    const before = await Wedding.countDocuments();
    const input = { ...weddingDetails, title: "Our day", description: "Only our team sees this." };
    const submissions = await Promise.all([createWedding(weddingRequest(token, input)), createWedding(weddingRequest(token, input))]);
    const [created, conflict] = submissions.sort((a, b) => a.status - b.status);
    assert.equal(created.status, 201);
    assert.equal(conflict.status, 409);
    assert.equal((await conflict.json()).error.code, "ALREADY_HAS_WEDDING");
    assert.equal(await Wedding.countDocuments(), before + 1);
    assert.equal(await WeddingMembership.countDocuments({ userId: user.id }), 1);
    const { data } = await created.json();
    assert.equal(data.website.slug, "ananya-aarav-29022028");
    assert.deepEqual(Object.keys(data).sort(), ["brideName", "groomName", "id", "website", "weddingDate"]);
    const wedding = await Wedding.findById(data.id).select("+gallery.tokenHash").orFail();
    assert.equal(wedding.createdByUserId.toString(), user.id);
    assert.match(wedding.gallery!.tokenHash, /^[0-9a-f]{64}$/);
    const loggedIn = await login(authRequest("login", undefined, { email, password: registration.password }));
    assert.equal((await loggedIn.json()).data.hasWedding, true);
    const fresh = loggedIn.cookies.get(SESSION_COOKIE)!.value;
    const current = (await (await me(authRequest("me", fresh))).json()).data;
    assert.equal(current.membership.role, "ADMIN");
    assert.equal(current.wedding.id, data.id);
    const read = await getWedding(weddingRequest(fresh));
    assert.match(read.headers.get("cache-control")!, /no-store/);
    const saved = (await read.json()).data;
    assert.equal(saved.description, input.description);
    assert.equal(saved.weddingDate, input.weddingDate);
    assert.deepEqual(saved.location, input.location);
    assert.equal(saved.website.isPublished, false);
    assert.deepEqual(saved.gallery, { isEnabled: false, guestUploadsEnabled: false });
    assert.doesNotMatch(JSON.stringify(saved), /token|createdByUserId/i);
    const other = (await register("separate@example.com")).cookies.get(SESSION_COOKIE)!.value;
    assert.equal((await getWedding(weddingRequest(other))).status, 404);
    const separate = await createWedding(weddingRequest(other, weddingDetails));
    assert.equal(separate.status, 201);
    const second = (await separate.json()).data;
    assert.notEqual(second.id, data.id);
    assert.equal(second.website.slug, data.website.slug + "-2");
    assert.doesNotMatch(await (await getWedding(weddingRequest(other))).text(), /Only our team sees this/);
    assert.equal((await createWedding(weddingRequest(fresh, { ...input, groomName: "Someone else" }))).status, 409);
    assert.equal(await Wedding.countDocuments(), before + 2);
  });

  await t.test("wedding edits require a current session, same origin and membership", async () => {
    const patch = { title: "Updated" };
    assert.equal((await editWedding(editRequest(undefined, patch))).status, 401);
    const token = (await register("nonmember@example.com")).cookies.get(SESSION_COOKIE)!.value;
    assert.equal((await editWedding(editRequest(token, patch))).status, 403);
    const wrongOrigin = editRequest(token, patch);
    wrongOrigin.headers.set("Origin", "https://other.example");
    assert.equal((await editWedding(wrongOrigin)).status, 403);
    const switched = editRequest(token, patch);
    switched.headers.set("X-Expected-User-Id", new mongoose.Types.ObjectId().toString());
    assert.equal((await editWedding(switched)).status, 409);
    await logout(authRequest("logout", token));
    assert.equal((await editWedding(editRequest(token, patch))).status, 401);
  });

  await t.test("Admin and Manager edit one shared wedding without changing links, membership or private data", async () => {
    const admin = (await register("edit-admin@example.com")).cookies.get(SESSION_COOKIE)!.value;
    const manager = await register("edit-manager@example.com");
    const managerToken = manager.cookies.get(SESSION_COOKIE)!.value;
    const { data: { user } } = await manager.json();
    const created = await createWedding(weddingRequest(admin, {
      ...weddingDetails, title: "Old title", description: "Old description",
      location: { city: "Pune", country: "India" },
    }));
    const { data } = await created.json();
    const original = await Wedding.findById(data.id).select("+gallery.tokenHash").orFail();
    const membership = await WeddingMembership.create({ userId: user.id, weddingId: data.id, role: "MANAGER" });
    const count = await Wedding.countDocuments();
    const before = await getWedding(weddingRequest(admin));
    const version = before.headers.get("X-Wedding-Version")!;
    assert.ok(version);
    for (const invalid of [{}, { weddingId: data.id }, { title: "Changed", role: "ADMIN" },
      { weddingDate: "2029-02-29" }, { location: { city: "" } }, { website: { slug: "change" } }]) {
      const response = await editWedding(editRequest(admin, invalid));
      assert.equal(response.status, 400);
      assert.equal((await response.json()).error.code, "VALIDATION_ERROR");
    }
    const update = await editWedding(editRequest(admin, {
      brideName: "  Asha ", groomName: "Ravi", weddingDate: "2029-01-01",
      timeZone: "UTC", location: { city: "Mumbai" },
    }, version));
    assert.equal(update.status, 200);
    assert.match(update.headers.get("Cache-Control")!, /no-store/);
    const { data: saved } = await update.json();
    assert.equal(saved.id, data.id);
    assert.equal(saved.brideName, "Asha");
    assert.equal(saved.groomName, "Ravi");
    assert.equal(saved.weddingDate, "2029-01-01");
    assert.equal(saved.timeZone, "UTC");
    assert.deepEqual(saved.location, { city: "Mumbai", country: "India" });
    assert.equal(saved.title, "Old title");
    assert.equal(saved.website.slug, data.website.slug);
    assert.doesNotMatch(JSON.stringify(saved), /tokenHash|createdByUserId|__v/);
    const managerEdit = await editWedding(editRequest(managerToken, { title: "", description: "" }));
    assert.equal(managerEdit.status, 200);
    const current = (await (await getWedding(weddingRequest(admin))).json()).data;
    assert.deepEqual(current, { ...saved, title: "", description: "" });
    const record = await Wedding.findById(data.id).select("+gallery.tokenHash").orFail();
    assert.equal(record.gallery!.tokenHash, original.gallery!.tokenHash);
    assert.equal(record.createdByUserId.toString(), original.createdByUserId.toString());
    assert.equal(await Wedding.countDocuments(), count);
    assert.equal(await WeddingMembership.countDocuments({ weddingId: data.id }), 2);
    await WeddingMembership.deleteOne({ _id: membership.id });
    assert.equal((await editWedding(editRequest(managerToken, { title: "No access" }))).status, 403);
    await Wedding.updateOne({ _id: data.id }, { deletedAt: new Date() });
    assert.equal((await editWedding(editRequest(admin, { title: "Deleted" }))).status, 404);
  });

  await t.test("version checks isolate weddings and allow just one winner for concurrent edits", async () => {
    const a = (await register("first-edit@example.com")).cookies.get(SESSION_COOKIE)!.value;
    const b = (await register("second-edit@example.com")).cookies.get(SESSION_COOKIE)!.value;
    for (const token of [a, b]) {
      assert.equal((await createWedding(weddingRequest(token, weddingDetails))).status, 201);
    }
    const version = (await getWedding(weddingRequest(a))).headers.get("X-Wedding-Version")!;
    assert.equal((await editWedding(editRequest(b, { title: "Foreign" }, version))).status, 409);
    const responses = await Promise.all(["First", "Second"].map((title) =>
      editWedding(editRequest(a, { title }, version))));
    const [saved, stale] = responses.sort((x, y) => x.status - y.status);
    assert.equal(saved.status, 200);
    assert.notEqual(saved.headers.get("X-Wedding-Version"), version);
    assert.equal(stale.status, 409);
    assert.equal((await stale.json()).error.code, "CONFLICT");
    assert.deepEqual(await (await getWedding(weddingRequest(a))).json(), await saved.json());
    assert.equal((await (await getWedding(weddingRequest(b))).json()).data.title, undefined);
  });

  await t.test("a failed Admin insert leaves no inaccessible wedding and the user can retry", async (t) => {
    const token = (await register("retry@example.com")).cookies.get(SESSION_COOKIE)!.value;
    const details = { ...weddingDetails, groomName: "Ravi" };
    const before = await Wedding.countDocuments();
    t.mock.method(console, "error", () => {});
    const fail = t.mock.method(WeddingMembership.prototype, "save", async () => { throw new Error("private test failure"); });
    const failed = await createWedding(weddingRequest(token, details));
    assert.equal(failed.status, 500);
    assert.doesNotMatch(await failed.text(), /private test failure/);
    assert.equal(await Wedding.countDocuments(), before);
    fail.mock.restore();
    assert.equal((await createWedding(weddingRequest(token, details))).status, 201);
  });

  await t.test("credential failures are indistinguishable and limited independently from signup", async (t) => {
    const email = "registration@example.com";
    const start = Date.now();
    const clock = t.mock.method(Date, "now", () => start);
    const created = await register(email);
    assert.equal(created.status, 201);
    const previousSessions = await Session.countDocuments();
    for (const address of ["unknown@example.com", ...Array(10).fill(email)]) {
      const response = await login(authRequest("login", undefined, { email: address, password: "wrong" }));
      assert.equal(response.status, 401);
      assert.equal(response.headers.has("set-cookie"), false);
      assert.deepEqual(await response.json(), {
        error: { code: "UNAUTHENTICATED", message: "Invalid email or password." },
      });
    }
    const credentials = { email: email.toUpperCase(), password: registration.password };
    const blocked = await login(authRequest("login", undefined, credentials));
    assert.equal(blocked.status, 429);
    assert.ok(Number(blocked.headers.get("retry-after")) > 0);
    assert.equal(await Session.countDocuments(), previousSessions);
    clock.mock.mockImplementation(() => start + 900_000);
    assert.equal((await login(authRequest("login", undefined, credentials))).status, 200);
  });

  await t.test("only known accounts receive mail, with limited requests and no raw token in storage", async (t) => {
    const email = "Recovery@example.com";
    await register(email);
    const start = Date.now();
    t.mock.method(Date, "now", () => start);
    const inbox: string[] = [];
    t.mock.method(globalThis, "fetch", async (url: string, options: RequestInit) => {
      assert.equal(url, "https://api.resend.com/emails");
      assert.equal(new Headers(options.headers).get("authorization"), "Bearer test-only");
      const mail = JSON.parse(String(options.body));
      assert.equal(mail.to, email);
      assert.equal(mail.from, "sender@example.com");
      assert.match(mail.text, /30 minutes/);
      const link = new URL(mail.text.split("\n\n")[1]);
      assert.equal(link.origin + link.pathname, "http://localhost/reset-password");
      assert.equal(link.search, "");
      assert.match(link.hash, /^#token=[\w-]{43}$/);
      inbox.push(link.hash.slice(7));
      return Response.json({ id: "simulated" });
    });
    await deliver("unregistered@example.com");
    assert.equal(inbox.length, 0);
    await deliver("  " + email.toUpperCase() + " ");
    await deliver(email);
    await deliver(email);
    assert.equal(new Set(inbox).size, 3);
    const limited = await requestPasswordReset(email.toLowerCase());
    assert.equal(limited.status, "limited");
    assert.ok(limited.retryAfter > 0);
    const record = await PasswordResetToken.collection.findOne({ tokenHash: authDigest("reset-token", inbox[0]) });
    assert.ok(record);
    assert.equal(JSON.stringify(record).includes(inbox[0]), false);
    assert.equal(record.expiresAt.getTime(), start + 30 * 60_000);

    const loginRequest = (password: string) => login(authRequest("login", undefined, { email, password }));
    const oldSession = (await loginRequest(registration.password)).cookies.get(SESSION_COOKIE)!.value;
    const other = (await register("unrelated@example.com")).cookies.get(SESSION_COOKIE)!.value;
    const password = "   a new passphrase 🌸 ";
    const responses = await Promise.all([changePassword(inbox[0], password), changePassword(inbox[0], password)]);
    const [ok, rejected] = responses.sort((a, b) => a.status - b.status);
    assert.equal(ok.status, 200);
    assert.deepEqual(await ok.json(), { success: true });
    assert.equal(ok.headers.has("set-cookie"), false);
    assert.equal((await rejected.json()).error.code, "INVALID_TOKEN");
    assert.equal((await (await changePassword(inbox[1])).json()).error.code, "INVALID_TOKEN");
    assert.equal(await Session.countDocuments({ userId: record.userId }), 0);
    assert.equal(await sessionUser(oldSession), null);
    assert.ok(await sessionUser(other));
    assert.equal((await loginRequest(registration.password)).status, 401);
    assert.equal((await loginRequest(password)).status, 200);
  });

  await t.test("reset in a different account's browser preserves that session until explicit sign-out", async () => {
    const first = await register("reset-owner@example.com");
    const browser = await register("current-browser@example.com");
    const ownerSession = first.cookies.get(SESSION_COOKIE)!.value;
    const browserSession = browser.cookies.get(SESSION_COOKIE)!.value;
    const { data: { user: owner } } = await first.json();
    const token = randomBytes(32).toString("base64url");
    await PasswordResetToken.create({
      userId: owner.id, tokenHash: authDigest("reset-token", token), expiresAt: new Date(Date.now() + 60_000),
    });

    const result = await reset(authRequest("reset-password", browserSession, {
      token, password: "another private test phrase",
    }));
    assert.equal(result.status, 200);
    assert.equal(result.headers.has("set-cookie"), false);
    assert.equal(await sessionUser(ownerSession), null);
    assert.equal((await sessionUser(browserSession))?.email, "current-browser@example.com");

    const switched = await logout(authRequest("logout", browserSession));
    assert.equal(switched.status, 200);
    assert.equal((await me(authRequest("me", browserSession))).status, 401);
  });

  await t.test("rejected delivery removes only its own link and permits retry", async (t) => {
    const email = "delivery@example.com";
    await register(email);
    const before = await PasswordResetToken.countDocuments();
    const send = t.mock.method(globalThis, "fetch", async () => new Response(null, { status: 503 }));
    await assert.rejects(deliver(email), /Email delivery failed/);
    assert.equal(await PasswordResetToken.countDocuments(), before);
    send.mock.mockImplementation(async () => Response.json({ id: "simulated" }));
    await deliver(email);
    assert.equal(await PasswordResetToken.countDocuments(), before + 1);
  });

  await t.test("expired and unknown links cannot update accounts and token attempts are limited", async (t) => {
    const start = Date.now();
    t.mock.method(Date, "now", () => start);
    const expired = randomBytes(32).toString("base64url");
    await PasswordResetToken.create({
      userId: user._id, tokenHash: authDigest("reset-token", expired), expiresAt: new Date(start),
    });
    assert.equal((await (await changePassword(expired)).json()).error.code, "TOKEN_EXPIRED");
    for (let i = 0; i < 5; i++) {
      assert.equal((await (await changePassword("unknown")).json()).error.code, "INVALID_TOKEN");
    }
    const limited = await changePassword("unknown");
    assert.equal(limited.status, 429);
    assert.ok(Number(limited.headers.get("retry-after")) > 0);
  });

  await t.test("failed session revocation rolls back the password and link", async (t) => {
    const email = "recover-rollback@example.com";
    const original = (await register(email)).cookies.get(SESSION_COOKIE)!.value;
    const account = await User.findOne({ email }).select("+passwordHash").orFail();
    const token = randomBytes(32).toString("base64url");
    const record = await PasswordResetToken.create({
      userId: account.id, tokenHash: authDigest("reset-token", token), expiresAt: new Date(Date.now() + 60_000),
    });
    const log = t.mock.method(console, "error", () => {});
    t.mock.method(Session, "deleteMany", async () => { throw new Error("Private database error"); });
    assert.equal((await changePassword(token)).status, 500);
    assert.deepEqual(log.mock.calls[0].arguments, ["Password update failed in POST /api/auth/reset-password."]);
    assert.equal((await PasswordResetToken.findById(record.id).orFail()).usedAt, undefined);
    assert.equal((await User.findById(account.id).select("+passwordHash").orFail()).passwordHash, account.passwordHash);
    assert.ok(await sessionUser(original));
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
