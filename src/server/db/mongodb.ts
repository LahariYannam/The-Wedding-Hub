import "server-only";

import mongoose from "mongoose";

// Next.js can reload modules while the process and connection pool stay alive.
const cache = globalThis as typeof globalThis & {
  weddingHubConnection?: Promise<typeof mongoose>;
};

export class DatabaseConnectionError extends Error {}

export async function connectMongoDB() {
  if (mongoose.connection.readyState === mongoose.STATES.connected) {
    return mongoose.connection;
  }

  if (!cache.weddingHubConnection) {
    const uri = process.env.MONGODB_URI?.trim();
    if (!uri) {
      throw new DatabaseConnectionError("Set MONGODB_URI in .env.local to connect to MongoDB.");
    }
    // Avoid silently using the driver's default database when copying an Atlas URI.
    if (!/^mongodb(?:\+srv)?:\/\/[^/?#\s]+\/[^/?#\s]+(?:\?[^#\s]*)?$/.test(uri)) {
      throw new DatabaseConnectionError("Check MONGODB_URI. Include a database name after the host.");
    }

    cache.weddingHubConnection = mongoose
      .connect(uri, { serverSelectionTimeoutMS: 10000, bufferCommands: false })
      .catch((error: unknown) => {
        // Driver errors may include credentials or host details.
        if (error instanceof mongoose.Error.MongooseServerSelectionError) {
          if (uri.startsWith("mongodb://") && uri.includes("@127.0.0.1:27018/")) {
            throw new DatabaseConnectionError("Local MongoDB is unavailable. Restart npm run dev.");
          }
          throw new DatabaseConnectionError(
            "No MongoDB server was reachable. For Atlas, check the cluster status and confirm your current IP is active in the project's IP Access List.",
          );
        }
        throw new DatabaseConnectionError(
          "MongoDB connection failed. Check the URI, database user and network access.",
        );
      })
      .finally(() => {
        delete cache.weddingHubConnection;
      });
  }

  const client = await cache.weddingHubConnection;
  return client.connection;
}
