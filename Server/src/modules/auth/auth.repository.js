import { and, eq, gt, isNull, lt, or, isNotNull, sql } from "drizzle-orm";
import { db } from "../../db/client.js";
import { authTokens } from "../../db/schema.js";

export const authRepository = {
  /** Replaces any unused token of the same purpose, so only the latest emailed link works. */
  async issue({ userId, purpose, hash, ttlMs }, tx = db) {
    await tx
      .delete(authTokens)
      .where(
        and(
          eq(authTokens.user_id, userId),
          or(eq(authTokens.purpose, purpose), lt(authTokens.expires_at, new Date()), isNotNull(authTokens.used_at))
        )
      );
    await tx.insert(authTokens).values({
      user_id: userId,
      purpose,
      token_hash: hash,
      expires_at: new Date(Date.now() + ttlMs),
    });
  },

  /** Atomically marks a valid token used. Returns the user id, or null if invalid/expired/used. */
  async consume({ hash, purpose }, tx = db) {
    const [row] = await tx
      .update(authTokens)
      .set({ used_at: new Date() })
      .where(
        and(
          eq(authTokens.token_hash, hash),
          eq(authTokens.purpose, purpose),
          isNull(authTokens.used_at),
          gt(authTokens.expires_at, new Date())
        )
      )
      .returning({ user_id: authTokens.user_id });
    return row?.user_id ?? null;
  },

  /** Removes used and expired one-time tokens older than a day. Returns how many. */
  async purgeStale(tx = db) {
    const rows = await tx
      .delete(authTokens)
      .where(sql`${authTokens.expires_at} < now() - interval '1 day' or ${authTokens.used_at} < now() - interval '1 day'`)
      .returning({ id: authTokens.id });
    return rows.length;
  },
};
