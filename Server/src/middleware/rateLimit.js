import { rateLimit } from "express-rate-limit";
import { RedisStore } from "rate-limit-redis";
import { env } from "../config/env.js";
import { cache } from "../lib/cache.js";

// With Redis, counters are shared by every instance, so adding instances doesn't multiply the
// allowance. Without it they live in process memory (fine for a single instance). If Redis is
// unreachable the request is let through rather than failing the API (passOnStoreError).
const store = (name) =>
  cache.redis
    ? new RedisStore({ prefix: `ai:rl:${name}:`, sendCommand: (command, ...args) => cache.redis.call(command, ...args) })
    : undefined;

const limiter = (name, windowMs, limit, code, { keyGenerator, skip } = {}) =>
  rateLimit({
    windowMs,
    limit,
    ...(keyGenerator && { keyGenerator }),
    store: store(name),
    passOnStoreError: true,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    skip: (req) => env.isTest || (skip?.(req) ?? false),
    handler: (_req, res) =>
      res.status(429).json({ error: { code, message: "Too many requests, please try again later" } }),
  });

export const apiLimiter = limiter("api", 60_000, 300, "RATE_LIMITED");
// Login, signup, password reset, verification mails: brute force and mail-bombing targets.
export const authLimiter = limiter("auth", 15 * 60_000, 20, "AUTH_RATE_LIMITED");

// Per account, whatever the IP: stops password guessing and mail bombing aimed at one person even
// from many addresses (or with a forged X-Forwarded-For). Requests without an email fall through
// to the per-IP limit above.
const emailOf = (req) => String(req.body?.email ?? "").trim().toLowerCase();
export const accountLimiter = limiter("account", 15 * 60_000, 10, "ACCOUNT_RATE_LIMITED", {
  keyGenerator: (req) => `email:${emailOf(req)}`,
  skip: (req) => !emailOf(req),
});
