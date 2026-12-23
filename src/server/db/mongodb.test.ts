import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import mongoose from "mongoose";
import { connectMongoDB, DatabaseConnectionError } from "./mongodb";

const originalUri = process.env.MONGODB_URI;

afterEach(() => {
  if (originalUri === undefined) delete process.env.MONGODB_URI;
  else process.env.MONGODB_URI = originalUri;
});

test("reject missing configuration and unnamed databases before calling the driver", async (t) => {
  const connect = t.mock.method(mongoose, "connect", async () => mongoose);
  for (const uri of ["", "   ", "https://example.com/test", "mongodb+srv://example.com/?retryWrites=true"]) {
    process.env.MONGODB_URI = uri;
    await assert.rejects(connectMongoDB(), DatabaseConnectionError);
  }
  assert.equal(connect.mock.callCount(), 0);
});

test("share concurrent attempts, hide driver errors and allow retries", async (t) => {
  process.env.MONGODB_URI = "mongodb://127.0.0.1/example";
  const connect = t.mock.method(mongoose, "connect", async () => {
    throw new Error("Sensitive driver details");
  });
  const attempts = [connectMongoDB(), connectMongoDB()];
  for (const attempt of attempts) {
    await assert.rejects(attempt, (error) =>
      error instanceof DatabaseConnectionError && !error.message.includes("Sensitive"),
    );
  }
  assert.equal(connect.mock.callCount(), 1);
  connect.mock.mockImplementation(async () => mongoose);
  assert.equal(await connectMongoDB(), mongoose.connection);
  assert.equal(connect.mock.callCount(), 2);
});
