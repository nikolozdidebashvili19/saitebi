import "server-only";
import { HitCounter } from "@/models/hit-counter";
import { isDuplicateKey } from "@/server/mongo-error";

/** Counts one event and returns how many there were in the current window, this one included. */
export async function countHit(key: string, windowMs: number): Promise<number> {
  const window = Math.floor(Date.now() / windowMs);
  const add = () =>
    HitCounter.findOneAndUpdate(
      { _id: `${key}:${window}` },
      { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date((window + 1) * windowMs) } },
      { upsert: true, returnDocument: "after" },
    ).lean();
  const row = await add().catch((error: unknown) => {
    // Two first events at once: the other one created the row.
    if (isDuplicateKey(error)) return add();
    throw error;
  });
  return row.count;
}
