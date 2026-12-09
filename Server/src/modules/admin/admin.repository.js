import { count, isNull, sql } from "drizzle-orm";
import { db } from "../../db/client.js";
import { users, cars, bookings } from "../../db/schema.js";

export const adminRepository = {
  async stats() {
    const [[u], [c], [b]] = await Promise.all([
      db
        .select({
          total: count(),
          users: sql`count(*) filter (where ${users.role} = 'user')`.mapWith(Number),
          hosts: sql`count(*) filter (where ${users.role} = 'host')`.mapWith(Number),
          admins: sql`count(*) filter (where ${users.role} = 'admin')`.mapWith(Number),
          new_last_30_days: sql`count(*) filter (where ${users.created_at} >= now() - interval '30 days')`.mapWith(Number),
        })
        .from(users)
        .where(isNull(users.deleted_at)),
      db
        .select({ total: count(), available: sql`count(*) filter (where ${cars.is_available})`.mapWith(Number) })
        .from(cars)
        .where(isNull(cars.deleted_at)),
      db
        .select({
          total: count(),
          pending: sql`count(*) filter (where ${bookings.status} = 'pending')`.mapWith(Number),
          approved: sql`count(*) filter (where ${bookings.status} = 'approved')`.mapWith(Number),
          completed: sql`count(*) filter (where ${bookings.status} = 'completed')`.mapWith(Number),
          cancelled: sql`count(*) filter (where ${bookings.status} in ('cancelled', 'rejected'))`.mapWith(Number),
          revenue: sql`coalesce(sum(${bookings.total_price}) filter (where ${bookings.status} = 'completed'), 0)`,
        })
        .from(bookings),
    ]);
    return { users: u, cars: c, bookings: b };
  },
};
