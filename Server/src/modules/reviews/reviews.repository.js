import { and, count, desc, eq } from "drizzle-orm";
import { db } from "../../db/client.js";
import { reviews, users, bookings } from "../../db/schema.js";

const withAuthor = {
  id: reviews.id,
  car_id: reviews.car_id,
  user_id: reviews.user_id,
  rating: reviews.rating,
  comment: reviews.comment,
  created_at: reviews.created_at,
  updated_at: reviews.updated_at,
  user_name: users.name,
  user_avatar_key: users.avatar_key,
};

export const reviewsRepository = {
  async listForCar(carId, { limit, offset }) {
    const [rows, [{ total }]] = await Promise.all([
      db
        .select(withAuthor)
        .from(reviews)
        .innerJoin(users, eq(users.id, reviews.user_id))
        .where(eq(reviews.car_id, carId))
        .orderBy(desc(reviews.created_at))
        .limit(limit)
        .offset(offset),
      db.select({ total: count() }).from(reviews).where(eq(reviews.car_id, carId)),
    ]);
    return { rows, total };
  },

  async findById(id) {
    const [row] = await db.select().from(reviews).where(eq(reviews.id, id));
    return row ?? null;
  },

  async hasCompletedTrip(userId, carId) {
    const [{ n }] = await db
      .select({ n: count() })
      .from(bookings)
      .where(and(eq(bookings.user_id, userId), eq(bookings.car_id, carId), eq(bookings.status, "completed")));
    return n > 0;
  },

  async create(values) {
    const [row] = await db.insert(reviews).values(values).returning();
    return row;
  },

  async update(id, values) {
    const [row] = await db.update(reviews).set(values).where(eq(reviews.id, id)).returning();
    return row;
  },

  async remove(id) {
    await db.delete(reviews).where(eq(reviews.id, id));
  },
};
