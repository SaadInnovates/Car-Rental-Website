// Image storage behind one interface: Cloudinary in production, local disk in development.
// The DB stores object keys (e.g. "cars/12/8f3c….webp"); publicUrl() turns a key into a URL.
import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { v2 as cloudinary } from "cloudinary";
import { env } from "../config/env.js";
import { logger } from "./logger.js";

/**
 * Cloudinary: a key "cars/12/abc.webp" is stored as public_id "<folder>/cars/12/abc" and served
 * from res.cloudinary.com/<cloud>/image/upload/<folder>/cars/12/abc.webp (Cloudinary's CDN).
 * Images arrive already resized and encoded as WebP (lib/images.js), so nothing is transformed here.
 */
export function cloudinaryDriver(url, folder, sdk = cloudinary) {
  const { hostname: cloud, username, password } = new URL(url);
  sdk.config({ cloud_name: cloud, api_key: decodeURIComponent(username), api_secret: decodeURIComponent(password), secure: true });
  const prefix = folder.replace(/^\/+|\/+$/g, "");
  const publicId = (key) => `${prefix}/${key.replace(/\.[a-z0-9]+$/i, "")}`;
  return {
    put(key, body) {
      return new Promise((resolve, reject) => {
        sdk.uploader
          .upload_stream({ public_id: publicId(key), resource_type: "image", overwrite: false }, (err, res) => (err ? reject(err) : resolve(res)))
          .end(body);
      });
    },
    async remove(key) {
      await sdk.uploader.destroy(publicId(key), { resource_type: "image", invalidate: true });
    },
    publicUrl: (key) => `https://res.cloudinary.com/${cloud}/image/upload/${prefix}/${key}`,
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

const driver = env.STORAGE_DRIVER === "cloudinary" ? cloudinaryDriver(env.CLOUDINARY_URL, env.CLOUDINARY_FOLDER) : localDriver();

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
