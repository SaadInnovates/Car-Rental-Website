import { eq } from "drizzle-orm";
import { db } from "../db/client.js";
import { users } from "../db/schema.js";
import { verifyAccessToken } from "../lib/tokens.js";
import { unauthorized, forbidden } from "../lib/errors.js";

const ROLE_RANK = { user: 0, host: 1, admin: 2 };

/**
 * Requires a valid Bearer token. Loads the user fresh from the DB so role changes, deletion
 * and token revocation (token_version) take effect immediately. Sets req.user.
 */
export async function authenticate(req, _res, next) {
  const header = req.get("authorization") ?? "";
  const [scheme, token] = header.split(" ");
  if (scheme !== "Bearer" || !token) throw unauthorized();

  let claims;
  try {
    claims = verifyAccessToken(token);
  } catch (err) {
    throw err.name === "TokenExpiredError"
      ? unauthorized("Your session has expired, please sign in again", "TOKEN_EXPIRED")
      : unauthorized("Invalid token", "INVALID_TOKEN");
  }

  const [user] = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      is_verified: users.is_verified,
      token_version: users.token_version,
    })
    .from(users)
    .where(eq(users.id, Number(claims.sub)));

  if (!user || user.token_version !== claims.tv) throw unauthorized("Session is no longer valid", "INVALID_TOKEN");
  if (!user.is_verified) throw forbidden("Please verify your email first", "EMAIL_NOT_VERIFIED");

  req.user = user;
  next();
}

/** Allows users whose role is at least `minRole` (user < host < admin). Use after authenticate. */
export const authorize = (minRole) => (req, _res, next) => {
  if (ROLE_RANK[req.user?.role] >= ROLE_RANK[minRole]) return next();
  throw forbidden(minRole === "admin" ? "Admins only" : "Only hosts can do this", "ROLE_REQUIRED");
};
