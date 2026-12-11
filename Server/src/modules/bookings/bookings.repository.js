import { and, count, desc, eq, gte, inArray, lt, lte, ne, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "../../db/client.js";
import { qualified } from "../../lib/sql.js";
import { bookings, cars, carImages, payments, users } from "../../db/schema.js";

const host = alias(users, "host");

/** Booking with the car, renter, host and payment info every booking view needs. */
const listColumns = {
  id: bookings.id,
  user_id: bookings.user_id,
  car_id: bookings.car_id,
  start_date: bookings.start_date,
  end_date: bookings.end_date,
  days: bookings.days,
  price_per_day: bookings.price_per_day,
  total_price: bookings.total_price,
  status: bookings.status,
  created_at: bookings.created_at,
  updated_at: bookings.updated_at,
  brand: cars.brand,
  model: cars.model,
  year: cars.year,
  car_type: cars.car_type,
  city: cars.city,
  host_id: cars.host_id,
  host_name: host.name,
  renter_name: users.name,
  renter_email: users.email,
  payment_method: payments.method,
  payment_status: payments.status,
  paid_at: payments.paid_at,
  cover_key: sql`(select coalesce(ci.thumb_key, ci.storage_key) from ${carImages} ci where ci.car_id = ${qualified(bookings.car_id)} order by ci.position, ci.id limit 1)`,
};

const baseQuery = (tx, columns = listColumns) =>
  tx
    .select(columns)
    .from(bookings)
    .innerJoin(cars, eq(cars.id, bookings.car_id))
    .innerJoin(users, eq(users.id, bookings.user_id))
    .innerJoin(host, eq(host.id, cars.host_id))
    .leftJoin(payments, eq(payments.booking_id, bookings.id));

export const bookingsRepository = {
  async list({ userId, hostId, status }, { limit, offset }) {
    const where = and(
      userId ? eq(bookings.user_id, userId) : undefined,
      hostId ? eq(cars.host_id, hostId) : undefined,
      status ? eq(bookings.status, status) : undefined
    );
    const [rows, [{ total }]] = await Promise.all([
      baseQuery(db).where(where).orderBy(desc(bookings.created_at), desc(bookings.id)).limit(limit).offset(offset),
      db
        .select({ total: count() })
        .from(bookings)
        .innerJoin(cars, eq(cars.id, bookings.car_id))
        .where(where),
    ]);
    return { rows, total };
  },

  async findDetailed(id, tx = db) {
    const [row] = await baseQuery(tx).where(eq(bookings.id, id));
    return row ?? null;
  },

  async findCarId(id, tx = db) {
    const [row] = await tx.select({ car_id: bookings.car_id }).from(bookings).where(eq(bookings.id, id));
    return row?.car_id ?? null;
  },

  /** Serializes state changes per car: everything that changes a car's bookings locks the car first. */
  async lockCar(carId, tx) {
    await tx.select({ id: cars.id }).from(cars).where(eq(cars.id, carId)).for("update");
  },

  /** Locks the booking row for the rest of the transaction; returns it with the car's host_id. */
  async lockForUpdate(id, tx) {
    const [row] = await tx
      .select({ ...listColumns, cover_key: sql`null` })
      .from(bookings)
      .innerJoin(cars, eq(cars.id, bookings.car_id))
      .innerJoin(users, eq(users.id, bookings.user_id))
      .innerJoin(host, eq(host.id, cars.host_id))
      .leftJoin(payments, eq(payments.booking_id, bookings.id))
      .where(eq(bookings.id, id))
      .for("update", { of: bookings });
    return row ?? null;
  },

  async create(values, tx = db) {
    const [row] = await tx.insert(bookings).values(values).returning();
    return row;
  },

  async setStatus(id, status, tx = db) {
    const [row] = await tx.update(bookings).set({ status }).where(eq(bookings.id, id)).returning();
    return row;
  },

  /** Rejects other pending requests for the same car that overlap [start, end]. Returns them. */
  async rejectOverlappingPending({ carId, exceptId, start, end }, tx) {
    return tx
      .update(bookings)
      .set({ status: "rejected" })
      .where(
        and(
          eq(bookings.car_id, carId),
          eq(bookings.status, "pending"),
          ne(bookings.id, exceptId),
          lte(bookings.start_date, end),
          gte(bookings.end_date, start)
        )
      )
      .returning({ id: bookings.id, user_id: bookings.user_id });
  },

  async userHasOverlappingRequest({ userId, carId, start, end }) {
    const [{ n }] = await db
      .select({ n: count() })
      .from(bookings)
      .where(
        and(
          eq(bookings.user_id, userId),
          eq(bookings.car_id, carId),
          inArray(bookings.status, ["pending", "approved"]),
          lte(bookings.start_date, end),
          gte(bookings.end_date, start)
        )
      );
    return n > 0;
  },

  /* ---- payments ---- */

  async findPayment(bookingId, tx = db) {
    const [row] = await tx.select().from(payments).where(eq(payments.booking_id, bookingId));
    return row ?? null;
  },

  async findPaymentByProviderRef(ref, tx = db) {
    const [row] = await tx.select().from(payments).where(eq(payments.provider_ref, ref));
    return row ?? null;
  },

  /** One payment row per booking: creates it, or replaces an unpaid attempt (e.g. switching method). */
  async upsertPayment(bookingId, values, tx = db) {
    const [row] = await tx
      .insert(payments)
      .values({ booking_id: bookingId, ...values })
      .onConflictDoUpdate({ target: payments.booking_id, set: values })
      .returning();
    return row;
  },

  async updatePayment(bookingId, values, tx = db) {
    const [row] = await tx.update(payments).set(values).where(eq(payments.booking_id, bookingId)).returning();
    return row ?? null;
  },

  /* ---- maintenance ---- */

  /** Pending requests whose start date has passed can no longer be approved: mark them expired. */
  async expireStalePending(today, tx = db) {
    return tx
      .update(bookings)
      .set({ status: "expired" })
      .where(and(eq(bookings.status, "pending"), lt(bookings.start_date, today)))
      .returning({ id: bookings.id });
  },

  async findManyDetailed(ids, tx = db) {
    if (!ids.length) return [];
    return baseQuery(tx).where(inArray(bookings.id, ids));
  },

  /* ---- host stats ---- */

  async hostStats(hostId) {
    const [stats] = await db
      .select({
        total_bookings: count(),
        pending_requests: sql`count(*) filter (where ${bookings.status} = 'pending')`.mapWith(Number),
        upcoming_trips: sql`count(*) filter (where ${bookings.status} = 'approved' and ${bookings.end_date} >= current_date)`.mapWith(Number),
        completed_trips: sql`count(*) filter (where ${bookings.status} = 'completed')`.mapWith(Number),
        lifetime_earnings: sql`coalesce(sum(${bookings.total_price}) filter (where ${bookings.status} = 'completed'), 0)`,
      })
      .from(bookings)
      .innerJoin(cars, eq(cars.id, bookings.car_id))
      .where(eq(cars.host_id, hostId));
    return stats;
  },

  async hostMonthlyEarnings(hostId, months = 12) {
    return db
      .select({
        month: sql`to_char(date_trunc('month', ${bookings.end_date}), 'YYYY-MM')`.as("month"),
        total: sql`sum(${bookings.total_price})`.as("total"),
        trips: count().as("trips"),
      })
      .from(bookings)
      .innerJoin(cars, eq(cars.id, bookings.car_id))
      .where(
        and(
          eq(cars.host_id, hostId),
          eq(bookings.status, "completed"),
          sql`${bookings.end_date} >= date_trunc('month', current_date) - make_interval(months => ${months - 1})`
        )
      )
      .groupBy(sql`1`)
      .orderBy(sql`1`);
  },
};
