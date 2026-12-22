import "server-only";
import { MongoClient } from "mongodb";
import mongoose from "mongoose";
import { requireEnv } from "@/lib/env";

interface ConnectionCache {
  client: MongoClient | null;
  ready: Promise<typeof mongoose> | null;
}

// Reuse one client across hot reloads and serverless invocations.
const globalCache = globalThis as unknown as { __mongo?: ConnectionCache };
const cache: ConnectionCache = (globalCache.__mongo ??= { client: null, ready: null });

mongoose.set("strictQuery", true);
// Indexes are built by `npm run db:setup`, not on every cold start.
mongoose.set("autoIndex", process.env.NODE_ENV !== "production");

/**
 * The single MongoDB client, shared by Mongoose and the auth library so the
 * app holds one connection pool. The driver connects lazily on first use.
 */
export function getMongoClient(): MongoClient {
  cache.client ??= new MongoClient(requireEnv("MONGODB_URI"), {
    // Omit undefined fields instead of storing null; free-form data (site content,
    // details) is validated with schemas that treat absent and null differently.
    ignoreUndefined: true,
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 10_000,
  });
  return cache.client;
}

/** Ensures Mongoose models can query. Call at the start of any server code that uses models. */
export async function connectDb(): Promise<typeof mongoose> {
  cache.ready ??= getMongoClient()
    .connect()
    .then(() => {
      mongoose.connection.setClient(getMongoClient());
      return mongoose;
    })
    .catch((error: unknown) => {
      cache.ready = null;
      throw error;
    });
  return cache.ready;
}
