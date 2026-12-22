import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import { afterAll, afterEach, beforeAll } from "vitest";

/** Starts a throwaway MongoDB for the current test file and builds indexes. */
export function setupTestDatabase() {
  let server: MongoMemoryServer;

  beforeAll(async () => {
    server = await MongoMemoryServer.create();
    // Same driver option as production (src/server/db.ts).
    await mongoose.connect(server.getUri(), { ignoreUndefined: true });
    await Promise.all(Object.values(mongoose.models).map((m) => m.syncIndexes()));
  }, 120_000);

  afterEach(async () => {
    await Promise.all(Object.values(mongoose.models).map((m) => m.deleteMany({})));
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await server?.stop();
  });
}
