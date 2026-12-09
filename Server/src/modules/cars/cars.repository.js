import { and, asc, count, desc, eq, gte, ilike, inArray, lte, or, sql, getTableColumns } from "drizzle-orm";
import { db } from "../../db/client.js";
import { cars, carImages, carBlockedDates, bookings, reviews, users } from "../../db/schema.js";
import { contains } from "../../lib/sql.js";

/* Aggregates computed per car with correlated subqueries (indexed, no N+1, no GROUP BY fan-out). */
const ratingExpr = sql`coalesce((select round(avg(r.rating)::numeric, 1) from ${reviews} r where r.car_id = ${cars.id}), 0)`;
const aggregates = {
  rating: ratingExpr.mapWith(Number),
  review_count: sql`(select count(*) from ${reviews} r where r.car_id = ${cars.id})`.mapWith(Number),
  total_trips:
    sql`(select count(*) from ${bookings} b where b.car_id = ${cars.id} and b.status = 'completed')`.mapWith(Number),
  cover_key: sql`(select ci.storage_key from ${carImages} ci where ci.car_id = ${cars.id} order by ci.position, ci.id limit 1)`,
};

/** Car is free on [start, end]: no approved/completed booking and no blocked day in the range. */
export const freeBetween = (start, end) => sql`
  not exists (select 1 from ${bookings} b where b.car_id = ${cars.id}
              and b.status in ('approved', 'completed')
              and b.start_date <= ${end} and b.end_date >= ${start})
  and not exists (select 1 from ${carBlockedDates} d where d.car_id = ${cars.id}
              and d.date between ${start} and ${end})`;

function searchWhere(f) {
  return and(
    f.includeUnavailable ? undefined : eq(cars.is_available, true),
    f.hostId ? eq(cars.host_id, f.hostId) : undefined,
    f.city ? ilike(cars.city, contains(f.city)) : undefined,
    f.brands?.length ? or(...f.brands.map((b) => ilike(cars.brand, contains(b)))) : undefined,
    f.type ? ilike(cars.car_type, contains(f.type)) : undefined,
    f.minPrice != null ? gte(cars.price_per_day, String(f.minPrice)) : undefined,
    f.maxPrice != null ? lte(cars.price_per_day, String(f.maxPrice)) : undefined,
    f.startDate && f.endDate ? freeBetween(f.startDate, f.endDate) : undefined,
    f.search
      ? or(ilike(cars.brand, contains(f.search)), ilike(cars.model, contains(f.search)), ilike(cars.city, contains(f.search)))
      : undefined
  );
}

const ORDER = {
  newest: [desc(cars.created_at), desc(cars.id)],
  price_asc: [asc(cars.price_per_day), desc(cars.id)],
  price_desc: [desc(cars.price_per_day), desc(cars.id)],
  rating: [desc(ratingExpr), desc(cars.id)],
};

export const carsRepository = {
  async search(filters, { limit, offset }) {
    const where = searchWhere(filters);
    const [rows, [{ total }]] = await Promise.all([
      db
        .select({ ...getTableColumns(cars), ...aggregates })
        .from(cars)
        .where(where)
        .orderBy(...(ORDER[filters.sort] ?? ORDER.newest))
        .limit(limit)
        .offset(offset),
      db.select({ total: count() }).from(cars).where(where),
    ]);
    return { rows, total };
  },

  async findById(id, tx = db) {
    const [row] = await tx.select().from(cars).where(eq(cars.id, id));
    return row ?? null;
  },

  /** Car + aggregates + public host profile. */
  async findDetails(id) {
    const [row] = await db
      .select({
        ...getTableColumns(cars),
        ...aggregates,
        host_name: users.name,
        host_avatar_key: users.avatar_key,
        host_since: users.created_at,
      })
      .from(cars)
      .innerJoin(users, eq(users.id, cars.host_id))
      .where(eq(cars.id, id));
    return row ?? null;
  },

  async distinctFilters() {
    const col = (c) =>
      db
        .selectDistinct({ v: sql`trim(${c})` })
        .from(cars)
        .where(eq(cars.is_available, true))
        .orderBy(sql`trim(${c})`);
    const [cities, brands, types, [range]] = await Promise.all([
      col(cars.city),
      col(cars.brand),
      col(cars.car_type),
      db
        .select({ min: sql`min(${cars.price_per_day})`, max: sql`max(${cars.price_per_day})` })
        .from(cars)
        .where(eq(cars.is_available, true)),
    ]);
    const v = (rows) => rows.map((r) => r.v);
    return { cities: v(cities), brands: v(brands), types: v(types), price: { min: range.min, max: range.max } };
  },

  async create(values) {
    const [row] = await db.insert(cars).values(values).returning();
    return row;
  },

  async update(id, values) {
    const [row] = await db.update(cars).set(values).where(eq(cars.id, id)).returning();
    return row ?? null;
  },

  async remove(id) {
    await db.delete(cars).where(eq(cars.id, id));
  },

  /* ---- images ---- */

  async images(carId) {
    return db.select().from(carImages).where(eq(carImages.car_id, carId)).orderBy(asc(carImages.position), asc(carImages.id));
  },

  async imagesForCars(carIds) {
    if (!carIds.length) return [];
    return db.select().from(carImages).where(inArray(carImages.car_id, carIds));
  },

  async countImages(carId) {
    const [{ n }] = await db.select({ n: count() }).from(carImages).where(eq(carImages.car_id, carId));
    return n;
  },

  async addImage(carId, storageKey, position) {
    const [row] = await db.insert(carImages).values({ car_id: carId, storage_key: storageKey, position }).returning();
    return row;
  },

  async findImage(carId, imageId) {
    const [row] = await db
      .select()
      .from(carImages)
      .where(and(eq(carImages.id, imageId), eq(carImages.car_id, carId)));
    return row ?? null;
  },

  async removeImage(imageId) {
    await db.delete(carImages).where(eq(carImages.id, imageId));
  },

  /* ---- availability ---- */

  async blockedDates(carId, fromDate) {
    const rows = await db
      .select({ date: carBlockedDates.date })
      .from(carBlockedDates)
      .where(and(eq(carBlockedDates.car_id, carId), fromDate ? gte(carBlockedDates.date, fromDate) : undefined))
      .orderBy(asc(carBlockedDates.date));
    return rows.map((r) => r.date);
  },

  async bookedRanges(carId, fromDate) {
    return db
      .select({ start_date: bookings.start_date, end_date: bookings.end_date })
      .from(bookings)
      .where(
        and(
          eq(bookings.car_id, carId),
          inArray(bookings.status, ["approved", "completed"]),
          fromDate ? gte(bookings.end_date, fromDate) : undefined
        )
      )
      .orderBy(asc(bookings.start_date));
  },

  async blockRange(carId, start, end) {
    await db.execute(sql`
      insert into ${carBlockedDates} (car_id, date)
      select ${carId}, d::date from generate_series(${start}::date, ${end}::date, interval '1 day') d
      on conflict do nothing`);
  },

  async unblock(carId, date) {
    const rows = await db
      .delete(carBlockedDates)
      .where(and(eq(carBlockedDates.car_id, carId), eq(carBlockedDates.date, date)))
      .returning();
    return rows.length > 0;
  },

  async hasApprovedBookingBetween(carId, start, end, tx = db) {
    const [{ n }] = await tx
      .select({ n: count() })
      .from(bookings)
      .where(
        and(
          eq(bookings.car_id, carId),
          inArray(bookings.status, ["approved", "completed"]),
          lte(bookings.start_date, end),
          gte(bookings.end_date, start)
        )
      );
    return n > 0;
  },

  async hasBlockedDateBetween(carId, start, end, tx = db) {
    const [{ n }] = await tx
      .select({ n: count() })
      .from(carBlockedDates)
      .where(and(eq(carBlockedDates.car_id, carId), gte(carBlockedDates.date, start), lte(carBlockedDates.date, end)));
    return n > 0;
  },

  async countUpcomingApproved(carId) {
    const [{ n }] = await db
      .select({ n: count() })
      .from(bookings)
      .where(and(eq(bookings.car_id, carId), eq(bookings.status, "approved"), sql`${bookings.end_date} >= current_date`));
    return n;
  },
};
