import { and, count, desc, eq, ilike, isNull, or, sql } from "drizzle-orm";
import { db } from "../../db/client.js";
import { cache, tags } from "../../lib/cache.js";
import { users, cars, bookings, authTokens } from "../../db/schema.js";

export const usersRepository = {
  async findById(id, tx = db) {
    const [row] = await tx.select().from(users).where(eq(users.id, id));
    return row ?? null;
  },

  async findByEmail(email, tx = db) {
    const [row] = await tx.select().from(users).where(and(eq(users.email, email), isNull(users.deleted_at)));
    return row ?? null;
  },

  async create(values, tx = db) {
    const [row] = await tx.insert(users).values(values).returning();
    return row;
  },

  async update(id, values, tx = db) {
    const [row] = await tx.update(users).set(values).where(eq(users.id, id)).returning();
    await cache.invalidate(tags.user(id));
    return row ?? null;
  },

  /** Revokes every token issued to the user. */
  async bumpTokenVersion(id, tx = db) {
    await tx
      .update(users)
      .set({ token_version: sql`${users.token_version} + 1` })
      .where(eq(users.id, id));
    await cache.invalidate(tags.user(id));
  },

  /**
   * Anonymises the account in place and revokes every session. The row stays so the user's
   * bookings, payments and reviews keep a valid owner; the email is freed for re-registration.
   * Open requests they made are cancelled (a pending request never has a payment: paying needs an
   * approved booking).
   */
  async anonymise(id, tx = db) {
    await tx
      .update(bookings)
      .set({ status: "cancelled" })
      .where(and(eq(bookings.user_id, id), eq(bookings.status, "pending")));
    await tx.delete(authTokens).where(eq(authTokens.user_id, id));
    await tx
      .update(users)
      .set({
        name: "Deleted user",
        email: `deleted-${id}@deleted.invalid`,
        phone: null,
        avatar_key: null,
        password_hash: "!", // never a valid bcrypt hash: no password can match
        role: "user",
        is_verified: false,
        token_version: sql`${users.token_version} + 1`,
        deleted_at: sql`now()`,
      })
      .where(eq(users.id, id));
    await cache.invalidate(tags.user(id));
  },

  /** Approved bookings still to happen, as renter or on the user's cars. */
  async countUpcomingApprovedBookings(userId, tx = db) {
    const [row] = await tx
      .select({ n: count() })
      .from(bookings)
      .innerJoin(cars, eq(cars.id, bookings.car_id))
      .where(
        and(
          eq(bookings.status, "approved"),
          sql`${bookings.end_date} >= current_date`,
          or(eq(bookings.user_id, userId), eq(cars.host_id, userId))
        )
      );
    return row.n;
  },

  async list({ search, role, limit, offset }, tx = db) {
    const where = and(
      isNull(users.deleted_at),
      role ? eq(users.role, role) : undefined,
      search ? or(ilike(users.name, `%${search}%`), ilike(users.email, `%${search}%`)) : undefined
    );
    const [rows, [{ total }]] = await Promise.all([
      tx.select().from(users).where(where).orderBy(desc(users.created_at)).limit(limit).offset(offset),
      tx.select({ total: count() }).from(users).where(where),
    ]);
    return { rows, total };
  },
};
