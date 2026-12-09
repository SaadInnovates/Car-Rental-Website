// Object storage behind one interface: Cloudflare R2 in production, local disk in development.
// The DB stores object keys (e.g. "cars/12/8f3c….webp"); publicUrl() turns a key into a URL.
import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { S3Client, PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { env } from "../config/env.js";
import { logger } from "./logger.js";

function r2Driver() {
  const client = new S3Client({
    region: "auto",
    endpoint: `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId: env.R2_ACCESS_KEY_ID, secretAccessKey: env.R2_SECRET_ACCESS_KEY },
  });
  const base = env.R2_PUBLIC_URL.replace(/\/+$/, "");
  return {
    async put(key, body, contentType) {
      await client.send(
        new PutObjectCommand({
          Bucket: env.R2_BUCKET,
          Key: key,
          Body: body,
          ContentType: contentType,
          CacheControl: "public, max-age=31536000, immutable", // keys are unique, never overwritten
        })
      );
    },
    async remove(key) {
      await client.send(new DeleteObjectCommand({ Bucket: env.R2_BUCKET, Key: key }));
    },
    publicUrl: (key) => `${base}/${key}`,
  };
}

function localDriver() {
  const root = path.resolve(env.LOCAL_UPLOAD_DIR);
  const resolve = (key) => {
    const p = path.resolve(root, key);
    if (!p.startsWith(root + path.sep)) throw new Error("Invalid storage key");
    return p;
  };
  return {
    root,
    async put(key, body) {
      const p = resolve(key);
      await fs.mkdir(path.dirname(p), { recursive: true });
      await fs.writeFile(p, body);
    },
    async remove(key) {
      await fs.rm(resolve(key), { force: true });
    },
    publicUrl: (key) => `${env.PUBLIC_API_URL.replace(/\/+$/, "")}/uploads/${key}`,
  };
}

const driver = env.STORAGE_DRIVER === "r2" ? r2Driver() : localDriver();

export const storage = {
  driver: env.STORAGE_DRIVER,
  localRoot: driver.root,
  put: driver.put,

  /** Best-effort delete: a missing object must not fail the request that removed its DB row. */
  async remove(key) {
    if (!key) return;
    try {
      await driver.remove(key);
    } catch (err) {
      logger.warn({ err, key }, "storage delete failed");
    }
  },

  publicUrl(key) {
    if (!key) return null;
    if (/^https?:\/\//i.test(key)) return key;
    return driver.publicUrl(key.replace(/^\/+/, ""));
  },

  /** New unique key under a folder, keeping the (already validated) extension. */
  newKey(folder, ext) {
    return `${folder}/${crypto.randomUUID()}.${ext}`;
  },
};
