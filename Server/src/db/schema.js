// Single source of truth for the database. Change this file, then `npm run db:generate`.
// Column keys are snake_case on purpose: the API's JSON is snake_case, so rows serialize as-is.
import { sql } from "drizzle-orm";
import {
  pgTable,
  pgEnum,
  integer,
  smallint,
  varchar,
  text,
  boolean,
  numeric,
  date,
  jsonb,
  timestamp,
  index,
  uniqueIndex,
  primaryKey,
  check,
} from "drizzle-orm/pg-core";

const id = () => integer().primaryKey().generatedAlwaysAsIdentity();
const createdAt = () => timestamp({ withTimezone: true }).notNull().defaultNow();
const updatedAt = () =>
  timestamp({ withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());
const money = () => numeric({ precision: 10, scale: 2 });

/* ---------------- enums ---------------- */

export const userRole = pgEnum("user_role", ["user", "host", "admin"]);
export const authTokenPurpose = pgEnum("auth_token_purpose", ["verify_email", "reset_password"]);
export const bookingStatus = pgEnum("booking_status", ["pending", "approved", "rejected", "cancelled", "completed", "expired"]);
export const paymentMethod = pgEnum("payment_method", ["cash_on_pickup", "card"]);
export const paymentStatus = pgEnum("payment_status", ["pending", "paid", "refunded", "failed"]);
export const ticketStatus = pgEnum("ticket_status", ["open", "in_progress", "closed"]);

/* ---------------- users & auth ---------------- */

export const users = pgTable(
  "users",
  {
    id: id(),
    name: varchar({ length: 100 }).notNull(),
    email: varchar({ length: 255 }).notNull(), // stored lower-cased by the service
    password_hash: text().notNull(),
    role: userRole().notNull().default("user"),
    is_verified: boolean().notNull().default(false),
    phone: varchar({ length: 30 }),
    avatar_key: text(), // storage object key, turned into a URL by lib/storage
    token_version: integer().notNull().default(0), // bump to revoke all issued JWTs
    // Accounts are never hard-deleted (bookings and payments must keep their history): deleting
    // sets this, anonymises personal fields and revokes every session.
    deleted_at: timestamp({ withTimezone: true }),
    created_at: createdAt(),
    updated_at: updatedAt(),
  },
  (t) => [uniqueIndex("users_email_key").on(t.email), index("users_role_idx").on(t.role)]
);

export const authTokens = pgTable(
  "auth_tokens",
  {
    id: id(),
    user_id: integer()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    purpose: authTokenPurpose().notNull(),
    token_hash: text().notNull(), // sha256 of the emailed token; the raw token is never stored
    expires_at: timestamp({ withTimezone: true }).notNull(),
    used_at: timestamp({ withTimezone: true }),
    created_at: createdAt(),
  },
  (t) => [uniqueIndex("auth_tokens_hash_key").on(t.token_hash), index("auth_tokens_user_idx").on(t.user_id, t.purpose)]
);

/* ---------------- cars ---------------- */

export const cars = pgTable(
  "cars",
  {
    id: id(),
    host_id: integer()
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    brand: varchar({ length: 60 }).notNull(),
    model: varchar({ length: 60 }).notNull(),
    year: smallint().notNull(),
    car_type: varchar({ length: 40 }).notNull(),
    city: varchar({ length: 80 }).notNull(),
    price_per_day: money().notNull(),
    description: text(),
    seats: smallint(),
    transmission: varchar({ length: 20 }),
    fuel_type: varchar({ length: 20 }),
    features_json: jsonb().notNull().default({}),
    is_available: boolean().notNull().default(true),
    deleted_at: timestamp({ withTimezone: true }), // soft delete: past bookings still point here
    created_at: createdAt(),
    updated_at: updatedAt(),
  },
  (t) => [
    index("cars_host_idx").on(t.host_id),
    index("cars_city_idx").on(sql`lower(${t.city})`),
    index("cars_brand_idx").on(sql`lower(${t.brand})`),
    index("cars_type_idx").on(sql`lower(${t.car_type})`),
    index("cars_price_idx").on(t.price_per_day),
    check("cars_price_positive", sql`${t.price_per_day} > 0`),
    check("cars_year_range", sql`${t.year} BETWEEN 1950 AND 2100`),
    check("cars_seats_positive", sql`${t.seats} IS NULL OR ${t.seats} > 0`),
  ]
);

export const carImages = pgTable(
  "car_images",
  {
    id: id(),
    car_id: integer()
      .notNull()
      .references(() => cars.id, { onDelete: "cascade" }),
    storage_key: text().notNull(), // full-size image (max 1600 px on the long side, WebP)
    thumb_key: text(), // 480×360 crop for cards and lists; null for images uploaded before resizing existed
    position: smallint().notNull().default(0),
    created_at: createdAt(),
  },
  (t) => [index("car_images_car_idx").on(t.car_id, t.position)]
);

// Days a host has taken the car off the market (not bookings).
export const carBlockedDates = pgTable(
  "car_blocked_dates",
  {
    car_id: integer()
      .notNull()
      .references(() => cars.id, { onDelete: "cascade" }),
    date: date({ mode: "string" }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.car_id, t.date] })]
);

/* ---------------- bookings & payments ---------------- */

export const bookings = pgTable(
  "bookings",
  {
    id: id(),
    user_id: integer()
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }), // financial records are never cascaded away
    car_id: integer()
      .notNull()
      .references(() => cars.id, { onDelete: "restrict" }),
    start_date: date({ mode: "string" }).notNull(),
    end_date: date({ mode: "string" }).notNull(),
    days: integer().notNull(),
    price_per_day: money().notNull(), // snapshot at request time
    total_price: money().notNull(),
    status: bookingStatus().notNull().default("pending"),
    created_at: createdAt(),
    updated_at: updatedAt(),
  },
  (t) => [
    index("bookings_user_idx").on(t.user_id, t.created_at),
    index("bookings_car_idx").on(t.car_id, t.start_date),
    index("bookings_status_idx").on(t.status),
    check("bookings_dates_order", sql`${t.end_date} >= ${t.start_date}`),
    check("bookings_days_positive", sql`${t.days} > 0`),
    // Overlap protection for approved/completed bookings is an EXCLUDE constraint,
    // which Drizzle can't express: see drizzle/0001_booking_overlap.sql.
  ]
);

export const payments = pgTable(
  "payments",
  {
    id: id(),
    booking_id: integer()
      .notNull()
      .references(() => bookings.id, { onDelete: "cascade" }),
    amount: money().notNull(),
    method: paymentMethod().notNull(),
    status: paymentStatus().notNull().default("pending"),
    provider_ref: text(), // Stripe Checkout Session id
    provider_payment_id: text(), // Stripe PaymentIntent id, needed for refunds
    paid_at: timestamp({ withTimezone: true }),
    refunded_at: timestamp({ withTimezone: true }),
    created_at: createdAt(),
  },
  (t) => [uniqueIndex("payments_booking_key").on(t.booking_id), uniqueIndex("payments_provider_ref_key").on(t.provider_ref)]
);

/* ---------------- reviews ---------------- */

export const reviews = pgTable(
  "reviews",
  {
    id: id(),
    user_id: integer()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    car_id: integer()
      .notNull()
      .references(() => cars.id, { onDelete: "cascade" }),
    rating: smallint().notNull(),
    comment: text(),
    created_at: createdAt(),
    updated_at: updatedAt(),
  },
  (t) => [
    uniqueIndex("reviews_user_car_key").on(t.user_id, t.car_id),
    index("reviews_car_idx").on(t.car_id, t.created_at),
    check("reviews_rating_range", sql`${t.rating} BETWEEN 1 AND 5`),
  ]
);

/* ---------------- support ---------------- */

export const supportTickets = pgTable(
  "support_tickets",
  {
    id: id(),
    user_id: integer()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    subject: varchar({ length: 200 }).notNull(),
    message: text().notNull(),
    status: ticketStatus().notNull().default("open"),
    created_at: createdAt(),
    updated_at: updatedAt(),
  },
  (t) => [index("tickets_user_idx").on(t.user_id, t.created_at), index("tickets_status_idx").on(t.status, t.created_at)]
);

export const ticketReplies = pgTable(
  "ticket_replies",
  {
    id: id(),
    ticket_id: integer()
      .notNull()
      .references(() => supportTickets.id, { onDelete: "cascade" }),
    author_id: integer().references(() => users.id, { onDelete: "set null" }),
    is_staff: boolean().notNull().default(false),
    message: text().notNull(),
    created_at: createdAt(),
  },
  (t) => [index("ticket_replies_ticket_idx").on(t.ticket_id, t.created_at)]
);
