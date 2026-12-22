import "server-only";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { AwsClient } from "aws4fetch";
import { getServerEnv } from "@/lib/env";

/** Where uploaded images live. Keys look like `sites/{websiteId}/{mediaId}/1280.webp`. */
export interface ObjectStorage {
  put(key: string, body: Uint8Array, contentType: string): Promise<void>;
  /** Deletes every object under each prefix's known keys. Missing objects are not an error. */
  delete(keys: string[]): Promise<void>;
  publicUrl(key: string): string;
}

const CACHE_CONTROL = "public, max-age=31536000, immutable";

/** Cloudflare R2 through its S3-compatible API, signed with aws4fetch. */
class R2Storage implements ObjectStorage {
  private readonly client: AwsClient;
  private readonly endpoint: string;

  constructor(
    accountId: string,
    accessKeyId: string,
    secretAccessKey: string,
    bucket: string,
    private readonly publicBase: string,
  ) {
    this.client = new AwsClient({ accessKeyId, secretAccessKey, service: "s3", region: "auto" });
    this.endpoint = `https://${accountId}.r2.cloudflarestorage.com/${bucket}`;
  }

  async put(key: string, body: Uint8Array, contentType: string): Promise<void> {
    const res = await this.client.fetch(`${this.endpoint}/${key}`, {
      method: "PUT",
      // Copy into a plain ArrayBuffer-backed view, as fetch expects.
      body: new Uint8Array(body),
      headers: { "content-type": contentType, "cache-control": CACHE_CONTROL },
    });
    if (!res.ok) throw new Error(`R2 upload failed (${res.status}) for ${key}`);
  }

  async delete(keys: string[]): Promise<void> {
    const results = await Promise.all(
      keys.map((key) => this.client.fetch(`${this.endpoint}/${key}`, { method: "DELETE" })),
    );
    const failed = results.filter((r) => !r.ok && r.status !== 404);
    if (failed.length) throw new Error(`R2 delete failed for ${failed.length} of ${keys.length} objects`);
  }

  publicUrl(key: string): string {
    return `${this.publicBase.replace(/\/$/, "")}/${key}`;
  }
}

/** Development only: files under public/dev-uploads, served by Next.js. */
class LocalStorage implements ObjectStorage {
  private readonly root = path.join(process.cwd(), "public", "dev-uploads");

  private resolve(key: string): string {
    const file = path.resolve(this.root, key);
    if (!file.startsWith(this.root + path.sep)) throw new Error(`Invalid storage key: ${key}`);
    return file;
  }

  async put(key: string, body: Uint8Array): Promise<void> {
    const file = this.resolve(key);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, body);
  }

  async delete(keys: string[]): Promise<void> {
    await Promise.all(keys.map((key) => rm(this.resolve(key), { force: true })));
  }

  publicUrl(key: string): string {
    return `/dev-uploads/${key}`;
  }
}

let storage: ObjectStorage | undefined;

export function getStorage(): ObjectStorage {
  if (storage) return storage;
  const env = getServerEnv();
  const { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET, R2_PUBLIC_URL } = env;
  if (R2_ACCOUNT_ID && R2_ACCESS_KEY_ID && R2_SECRET_ACCESS_KEY && R2_BUCKET && R2_PUBLIC_URL) {
    storage = new R2Storage(R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET, R2_PUBLIC_URL);
  } else if (process.env.NODE_ENV === "production") {
    throw new Error("R2_* environment variables must be set in production");
  } else {
    storage = new LocalStorage();
  }
  return storage;
}
