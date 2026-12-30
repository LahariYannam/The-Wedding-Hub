import { randomBytes } from "node:crypto";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import { homedir } from "node:os";
import { join } from "node:path";
import { mongo } from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server-core";

const host = "127.0.0.1";
const database = "the-wedding-hub-local";
const replicaSet = "weddingHubLocal";
const supervisor = "hubSupervisor";
const appUser = "hubApp";
const port = 27018;
const root = process.platform === "win32" && process.env.LOCALAPPDATA
  ? join(process.env.LOCALAPPDATA, "The-Wedding-Hub")
  : join(homedir(), ".the-wedding-hub");

type Keys = { supervisor: string; app: string; session: string };

async function keys(directory: string, initialize: boolean): Promise<Keys> {
  const path = join(directory, "keys.json");
  if (initialize && (await readdir(directory)).length === 0) {
    const secret = () => randomBytes(32).toString("hex");
    const first = { supervisor: secret(), app: secret(), session: secret() };
    await writeFile(path, JSON.stringify(first), { flag: "wx", mode: 0o600 });
  }
  const saved = JSON.parse(await readFile(path, "utf8"));
  for (const value of [saved.supervisor, saved.app, saved.session]) {
    if (typeof value !== "string" || !/^[a-f0-9]{64}$/.test(value)) throw new Error("Invalid local keys.");
  }
  return saved;
}

function appUri(password: string, dbPort: number) {
  return `mongodb://${appUser}:${password}@${host}:${dbPort}/${database}?replicaSet=${replicaSet}&directConnection=true`;
}

export async function localUri() {
  return appUri((await keys(root, false)).app, port);
}

async function prepareReplica(server: MongoMemoryServer) {
  const uri = server.getUri("admin");
  const options = { directConnection: true, serverSelectionTimeoutMS: 15_000 };
  const client = new mongo.MongoClient(uri, options);
  try {
    const admin = client.db("admin");
    // Only an uninitialized server needs a replica configuration.
    const hello = await admin.command({ hello: 1 });
    if (!hello.setName) {
      await admin.command({ replSetInitiate: {
        _id: replicaSet, members: [{ _id: 0, host: "localhost:" + server.instanceInfo!.port }],
      } });
    }
    const deadline = Date.now() + 30_000;
    while (!(await admin.command({ hello: 1 })).isWritablePrimary) {
      if (Date.now() >= deadline) throw new Error("Local replica did not elect a primary.");
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
  } finally {
    await client.close();
  }
}

async function provision(server: MongoMemoryServer, secrets: Keys) {
  const uri = server.getUri("admin");
  const options = { directConnection: true, serverSelectionTimeoutMS: 15_000 };
  const bootstrap = new mongo.MongoClient(uri, options);
  try {
    // The localhost exception only allows the first administrator to be created.
    await bootstrap.db("admin").command({
      createUser: supervisor, pwd: secrets.supervisor,
      roles: [{ role: "userAdminAnyDatabase", db: "admin" }, { role: "hostManager", db: "admin" }],
    });
  } catch (error) {
    // A previous launch may have stopped between the two user creations.
    // Continue only if the saved supervisor credentials work below.
    if (!(error instanceof mongo.MongoServerError) || error.code !== 13) throw error;
  } finally {
    await bootstrap.close();
  }
  const manager = new mongo.MongoClient(uri, {
    ...options, auth: { username: supervisor, password: secrets.supervisor },
  });
  try {
    await manager.db(database).command({
      createUser: appUser, pwd: secrets.app, roles: [{ role: "readWrite", db: database }],
    });
  } finally {
    await manager.close();
  }
}

async function verifyAccess(uri: string) {
  const client = new mongo.MongoClient(uri, { serverSelectionTimeoutMS: 15_000 });
  try {
    await client.db().command({ ping: 1 });
  } finally {
    await client.close();
  }
}

// Tests supply an isolated directory and port. The launcher never clears the data directory.
export async function startLocalMongo(directory = root, dbPort = port) {
  const probe = createServer();
  await new Promise<void>((resolve, reject) => {
    probe.once("error", reject);
    probe.listen(dbPort, host, () => probe.close(() => resolve()));
  });

  await mkdir(directory, { recursive: true, mode: 0o700 });
  const secrets = await keys(directory, true);
  const data = join(directory, "data");
  const keyfileLocation = join(directory, "replica.key");
  await mkdir(data, { recursive: true, mode: 0o700 });
  const fresh = (await readdir(data)).length === 0;
  if (fresh && !(await readdir(directory)).includes("replica.key")) {
    await writeFile(keyfileLocation, randomBytes(48).toString("base64"), { flag: "wx", mode: 0o600 });
  }

  // Use the same cached mongod binary as the integration tests, with persistent WiredTiger files.
  const server = new MongoMemoryServer({
    binary: { version: "8.3.16" },
    instance: {
      dbPath: data, storageEngine: "wiredTiger", ip: host, port: dbPort, portGeneration: false,
      replSet: replicaSet, keyfileLocation, launchTimeout: 90_000,
      args: ["--oplogSize", "64", "--wiredTigerCacheSizeGB", "0.25"],
    },
    auth: { enable: true, customRootName: supervisor, customRootPwd: secrets.supervisor },
    spawn: { windowsHide: true },
  });
  const stop = () => server.stop({ doCleanup: false });
  try {
    await server.start(true);
    await prepareReplica(server);
    const uri = appUri(secrets.app, dbPort);
    try {
      if (fresh) await provision(server, secrets);
      await verifyAccess(uri);
    } catch (error) {
      // Resume interrupted setup without replacing credentials or resetting existing data.
      if (fresh || !(error instanceof mongo.MongoServerError) || error.code !== 18) throw error;
      await provision(server, secrets);
      await verifyAccess(uri);
    }
    return { uri, sessionKey: secrets.session, stop };
  } catch (error) {
    await stop();
    throw error;
  }
}
