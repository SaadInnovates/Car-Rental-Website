import { Router } from "express";
import swaggerUi from "swagger-ui-express";
import { pingDb } from "./db/client.js";
import { env } from "./config/env.js";
import { openapiSpec } from "./docs/openapi.js";
import authRoutes from "./modules/auth/auth.routes.js";
import meRoutes from "./modules/users/me.routes.js";
import carsRoutes from "./modules/cars/cars.routes.js";
import reviewsRoutes from "./modules/reviews/reviews.routes.js";
import hostRoutes from "./modules/host/host.routes.js";
import bookingsRoutes from "./modules/bookings/bookings.routes.js";
import supportRoutes from "./modules/support/support.routes.js";
import adminRoutes from "./modules/admin/admin.routes.js";

const api = Router();

// Render's health check: 200 only when the DB answers, so bad instances are taken out of rotation.
api.get("/health", async (_req, res) => {
  try {
    await pingDb();
    res.json({ status: "ok", db: "ok" });
  } catch {
    res.status(503).json({ status: "degraded", db: "unreachable" });
  }
});

// Public settings the client needs to render the right options.
api.get("/config", (_req, res) => {
  res.set("Cache-Control", "public, max-age=300");
  res.json({ data: { card_payments: env.cardPayments, currency: env.CURRENCY } });
});

/** Feature routers by mount path. Also read by the OpenAPI generator (src/docs/openapi.js). */
export const modules = [
  ["/auth", authRoutes, "Auth"],
  ["/me", meRoutes, "Me"],
  ["/cars", carsRoutes, "Cars"],
  ["/reviews", reviewsRoutes, "Reviews"],
  ["/host", hostRoutes, "Host"],
  ["/bookings", bookingsRoutes, "Bookings"],
  ["/support", supportRoutes, "Support"],
  ["/admin", adminRoutes, "Admin"],
];
for (const [path, router] of modules) api.use(path, router);

// Interactive API reference, generated from the routers above (see src/docs/openapi.js).
api.get("/openapi.json", (_req, res) => res.json(openapiSpec(modules)));
api.use("/docs", swaggerUi.serve, (req, res, next) => swaggerUi.setup(openapiSpec(modules), { customSiteTitle: "AutoInnovates API" })(req, res, next));

export default api;
