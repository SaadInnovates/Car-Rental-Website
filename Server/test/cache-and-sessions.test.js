import { describe, expect, it } from "vitest";
import { act, api, book, createCar, day, signUp } from "./helpers.js";
import { createCache, memoryDriver, redisDriver } from "../src/lib/cache.js";

describe("cached reads stay correct after writes", () => {
  it("search, filters and details change as soon as a car changes", async () => {
    const host = await signUp("Host", { role: "host" });
    const search = () => api().get("/api/v1/cars").expect(200);

    expect((await search()).body.meta.total).toBe(0); // now cached as empty
    const car = await createCar(host, { city: "Karachi" });
    expect((await search()).body.meta.total).toBe(1);
    expect((await api().get("/api/v1/cars/filters")).body.data.cities).toEqual(["Karachi"]);

    await api().get(`/api/v1/cars/${car.id}`).expect(200); // cache the details
    await api().patch(`/api/v1/host/cars/${car.id}`).set("Authorization", host.auth).send({ price_per_day: 80 }).expect(200);
    expect((await api().get(`/api/v1/cars/${car.id}`)).body.data.price_per_day).toBe("80.00");
    expect((await search()).body.data[0].price_per_day).toBe("80.00");

    // The host's name is shown on their car pages.
    await api().patch("/api/v1/me").set("Authorization", host.auth).send({ name: "Renamed Host" }).expect(200);
    expect((await api().get(`/api/v1/cars/${car.id}`)).body.data.host.name).toBe("Renamed Host");

    await api().delete(`/api/v1/host/cars/${car.id}`).set("Authorization", host.auth).expect(204);
    expect((await search()).body.meta.total).toBe(0);
    await api().get(`/api/v1/cars/${car.id}`).expect(404);
  });

  it("availability, date search and the host dashboard reflect an approval immediately", async () => {
    const host = await signUp("Host", { role: "host" });
    const ali = await signUp("Ali");
    const car = await createCar(host);
    const dash = async () => (await api().get("/api/v1/host/dashboard").set("Authorization", host.auth)).body.data.stats;
    const datesSearch = () => api().get(`/api/v1/cars?startDate=${day(3)}&endDate=${day(4)}`).expect(200);

    expect((await api().get(`/api/v1/cars/${car.id}/availability`)).body.data.booked_ranges).toEqual([]);
    expect((await datesSearch()).body.meta.total).toBe(1);
    expect((await dash()).pending_requests).toBe(0);

    const b = (await book(ali, car, day(3), day(4)).expect(201)).body.data;
    expect((await dash()).pending_requests).toBe(1);

    await act(host, b, "approve").expect(200);
    expect((await api().get(`/api/v1/cars/${car.id}/availability`)).body.data.booked_ranges).toEqual([
      { start_date: day(3), end_date: day(4) },
    ]);
    expect((await datesSearch()).body.meta.total).toBe(0);
    expect(await dash()).toMatchObject({ pending_requests: 0, upcoming_trips: 1 });
  });

  it("revokes sessions immediately even though the user lookup is cached", async () => {
    const admin = await signUp("Admin", { role: "admin" });
    const u = await signUp("Uma");
    await api().get("/api/v1/me").set("Authorization", u.auth).expect(200); // cached

    await api().patch(`/api/v1/admin/users/${u.user.id}`).set("Authorization", admin.auth).send({ role: "host" }).expect(200);
    await api().get("/api/v1/me").set("Authorization", u.auth).expect(401);

    await api().get("/api/v1/me").set("Authorization", admin.auth).expect(200);
    await api().post("/api/v1/auth/logout-all").set("Authorization", admin.auth).expect(204);
    await api().get("/api/v1/me").set("Authorization", admin.auth).expect(401);
  });
});

describe("browser sessions", () => {
  it("works with the cookie alone and logout clears it", async () => {
    const u = await signUp("Cookie");
    await api().get("/api/v1/me").set("Cookie", u.cookie).expect(200);
    const out = await api().post("/api/v1/auth/logout").set("Cookie", u.cookie).expect(204);
    expect([out.headers["set-cookie"]].flat().join()).toMatch(/ai_session=;.*Expires=Thu, 01 Jan 1970/);
  });

  it("refuses writes from other sites (CSRF) but allows our own origin and non-browser clients", async () => {
    const u = await signUp("Csrf");
    const patch = () => api().patch("/api/v1/me").set("Cookie", u.cookie).send({ name: "x y" });
    const bad = await patch().set("Origin", "https://evil.example").expect(403);
    expect(bad.body.error.code).toBe("BAD_ORIGIN");
    await patch().set("Origin", "http://localhost:5173").expect(200);
    await patch().expect(200);
    // reads are never blocked
    await api().get("/api/v1/me").set("Cookie", u.cookie).set("Origin", "https://evil.example").expect(200);
  });
});

describe("HTTP caching headers", () => {
  it("lets public reads be cached and revalidated, never private data or errors", async () => {
    const host = await signUp("Host", { role: "host" });
    const car = await createCar(host);

    const list = await api().get("/api/v1/cars").expect(200);
    expect(list.headers["cache-control"]).toMatch(/^public, max-age=30, s-maxage=60/);

    const first = await api().get(`/api/v1/cars/${car.id}`).expect(200);
    expect(first.headers.etag).toBeTruthy();
    await api().get(`/api/v1/cars/${car.id}`).set("If-None-Match", first.headers.etag).expect(304);

    expect((await api().get("/api/v1/me").set("Authorization", host.auth)).headers["cache-control"]).toBe("no-store");
    expect((await api().get("/api/v1/cars/999999")).headers["cache-control"]).toBe("no-store");
  });
});

describe("cache module", () => {
  it("expires entries, evicts the oldest past its size limit and invalidates by tag", async () => {
    const c = createCache(memoryDriver({ maxEntries: 2 }));
    let calls = 0;
    const load = () => c.wrap("k", 60, async () => ++calls, { tags: ["t"] });
    expect(await load()).toBe(1);
    expect(await load()).toBe(1);
    await c.invalidate("t");
    expect(await load()).toBe(2);

    await c.set("a", 1, 60);
    await c.set("b", 2, 60);
    await c.set("c", 3, 60);
    expect(await c.get("a")).toBeUndefined();
    expect(await c.get("c")).toBe(3);

    await c.set("short", 1, 0.05);
    await new Promise((r) => setTimeout(r, 80));
    expect(await c.get("short")).toBeUndefined();
  });

  it("runs one query for concurrent misses", async () => {
    const c = createCache(memoryDriver());
    let calls = 0;
    const slow = () => new Promise((r) => setTimeout(() => r(++calls), 30));
    const results = await Promise.all([1, 2, 3].map(() => c.wrap("same", 60, slow)));
    expect(results).toEqual([1, 1, 1]);
    expect(calls).toBe(1);
  });

  it("falls back to the database when Redis is down instead of failing requests", async () => {
    const c = createCache(redisDriver("redis://127.0.0.1:1", { retryStrategy: () => null, maxRetriesPerRequest: 0 }));
    let calls = 0;
    const load = () => c.wrap("k", 60, async () => ++calls, { tags: ["t"] });
    expect(await load()).toBe(1);
    expect(await load()).toBe(2); // nothing cached, but every call still answers
    await expect(c.invalidate("t")).resolves.not.toThrow();
    await c.close();
  });
});
