import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { pool } from "../src/db/client.js";
import { act, api, book, createCar, day, PNG, signUp } from "./helpers.js";

const del = (who, password = who.password) =>
  api().delete("/api/v1/me").set("Authorization", who.auth).send({ password });

describe("account deletion keeps history (soft delete)", () => {
  it("anonymises a renter, revokes their session and keeps the host's booking record", async () => {
    const host = await signUp("Host", { role: "host" });
    const ali = await signUp("Ali");
    const car = await createCar(host);
    const done = (await book(ali, car, day(0), day(0)).expect(201)).body.data;
    await act(host, done, "approve").expect(200);
    await act(host, done, "complete").expect(200);

    const upcoming = (await book(ali, car, day(5), day(6)).expect(201)).body.data;
    await act(host, upcoming, "approve").expect(200);
    expect((await del(ali).expect(409)).body.error.code).toBe("ACCOUNT_HAS_BOOKINGS");
    await api().post(`/api/v1/bookings/${upcoming.id}/cancel`).set("Authorization", ali.auth).expect(200);
    const pending = (await book(ali, car, day(9), day(9)).expect(201)).body.data;

    await del(ali, "wrong-password").expect(400);
    await del(ali).expect(204);
    await api().get("/api/v1/me").set("Authorization", ali.auth).expect(401);
    await api().post("/api/v1/auth/login").send({ email: ali.email, password: ali.password }).expect(401);

    const history = await api().get(`/api/v1/bookings/${done.id}`).set("Authorization", host.auth).expect(200);
    expect(history.body.data).toMatchObject({ status: "completed", renter_name: "Deleted user", payment_status: "paid" });
    expect(history.body.data.renter_email).not.toBe(ali.email);
    const { rows } = await pool.query("select status from bookings where id = $1", [pending.id]);
    expect(rows[0].status).toBe("cancelled"); // their open request was withdrawn

    // the email address is free again
    await api().post("/api/v1/auth/register").send({ name: "Ali Again", email: ali.email, password: "another-password-1" }).expect(201);
  });

  it("removes a deleted host's listings but keeps renters' trips", async () => {
    const host = await signUp("Host", { role: "host" });
    const ali = await signUp("Ali");
    const car = await createCar(host);
    const trip = (await book(ali, car, day(0), day(0)).expect(201)).body.data;
    await act(host, trip, "approve").expect(200);
    await act(host, trip, "complete").expect(200);
    const request = (await book(ali, car, day(4), day(4)).expect(201)).body.data;

    await del(host).expect(204);
    await api().get(`/api/v1/cars/${car.id}`).expect(404);
    expect((await api().get("/api/v1/cars")).body.meta.total).toBe(0);
    await book(ali, car, day(8), day(8)).expect(404);

    const mine = await api().get("/api/v1/me/bookings").set("Authorization", ali.auth).expect(200);
    const byId = Object.fromEntries(mine.body.data.map((b) => [b.id, b]));
    expect(byId[trip.id]).toMatchObject({ status: "completed", brand: "Toyota", host_name: "Deleted user" });
    expect(byId[request.id].status).toBe("rejected");
  });

  it("lets an admin delete a user the same way, and hides them from the user list", async () => {
    const admin = await signUp("Admin", { role: "admin" });
    const u = await signUp("Uma");
    await api().delete(`/api/v1/admin/users/${u.user.id}`).set("Authorization", admin.auth).expect(204);
    await api().delete(`/api/v1/admin/users/${u.user.id}`).set("Authorization", admin.auth).expect(404);
    const list = await api().get("/api/v1/admin/users").set("Authorization", admin.auth).expect(200);
    expect(list.body.data.map((x) => x.id)).not.toContain(u.user.id);
    const stats = await api().get("/api/v1/admin/stats").set("Authorization", admin.auth).expect(200);
    expect(stats.body.data.users.total).toBe(1);
  });
});

describe("image processing", () => {
  const stored = (url) => path.resolve(".test-uploads", url.split("/uploads/")[1]);

  it("resizes, converts to WebP, makes a thumbnail and strips metadata such as GPS", async () => {
    const host = await signUp("Host", { role: "host" });
    const car = await createCar(host);
    const photo = await sharp({ create: { width: 3000, height: 2000, channels: 3, background: "#3366aa" } })
      .jpeg()
      .withExif({ IFD0: { Copyright: "secret-owner", ImageDescription: "taken at home" } })
      .toBuffer();
    expect((await sharp(photo).metadata()).exif).toBeDefined();

    const res = await api()
      .post(`/api/v1/host/cars/${car.id}/images`)
      .set("Authorization", host.auth)
      .attach("image", photo, "IMG_0001.jpg")
      .expect(201);

    const full = await sharp(await fs.readFile(stored(res.body.data.image_url))).metadata();
    expect(full).toMatchObject({ format: "webp", width: 1600, height: 1067 });
    expect(full.exif).toBeUndefined();
    const thumb = await sharp(await fs.readFile(stored(res.body.data.thumb_url))).metadata();
    expect(thumb).toMatchObject({ format: "webp", width: 480, height: 360 });

    // cards use the thumbnail
    const list = await api().get("/api/v1/cars").expect(200);
    expect(list.body.data[0].image_url).toBe(res.body.data.thumb_url);
  });

  it("crops avatars to a 256 px square", async () => {
    const u = await signUp("Pic");
    const res = await api().put("/api/v1/me/avatar").set("Authorization", u.auth).attach("avatar", PNG, "me.png").expect(200);
    const meta = await sharp(await fs.readFile(stored(res.body.data.profile_image))).metadata();
    expect(meta).toMatchObject({ format: "webp", width: 256, height: 256 });
  });

  it("rejects a file that looks like an image but can't be decoded", async () => {
    const host = await signUp("Host", { role: "host" });
    const car = await createCar(host);
    const broken = Buffer.concat([PNG.subarray(0, 40), Buffer.alloc(200, 7)]);
    const res = await api()
      .post(`/api/v1/host/cars/${car.id}/images`)
      .set("Authorization", host.auth)
      .attach("image", broken, "broken.png")
      .expect(400);
    expect(res.body.error.code).toBe("INVALID_IMAGE");
  });
});
