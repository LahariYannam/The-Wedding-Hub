import { connectMongoDB, DatabaseConnectionError } from "../src/server/db/mongodb";

const local = process.argv.includes("--local");

async function checkDatabase() {
  if (local) {
    const { localUri } = await import("./local-mongo");
    process.env.MONGODB_URI = await localUri();
  }
  const connection = await connectMongoDB();
  try {
    if (!connection.db) throw new Error();
    await connection.db.command({ ping: 1 });
    console.log(local ? "Local MongoDB connection and ping succeeded." : "MongoDB connection and ping succeeded.");
  } finally {
    await connection.close();
  }
}

checkDatabase().catch((error: unknown) => {
  if (local) console.error("Local MongoDB is unavailable. Start npm run dev first, then retry in another terminal.");
  else console.error(error instanceof DatabaseConnectionError ? error.message : "MongoDB check failed.");
  process.exitCode = 1;
});
