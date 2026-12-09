import { and, count, desc, eq, ilike, or, sql } from "drizzle-orm";
import { db } from "../../db/client.js";
import { users, cars, carImages, bookings } from "../../db/schema.js";

export const usersRepository = {
  async findById(id, tx = db) {
    const [row] = await tx.select().from(users).where(eq(users.id, id));
    return row ?? null;
  },

  async findByEmail(email, tx = db) {
    const [row] = await tx.select().from(users).where(eq(users.email, email));
    return row ?? null;
  },

  async create(values, tx = db) {
    const [row] = await tx.insert(users).values(values).returning();
    return row;
  },

  async update(id, values, tx = db) {
    const [row] = await tx.update(users).set(values).where(eq(users.id, id)).returning();
    return row ?? null;
  },

  /** Revokes every token issued to the user. */
  async bumpTokenVersion(id, tx = db) {
    await tx
      .update(users)
      .set({ token_version: sql`${users.token_version} + 1` })
      .where(eq(users.id, id));
  },

  async remove(id, tx = db) {
    await tx.delete(users).where(eq(users.id, id));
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

  /** Storage keys owned by the user (avatar + their cars' images), for cleanup after delete. */
  async storageKeys(userId, tx = db) {
    const user = await this.findById(userId, tx);
    const images = await tx
      .select({ key: carImages.storage_key })
      .from(carImages)
      .innerJoin(cars, eq(cars.id, carImages.car_id))
      .where(eq(cars.host_id, userId));
    return [user?.avatar_key, ...images.map((i) => i.key)].filter(Boolean);
  },

  async list({ search, role, limit, offset }, tx = db) {
    const where = and(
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
