import { describe, expect, it } from "vitest";
import { act, api, book, createCar, day, PNG, sessionFrom, signUp } from "./helpers.js";

describe("cars: public browsing", () => {
  // Regression: per-car subqueries once compared against a bare "id", which Postgres bound to the
  // subquery's own table, so cards showed another car's photo, rating and availability.
  it("gives each car in the list its own photo, rating, trips and availability", async () => {
    const host = await signUp("Host", { role: "host" });
    const renter = await signUp("Renter");
    const upload = (car) =>
      api().post(`/api/v1/host/cars/${car.id}/images`).set("Authorization", host.auth).attach("image", PNG, "car.png").expect(201);
    const a = await createCar(host, { brand: "Alpha" });
    const b = await createCar(host, { brand: "Bravo" });
    const aCover = (await upload(a)).body.data.thumb_url;
    await upload(a);
    const bCover = (await upload(b)).body.data.thumb_url;

    const trip = await book(renter, b, day(2), day(4)).expect(201);
    await act(host, trip.body.data, "approve").expect(200);

    const list = await api().get("/api/v1/cars?sort=newest").expect(200);
    const byBrand = Object.fromEntries(list.body.data.map((c) => [c.brand, c]));
    expect(byBrand.Alpha.image_url).toBe(aCover);
    expect(byBrand.Bravo.image_url).toBe(bCover);

    const free = await api().get(`/api/v1/cars?startDate=${day(3)}&endDate=${day(3)}`).expect(200);
    expect(free.body.data.map((c) => c.brand)).toEqual(["Alpha"]);
  });

  it("searches with filters and pagination", async () => {
    const host = await signUp("Host", { role: "host" });
    await createCar(host, { city: "Lahore", brand: "Toyota", price_per_day: 40 });
    await createCar(host, { city: "Karachi", brand: "Honda", price_per_day: 80 });
    await createCar(host, { city: "Lahore", brand: "Suzuki", price_per_day: 20, is_available: false });

    const all = await api().get("/api/v1/cars").expect(200);
    expect(all.body.meta).toMatchObject({ total: 2, page: 1 });

    const lahore = await api().get("/api/v1/cars?city=lah&sort=price_asc").expect(200);
    expect(lahore.body.data.map((c) => c.brand)).toEqual(["Toyota"]);

    const brands = await api().get("/api/v1/cars?brand=toyota,honda&sort=price_desc&limit=1").expect(200);
    expect(brands.body.data[0].brand).toBe("Honda");
    expect(brands.body.meta).toMatchObject({ total: 2, totalPages: 2, limit: 1 });

    // wildcard characters are matched literally
    const wild = await api().get("/api/v1/cars?city=%25").expect(200);
    expect(wild.body.meta.total).toBe(0);

    await api().get("/api/v1/cars?startDate=2030-01-02").expect(400);
  });

  it("returns 404 for unknown cars and 400 for bad ids", async () => {
    await api().get("/api/v1/cars/999").expect(404);
    await api().get("/api/v1/cars/abc").expect(400);
  });
});

describe("host: car management", () => {
  it("creates, edits, uploads images and deletes a car", async () => {
    const host = await signUp("Host", { role: "host" });
    const car = await createCar(host);
    expect(car).toMatchObject({ host_id: host.user.id, price_per_day: "49.99" });

    await api()
      .patch(`/api/v1/host/cars/${car.id}`)
      .set("Authorization", host.auth)
      .send({ price_per_day: 55 })
      .expect(200)
      .expect((r) => expect(r.body.data.price_per_day).toBe("55.00"));

    const img = await api()
      .post(`/api/v1/host/cars/${car.id}/images`)
      .set("Authorization", host.auth)
      .attach("image", PNG, "photo.png")
      .expect(201);
    // Re-encoded to WebP, with a card-sized thumbnail alongside.
    expect(img.body.data.image_url).toMatch(/\/uploads\/cars\/\d+\/[\w-]+\.webp$/);
    expect(img.body.data.thumb_url).toBe(img.body.data.image_url.replace(/\.webp$/, "-480.webp"));

    const details = await api().get(`/api/v1/cars/${car.id}`).expect(200);
    expect(details.body.data.images).toHaveLength(1);
    expect(details.body.data.host).toEqual(expect.objectContaining({ name: "Host" }));
    expect(details.body.data.host.email).toBeUndefined(); // host contact details are not public

    await api().delete(`/api/v1/host/cars/${car.id}`).set("Authorization", host.auth).expect(204);
    await api().get(`/api/v1/cars/${car.id}`).expect(404);
  });

  it("rejects uploads that aren't real images, whatever the name says", async () => {
    const host = await signUp("Host", { role: "host" });
    const car = await createCar(host);
    const res = await api()
      .post(`/api/v1/host/cars/${car.id}/images`)
      .set("Authorization", host.auth)
      .attach("image", Buffer.from("<script>alert(1)</script>"), { filename: "evil.png", contentType: "image/png" })
      .expect(400);
    expect(res.body.error.code).toBe("UNSUPPORTED_FILE_TYPE");
  });

  it("only lets the owner manage a car's images and blocked dates (audit IDOR)", async () => {
    const owner = await signUp("Owner", { role: "host" });
    const other = await signUp("Other", { role: "host" });
    const renter = await signUp("Renter");
    const car = await createCar(owner);
    const img = await api()
      .post(`/api/v1/host/cars/${car.id}/images`)
      .set("Authorization", owner.auth)
      .attach("image", PNG, "a.png")
      .expect(201);

    const range = { start_date: day(5), end_date: day(6) };
    await api().post(`/api/v1/host/cars/${car.id}/blocked-dates`).set("Authorization", other.auth).send(range).expect(403);
    await api().delete(`/api/v1/host/cars/${car.id}/images/${img.body.data.id}`).set("Authorization", other.auth).expect(403);
    await api().post(`/api/v1/host/cars/${car.id}/images`).set("Authorization", other.auth).attach("image", PNG, "b.png").expect(403);
    await api().patch(`/api/v1/host/cars/${car.id}`).set("Authorization", other.auth).send({ price_per_day: 1 }).expect(403);
    // plain users can't reach the host area at all
    await api().get("/api/v1/host/cars").set("Authorization", renter.auth).expect(403);

    await api().post(`/api/v1/host/cars/${car.id}/blocked-dates`).set("Authorization", owner.auth).send(range).expect(200);
    const avail = await api().get(`/api/v1/cars/${car.id}/availability`).expect(200);
    expect(avail.body.data.blocked_dates).toEqual([day(5), day(6)]);
  });

  it("lets a user become a host", async () => {
    const u = await signUp("Newbie");
    const res = await api().post("/api/v1/me/become-host").set("Authorization", u.auth).expect(200);
    expect(res.body.data.user.role).toBe("host");
    await api().get("/api/v1/host/cars").set("Cookie", `ai_session=${sessionFrom(res)}`).expect(200);
    // The role is read fresh on every request, so the old session works as a host too.
    await api().get("/api/v1/host/cars").set("Authorization", u.auth).expect(200);
    await api().post("/api/v1/me/become-host").set("Authorization", u.auth).expect(409);
  });
});
