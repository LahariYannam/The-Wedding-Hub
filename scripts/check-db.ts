import { connectMongoDB, DatabaseConnectionError } from "../src/server/db/mongodb";

async function checkDatabase() {
  const connection = await connectMongoDB();
  try {
    if (!connection.db) throw new Error();
    await connection.db.command({ ping: 1 });
    console.log("MongoDB connection and ping succeeded.");
  } finally {
    await connection.close();
  }
}

checkDatabase().catch((error: unknown) => {
  console.error(error instanceof DatabaseConnectionError ? error.message : "MongoDB check failed.");
  process.exitCode = 1;
});
