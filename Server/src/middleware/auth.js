import { eq } from "drizzle-orm";
import { db } from "../db/client.js";
import { users } from "../db/schema.js";
import { cache, tags } from "../lib/cache.js";
import { verifyAccessToken } from "../lib/tokens.js";
import { SESSION_COOKIE, shouldRenew, startSession } from "../lib/session.js";
import { unauthorized, forbidden } from "../lib/errors.js";

const ROLE_RANK = { user: 0, host: 1, admin: 2 };
const USER_TTL_SECONDS = 300;

/** The fields every authenticated request needs. Cached; any write to the user invalidates it. */
export const loadAuthUser = (id) =>
  cache.wrap(
    `auth-user:${id}`,
    USER_TTL_SECONDS,
    async () => {
      const [user] = await db
        .select({
          id: users.id,
          name: users.name,
          email: users.email,
          role: users.role,
          is_verified: users.is_verified,
          token_version: users.token_version,
          deleted_at: users.deleted_at,
        })
        .from(users)
        .where(eq(users.id, id));
      return user ?? null;
    },
    { tags: [tags.user(id)] }
  );

function readToken(req) {
  const [scheme, token] = (req.get("authorization") ?? "").split(" ");
  if (scheme === "Bearer" && token) return { token, viaCookie: false };
  const cookie = req.cookies?.[SESSION_COOKIE];
  return cookie ? { token: cookie, viaCookie: true } : null;
}

/**
 * Requires a session (cookie) or Bearer token. Role changes, deletion and revocation
 * (token_version) apply immediately: every write to the user invalidates the cached lookup.
 * Sets req.user. Cookie sessions are renewed once they are a day old.
 */
export async function authenticate(req, res, next) {
  const found = readToken(req);
  if (!found) throw unauthorized();

  let claims;
  try {
    claims = verifyAccessToken(found.token);
  } catch (err) {
    throw err.name === "TokenExpiredError"
      ? unauthorized("Your session has expired, please sign in again", "TOKEN_EXPIRED")
      : unauthorized("Invalid token", "INVALID_TOKEN");
  }

  const user = await loadAuthUser(Number(claims.sub));
  if (!user || user.deleted_at || user.token_version !== claims.tv) {
    throw unauthorized("Session is no longer valid", "INVALID_TOKEN");
  }
  if (!user.is_verified) throw forbidden("Please verify your email first", "EMAIL_NOT_VERIFIED");

  if (found.viaCookie && shouldRenew(claims)) startSession(res, user);
  req.user = user;
  next();
}
authenticate.requiresAuth = true; // read by the OpenAPI generator

/** Allows users whose role is at least `minRole` (user < host < admin). Use after authenticate. */
export const authorize = (minRole) => {
  const mw = (req, _res, next) => {
    if (ROLE_RANK[req.user?.role] >= ROLE_RANK[minRole]) return next();
    throw forbidden(minRole === "admin" ? "Admins only" : "Only hosts can do this", "ROLE_REQUIRED");
  };
  mw.minRole = minRole;
  return mw;
};
