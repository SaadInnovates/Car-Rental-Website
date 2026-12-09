import { Router } from "express";
import { pingDb } from "./db/client.js";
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

api.use("/auth", authRoutes);
api.use("/me", meRoutes);
api.use("/cars", carsRoutes);
api.use("/reviews", reviewsRoutes);
api.use("/host", hostRoutes);
api.use("/bookings", bookingsRoutes);
api.use("/support", supportRoutes);
api.use("/admin", adminRoutes);

export default api;
