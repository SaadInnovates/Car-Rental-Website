import { rateLimit } from "express-rate-limit";
import { env } from "../config/env.js";

// In-memory store: limits are per instance. With more than one Render instance,
// plug in a shared store (e.g. rate-limit-redis) here.
const limiter = (windowMs, limit, code) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    skip: () => env.isTest,
    handler: (_req, res) =>
      res.status(429).json({ error: { code, message: "Too many requests, please try again later" } }),
  });

export const apiLimiter = limiter(60_000, 300, "RATE_LIMITED");
// Login, signup, password reset, verification mails: brute force and mail-bombing targets.
export const authLimiter = limiter(15 * 60_000, 20, "AUTH_RATE_LIMITED");
