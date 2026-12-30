import { spawn } from "node:child_process";
import { once } from "node:events";
import { startLocalMongo } from "./local-mongo";

async function dev() {
  console.log("Starting local MongoDB for The Wedding Hub…");
  const database = await startLocalMongo();
  try {
    console.log("Local database ready on 127.0.0.1:27018 (the-wedding-hub-local).");
    // Next gives inherited variables priority over .env.local. Atlas remains opt-in.
    const next = spawn(process.execPath, [
      require.resolve("next/dist/bin/next"), "dev", "--hostname", "127.0.0.1", ...process.argv.slice(2),
    ], {
      stdio: "inherit",
      windowsHide: true,
      env: {
        ...process.env,
        MONGODB_URI: database.uri,
        AUTH_SECRET: database.sessionKey,
      },
    });
    const stop = () => next.kill("SIGTERM");
    process.once("SIGINT", stop);
    process.once("SIGTERM", stop);
    const [code] = await once(next, "exit");
    process.exitCode = code ?? 0;
  } finally {
    await database.stop();
  }
}

dev().catch((error: unknown) => {
  const busy = error instanceof Error && "code" in error && error.code === "EADDRINUSE";
  console.error(busy
    ? "Port 27018 is already in use. Check for another running copy of npm run dev."
    : "Local development could not start. Check the MongoDB binary, data directory and available disk space.");
  process.exitCode = 1;
});
