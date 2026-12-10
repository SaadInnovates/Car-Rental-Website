import { describe, it, expect, vi } from "vitest";
import { cloudinaryDriver } from "../src/lib/storage.js";

function fakeSdk() {
  const calls = { config: null, uploads: [], destroyed: [] };
  const sdk = {
    config: (c) => (calls.config = c),
    uploader: {
      upload_stream: (opts, cb) => ({ end: (body) => (calls.uploads.push({ opts, body }), cb(null, { public_id: opts.public_id })) }),
      destroy: vi.fn(async (id, opts) => calls.destroyed.push({ id, opts })),
    },
  };
  return { sdk, calls };
}

describe("cloudinary storage driver", () => {
  it("reads the credentials from CLOUDINARY_URL", () => {
    const { sdk, calls } = fakeSdk();
    cloudinaryDriver("cloudinary://123456:s3cr%2Bet@demo-cloud", "autoinnovates", sdk);
    expect(calls.config).toEqual({ cloud_name: "demo-cloud", api_key: "123456", api_secret: "s3cr+et", secure: true });
  });

  it("stores a key under the folder without its extension and serves it with the extension", async () => {
    const { sdk, calls } = fakeSdk();
    const d = cloudinaryDriver("cloudinary://k:s@demo-cloud", "/autoinnovates/", sdk);
    const body = Buffer.from("webp");
    await d.put("cars/12/abc.webp", body, "image/webp");
    expect(calls.uploads[0].opts).toMatchObject({ public_id: "autoinnovates/cars/12/abc", resource_type: "image", overwrite: false });
    expect(calls.uploads[0].body).toBe(body);
    expect(d.publicUrl("cars/12/abc.webp")).toBe("https://res.cloudinary.com/demo-cloud/image/upload/autoinnovates/cars/12/abc.webp");
  });

  it("deletes by the same public id and purges the CDN copy", async () => {
    const { sdk, calls } = fakeSdk();
    const d = cloudinaryDriver("cloudinary://k:s@demo-cloud", "autoinnovates", sdk);
    await d.remove("avatars/7/xyz.webp");
    expect(calls.destroyed[0]).toEqual({ id: "autoinnovates/avatars/7/xyz", opts: { resource_type: "image", invalidate: true } });
  });

  it("passes upload errors on so the request fails instead of saving a broken image", async () => {
    const sdk = { config() {}, uploader: { upload_stream: (o, cb) => ({ end: () => cb(new Error("Invalid API key")) }) } };
    const d = cloudinaryDriver("cloudinary://k:s@demo-cloud", "autoinnovates", sdk);
    await expect(d.put("cars/1/a.webp", Buffer.from("x"))).rejects.toThrow("Invalid API key");
  });
});
