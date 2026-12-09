import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

const JWT_OPTS = { algorithm: "HS256", issuer: "autoinnovates-api", audience: "autoinnovates-web" };

export function signAccessToken(user) {
  return jwt.sign({ role: user.role, tv: user.token_version }, env.JWT_SECRET, {
    ...JWT_OPTS,
    subject: String(user.id),
    expiresIn: env.JWT_EXPIRES_IN,
  });
}

/** Returns { sub, role, tv } or throws (jsonwebtoken errors). */
export function verifyAccessToken(token) {
  return jwt.verify(token, env.JWT_SECRET, { ...JWT_OPTS, algorithms: ["HS256"] });
}

// One-time tokens for email links: random, sent raw by email, stored only as a hash.
export function createOneTimeToken() {
  const raw = crypto.randomBytes(32).toString("base64url");
  return { raw, hash: hashToken(raw) };
}

export function hashToken(raw) {
  return crypto.createHash("sha256").update(raw).digest("hex");
}
