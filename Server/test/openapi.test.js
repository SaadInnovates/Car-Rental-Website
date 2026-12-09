import { describe, expect, it } from "vitest";
import { modules } from "../src/routes.js";
import { api } from "./helpers.js";

describe("API reference", () => {
  it("documents every route with its schemas and auth", async () => {
    const spec = (await api().get("/api/v1/openapi.json").expect(200)).body;

    const routes = modules.flatMap(([prefix, router]) =>
      router.stack
        .filter((l) => l.route)
        .flatMap((l) =>
          Object.keys(l.route.methods).map((m) => [m, (prefix + (l.route.path === "/" ? "" : l.route.path)).replace(/:(\w+)/g, "{$1}")])
        )
    );
    expect(routes.length).toBeGreaterThan(40);
    for (const [method, path] of routes) expect(spec.paths[path]?.[method], `${method} ${path}`).toBeDefined();

    const ids = Object.values(spec.paths).flatMap((ops) => Object.values(ops).map((o) => o.operationId));
    expect(new Set(ids).size).toBe(ids.length);

    const createBooking = spec.paths["/bookings"].post;
    expect(createBooking.security).toEqual([{ sessionCookie: [] }, { bearer: [] }]);
    expect(createBooking.requestBody.content["application/json"].schema.required).toEqual(
      expect.arrayContaining(["car_id", "start_date", "end_date"])
    );
    expect(spec.paths["/cars"].get.security).toEqual([]);
    expect(spec.paths["/cars"].get.parameters.map((p) => p.name)).toEqual(expect.arrayContaining(["city", "startDate", "page"]));
    expect(spec.paths["/admin/users/{id}"].delete.description).toMatch(/admin/);
    expect(spec.paths["/host/cars/{id}/images"].post.requestBody.content["multipart/form-data"]).toBeDefined();
  });

  it("serves the interactive docs page", async () => {
    const res = await api().get("/api/v1/docs/").expect(200);
    expect(res.text).toMatch(/swagger-ui/i);
  });
});
