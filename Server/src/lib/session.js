// Browser sessions live in an httpOnly cookie, so page scripts (and any injected script) can never
// read the token. The cookie holds the same signed JWT the Bearer scheme accepts, so API clients
// and tests can still send it as `Authorization: Bearer …`.
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { signAccessToken } from "./tokens.js";

export const SESSION_COOKIE = "ai_session";
// Sessions slide: a token older than this is reissued on the next authenticated request.
const RENEW_AFTER_SECONDS = 24 * 3600;

const cookieOptions = () => ({
  httpOnly: true,
  secure: env.COOKIE_SECURE,
  sameSite: "lax", // same-site only: the client reaches the API through a same-site URL (see README)
  path: "/",
  ...(env.COOKIE_DOMAIN ? { domain: env.COOKIE_DOMAIN } : {}),
});

/** Signs a token for the user and sets it as the session cookie. */
export function startSession(res, user) {
  const token = typeof user === "string" ? user : signAccessToken(user);
  const { exp } = jwt.decode(token);
  res.cookie(SESSION_COOKIE, token, { ...cookieOptions(), expires: new Date(exp * 1000) });
}

export function endSession(res) {
  res.clearCookie(SESSION_COOKIE, cookieOptions());
}

export const shouldRenew = (claims) => Date.now() / 1000 - claims.iat > RENEW_AFTER_SECONDS;
