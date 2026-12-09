import crypto from "node:crypto";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { pinoHttp } from "pino-http";
import { env } from "./config/env.js";
import { logger } from "./lib/logger.js";
import { storage } from "./lib/storage.js";
import { apiLimiter } from "./middleware/rateLimit.js";
import { errorHandler, notFoundHandler } from "./middleware/errors.js";
import api from "./routes.js";

export function createApp() {
  const app = express();

  app.disable("x-powered-by");
  app.set("trust proxy", env.TRUST_PROXY); // Render sits behind one proxy: real client IPs for rate limits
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
      exposedHeaders: ["X-Request-Id", "Content-Disposition"],
      maxAge: 600,
    })
  );
  app.use(express.json({ limit: "100kb" }));

  // Dev-only image hosting. In production images are served by Cloudflare R2, never by the API.
  if (storage.driver === "local") {
    app.use(
      "/uploads",
      helmet.crossOriginResourcePolicy({ policy: "cross-origin" }),
      express.static(storage.localRoot, { fallthrough: false, dotfiles: "deny", index: false })
    );
  }

  app.use("/api/v1", apiLimiter, api);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
