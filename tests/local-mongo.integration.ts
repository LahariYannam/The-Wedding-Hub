import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { mongo } from "mongoose";
import { startLocalMongo } from "../scripts/local-mongo";

test("local development requires authentication and preserves committed data across restarts", async (t) => {
  const directory = await mkdtemp(join(tmpdir(), "wedding-hub-local-test-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const socket = createServer().listen(0, "127.0.0.1");
  await once(socket, "listening");
  const address = socket.address();
  assert.ok(address && typeof address !== "string");
  const { port } = address;
  socket.close();
  await once(socket, "close");

  const first = await startLocalMongo(directory, port);
  const app = new mongo.MongoClient(first.uri);
  const guest = new mongo.MongoClient(`mongodb://127.0.0.1:${port}/the-wedding-hub-local?directConnection=true`);
  try {
    assert.equal(app.db().databaseName, "the-wedding-hub-local");
    const hello = await app.db().admin().command({ hello: 1 });
    assert.equal(hello.setName, "weddingHubLocal");
    assert.ok(hello.isWritablePrimary);
    await assert.rejects(guest.db().collection("test").findOne(), { code: 13 });
    await assert.rejects(app.db("other").collection("test").findOne(), { code: 13 });
    await assert.rejects(startLocalMongo(directory, port), { code: "EADDRINUSE" });
    await app.withSession((session) => session.withTransaction(async () => {
      await app.db().collection("test").insertOne({ saved: true }, { session });
    }));
  } finally {
    await Promise.all([app.close(), guest.close()]);
    await first.stop();
  }

  const second = await startLocalMongo(directory, port);
  const restarted = new mongo.MongoClient(second.uri);
  try {
    assert.ok(second.sessionKey === first.sessionKey);
    assert.ok(second.uri === first.uri);
    assert.equal(await restarted.db().collection("test").countDocuments({ saved: true }), 1);
    // Simulate first-run interruption after only the supervisor was provisioned.
    const keys = JSON.parse(await readFile(join(directory, "keys.json"), "utf8"));
    const supervisor = new mongo.MongoClient(`mongodb://127.0.0.1:${port}/admin`, {
      directConnection: true, auth: { username: "hubSupervisor", password: keys.supervisor },
    });
    try {
      await supervisor.db("the-wedding-hub-local").command({ dropUser: "hubApp" });
    } finally {
      await supervisor.close();
    }
  } finally {
    await restarted.close();
    await second.stop();
  }

  const recovered = await startLocalMongo(directory, port);
  const client = new mongo.MongoClient(recovered.uri);
  try {
    assert.ok(recovered.uri === first.uri);
    assert.equal(await client.db().collection("test").countDocuments({ saved: true }), 1);
  } finally {
    await client.close();
    await recovered.stop();
  }
});
