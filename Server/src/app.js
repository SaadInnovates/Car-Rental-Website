import crypto from "node:crypto";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { pinoHttp } from "pino-http";
import { env } from "./config/env.js";
import { logger } from "./lib/logger.js";
import { storage } from "./lib/storage.js";
import { apiLimiter } from "./middleware/rateLimit.js";
import { errorHandler, notFoundHandler } from "./middleware/errors.js";
import api from "./routes.js";
import paymentsRoutes from "./modules/payments/payments.routes.js";
import { runMaintenance } from "./jobs/maintenance.js";

/**
 * Cross-site request forgery guard: a state-changing request that carries an Origin header must
 * come from one of our own sites. (SameSite=Lax cookies already stop most of this; this also covers
 * login CSRF and form posts.) Requests without Origin (server-to-server, curl, Stripe) pass.
 */
function checkOrigin(allowed) {
  const origins = new Set(allowed);
  return (req, res, next) => {
    if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
    const origin = req.get("origin");
    if (!origin || origins.has(origin)) return next();
    res.status(403).json({ error: { code: "BAD_ORIGIN", message: "Requests from this site are not allowed" } });
  };
}

export function createApp() {
  const app = express();

  app.disable("x-powered-by");
  // How many proxies sit in front of the app (1 = Render; 2 = Vercel rewrite + Render), so req.ip
  // and the rate limits see the visitor's address.
  app.set("trust proxy", env.TRUST_PROXY);
  app.set("query parser", "simple");

  app.use(
    pinoHttp({
      logger,
      genReqId: (req, res) => {
        const id = req.get("x-request-id") ?? crypto.randomUUID();
        res.setHeader("x-request-id", id);
        return id;
      },
      autoLogging: { ignore: (req) => req.url === "/api/v1/health" },
      customLogLevel: (_req, res, err) => (err || res.statusCode >= 500 ? "error" : res.statusCode >= 400 ? "warn" : "info"),
    })
  );
  app.use(helmet());
  app.use(
    cors({
      origin: env.CORS_ORIGINS,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
      allowedHeaders: ["Content-Type", "Authorization", "X-Request-Id"],
      credentials: true, // session cookie
      exposedHeaders: ["X-Request-Id", "Content-Disposition"],
      maxAge: 600,
    })
  );
  // Stripe needs the raw body to verify signatures, so its webhook is mounted before the JSON parser
  // and outside the per-IP rate limit (Stripe's own retries must never be throttled).
  app.use("/api/v1/payments", paymentsRoutes);

  app.use(express.json({ limit: "100kb" }));
  app.use(cookieParser());
  app.use("/api/v1", checkOrigin(env.CORS_ORIGINS), (_req, res, next) => {
    res.set("Cache-Control", "no-store"); // default for every API response; public reads opt in to caching
    next();
  });

  // Dev-only image hosting. In production images are served by Cloudinary, never by the API.
  if (storage.driver === "local") {
    app.use(
      "/uploads",
      helmet.crossOriginResourcePolicy({ policy: "cross-origin" }),
      express.static(storage.localRoot, { fallthrough: false, dotfiles: "deny", index: false })
    );
  }

  // Housekeeping for hosts without a long-running process (Vercel Cron calls this once a day).
  // Off unless CRON_SECRET is set; the secret is compared in constant time.
  app.get("/api/v1/internal/maintenance", async (req, res, next) => {
    if (!env.CRON_SECRET) return notFoundHandler(req, res);
    const given = Buffer.from(req.get("authorization") ?? "");
    const want = Buffer.from(`Bearer ${env.CRON_SECRET}`);
    if (given.length !== want.length || !crypto.timingSafeEqual(given, want)) {
      return res.status(401).json({ error: { code: "UNAUTHORIZED", message: "Missing or invalid cron secret" } });
    }
    try {
      const result = await runMaintenance();
      logger.info(result, "maintenance (cron)");
      res.json({ data: result });
    } catch (err) {
      next(err);
    }
  });

  app.use("/api/v1", apiLimiter, api);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
