import { db } from "../../db/client.js";
import { env } from "../../config/env.js";
import { badRequest, conflict, forbidden, notFound } from "../../lib/errors.js";
import { storage } from "../../lib/storage.js";
import { pageMeta, toOffset } from "../../lib/pagination.js";
import { daysBetween, multiplyMoney, todayIso } from "../../lib/sql.js";
import { escapeHtml, sendMailInBackground } from "../../lib/mailer.js";
import { logger } from "../../lib/logger.js";
import { cache, tags } from "../../lib/cache.js";
import { gateway } from "../../lib/payments.js";
import { carsRepository } from "../cars/cars.repository.js";
import { carChanged } from "../cars/cars.service.js";
import { usersRepository } from "../users/users.repository.js";
import { bookingsRepository as repo } from "./bookings.repository.js";

const MAX_RENTAL_DAYS = 60;
const MAX_DAYS_AHEAD = 365;

const serialize = ({ cover_key, ...b }) => ({ ...b, image_url: storage.publicUrl(cover_key) });

const page = async (filter, { page, limit }) => {
  const { rows, total } = await repo.list(filter, { limit, offset: toOffset({ page, limit }) });
  return { data: rows.map(serialize), meta: pageMeta({ page, limit }, total) };
};

function notify(to, subject, lines, path) {
  const link = `${env.CLIENT_URL}${path}`;
  sendMailInBackground({
    to,
    subject,
    html: `<p>${lines.map(escapeHtml).join("</p><p>")}</p><p><a href="${escapeHtml(link)}">Open AutoInnovates</a></p>`,
    text: `${lines.join("\n")}\n\n${link}`,
  });
}

const label = (b) => `${b.brand} ${b.model}, ${b.start_date} → ${b.end_date}`;

/**
 * Cache invalidation after a booking changes. The host's dashboard always changes; the car's
 * public availability, trip count and search results change only when an approved trip appears,
 * disappears or completes.
 */
async function bookingChanged(b, { affectsCar = false } = {}) {
  await cache.invalidate(tags.host(b.host_id));
  if (affectsCar) await carChanged(b.car_id);
}

/** On cancellation: money collected is refunded, an unfinished payment is voided. */
async function settlePaymentOnCancel(bookingId, tx) {
  const p = await repo.findPayment(bookingId, tx);
  if (p?.status === "paid") {
    if (p.method === "card") await gateway.refund(p.provider_payment_id, `refund-booking-${bookingId}`);
    await repo.updatePayment(bookingId, { status: "refunded", refunded_at: new Date() }, tx);
  } else if (p?.status === "pending") {
    if (p.method === "card") await gateway.expireCheckout(p.provider_ref);
    await repo.updatePayment(bookingId, { status: "failed" }, tx);
  }
}

/** Viewer must be the renter, the car's host, or an admin. */
function assertCanView(booking, actor) {
  if (actor.role === "admin" || booking.user_id === actor.id || booking.host_id === actor.id) return;
  throw notFound("Booking"); // don't reveal that the id exists
}

/**
 * Runs fn(booking, tx) with the car row, then the booking row, locked. Always locking the car
 * first serializes concurrent changes to one car's bookings (no deadlocks between approvals).
 */
async function withLockedBooking(id, fn) {
  return db.transaction(async (tx) => {
    const carId = await repo.findCarId(id, tx);
    if (!carId) throw notFound("Booking");
    await repo.lockCar(carId, tx);
    const booking = await repo.lockForUpdate(id, tx);
    if (!booking) throw notFound("Booking");
    return fn(booking, tx);
  });
}

const requireStatus = (booking, allowed, action) => {
  if (!allowed.includes(booking.status)) {
    throw conflict(`A ${booking.status} booking can't be ${action}`, "INVALID_BOOKING_STATE");
  }
};

export const bookingsService = {
  /* ---------- renter ---------- */

  async request(actor, { car_id, start_date, end_date }) {
    const today = todayIso();
    if (start_date < today) throw badRequest("The start date can't be in the past");
    if (end_date < start_date) throw badRequest("The end date must be on or after the start date");
    const days = daysBetween(start_date, end_date);
    if (days > MAX_RENTAL_DAYS) throw badRequest(`Bookings can be at most ${MAX_RENTAL_DAYS} days`);
    if (daysBetween(today, start_date) > MAX_DAYS_AHEAD) throw badRequest("You can book at most a year ahead");

    const car = await carsRepository.findById(car_id);
    if (!car) throw notFound("Car");
    if (car.host_id === actor.id) throw forbidden("You can't book your own car", "OWN_CAR");
    if (!car.is_available) throw conflict("This car isn't accepting bookings right now", "CAR_UNAVAILABLE");

    const [booked, blocked, duplicate] = await Promise.all([
      carsRepository.hasApprovedBookingBetween(car_id, start_date, end_date),
      carsRepository.hasBlockedDateBetween(car_id, start_date, end_date),
      repo.userHasOverlappingRequest({ userId: actor.id, carId: car_id, start: start_date, end: end_date }),
    ]);
    if (booked || blocked) throw conflict("The car isn't available on some of these dates", "BOOKING_CONFLICT");
    if (duplicate) throw conflict("You already have a request for this car on these dates", "DUPLICATE_REQUEST");

    const booking = await repo.create({
      user_id: actor.id,
      car_id,
      start_date,
      end_date,
      days,
      price_per_day: car.price_per_day,
      total_price: multiplyMoney(car.price_per_day, days),
    });

    await cache.invalidate(tags.host(car.host_id));
    const hostUser = await usersRepository.findById(car.host_id);
    if (hostUser) {
      notify(
        hostUser.email,
        `New booking request for your ${car.brand} ${car.model}`,
        [`${actor.name} wants to rent your ${car.brand} ${car.model} from ${start_date} to ${end_date}.`],
        "/host/dashboard"
      );
    }
    return booking;
  },

  listMine: (userId, query) => page({ userId, status: query.status }, query),

  async get(id, actor) {
    const booking = await repo.findDetailed(id);
    if (!booking) throw notFound("Booking");
    assertCanView(booking, actor);
    return serialize(booking);
  },

  /** Renter cancels before the trip starts. Admins can cancel any active booking. */
  async cancel(id, actor) {
    const isAdmin = actor.role === "admin";
    const booking = await withLockedBooking(id, async (b, tx) => {
      if (!isAdmin && b.user_id !== actor.id) throw notFound("Booking");
      requireStatus(b, ["pending", "approved"], "cancelled");
      if (!isAdmin && b.start_date <= todayIso()) {
        throw conflict("A trip that has started can't be cancelled. Contact support.", "TRIP_STARTED");
      }
      await settlePaymentOnCancel(b.id, tx);
      return { ...b, ...(await repo.setStatus(b.id, "cancelled", tx)), was: b.status };
    });
    await bookingChanged(booking, { affectsCar: booking.was === "approved" });
    const { was: _was, ...result } = booking;
    return result;
  },

  /* ---------- host ---------- */

  listForHost: (hostId, query) => page({ hostId, status: query.status }, query),

  /**
   * Approve a pending request. The exclusion constraint guarantees no two approved bookings
   * overlap even if two approvals race; overlapping pending requests are auto-rejected.
   */
  async approve(id, actor) {
    const { booking, rejected } = await withLockedBooking(id, async (b, tx) => {
      if (b.host_id !== actor.id) throw notFound("Booking");
      requireStatus(b, ["pending"], "approved");
      if (b.start_date < todayIso()) throw conflict("This request's start date has passed", "BOOKING_EXPIRED");
      if (await carsRepository.hasBlockedDateBetween(b.car_id, b.start_date, b.end_date, tx)) {
        throw conflict("You've blocked some of these dates. Unblock them first.", "BOOKING_CONFLICT");
      }
      const booking = await repo.setStatus(b.id, "approved", tx);
      const rejected = await repo.rejectOverlappingPending(
        { carId: b.car_id, exceptId: b.id, start: b.start_date, end: b.end_date },
        tx
      );
      return { booking: { ...b, ...booking }, rejected };
    });
    await bookingChanged(booking, { affectsCar: true });

    notify(booking.renter_email, "Your booking was approved", [`Your booking is confirmed: ${label(booking)}.`], `/my-bookings`);
    for (const r of rejected) {
      const u = await usersRepository.findById(r.user_id);
      if (u) notify(u.email, "Your booking request was declined", [`The car is no longer available for your dates: ${label(booking)}.`], "/cars");
    }
    return booking;
  },

  async reject(id, actor) {
    const booking = await withLockedBooking(id, async (b, tx) => {
      if (b.host_id !== actor.id) throw notFound("Booking");
      requireStatus(b, ["pending"], "rejected");
      return { ...b, ...(await repo.setStatus(b.id, "rejected", tx)) };
    });
    await bookingChanged(booking);
    notify(booking.renter_email, "Your booking request was declined", [`The host declined: ${label(booking)}.`], "/cars");
    return booking;
  },

  /**
   * Trip finished. Anything not already paid by card was collected in cash at pickup, so the
   * payment is recorded as paid cash (an abandoned card checkout is closed first).
   */
  async complete(id, actor) {
    const booking = await withLockedBooking(id, async (b, tx) => {
      if (b.host_id !== actor.id) throw notFound("Booking");
      requireStatus(b, ["approved"], "completed");
      if (b.start_date > todayIso()) throw conflict("A trip can be completed once it has started", "TRIP_NOT_STARTED");
      const p = await repo.findPayment(b.id, tx);
      if (p?.status !== "paid") {
        if (p?.method === "card") await gateway.expireCheckout(p.provider_ref);
        await repo.upsertPayment(
          b.id,
          { amount: b.total_price, method: "cash_on_pickup", status: "paid", paid_at: new Date(), provider_ref: null },
          tx
        );
      }
      return { ...b, ...(await repo.setStatus(b.id, "completed", tx)) };
    });
    await bookingChanged(booking, { affectsCar: true });
    return booking;
  },

  hostDashboard(hostId) {
    return cache.wrap(
      `host:${hostId}:dashboard`,
      120,
      async () => {
        const [stats, monthly] = await Promise.all([repo.hostStats(hostId), repo.hostMonthlyEarnings(hostId)]);
        return { stats, monthly_earnings: monthly };
      },
      { tags: [tags.host(hostId)] }
    );
  },

  /* ---------- admin ---------- */

  listAll: (query) => page({ status: query.status }, query),

  /* ---------- payments ---------- */

  /**
   * Renter chooses how to pay an approved booking.
   * - cash_on_pickup: recorded as pending, settled when the host completes the trip.
   * - card: returns a Stripe Checkout URL; the payment becomes paid when Stripe's webhook says so.
   * Switching method, or starting a new card checkout, is allowed until something is paid.
   */
  async pay(id, actor, { method }) {
    if (method === "card" && !gateway.enabled) {
      throw badRequest("Card payments aren't available yet", "PAYMENT_METHOD_UNAVAILABLE");
    }
    return withLockedBooking(id, async (b, tx) => {
      if (b.user_id !== actor.id) throw notFound("Booking");
      requireStatus(b, ["approved"], "paid for");
      const existing = await repo.findPayment(b.id, tx);
      if (existing?.status === "paid") throw conflict("This booking is already paid", "ALREADY_PAID");
      if (existing?.status === "pending" && existing.method === "cash_on_pickup" && method === "cash_on_pickup") {
        throw conflict("You've already chosen to pay at pickup", "ALREADY_PAID");
      }
      if (existing?.status === "pending" && existing.method === "card") await gateway.expireCheckout(existing.provider_ref);

      const base = { amount: b.total_price, method, status: "pending", provider_payment_id: null, paid_at: null };
      if (method === "cash_on_pickup") {
        return { payment: await repo.upsertPayment(b.id, { ...base, provider_ref: null }, tx) };
      }
      const session = await gateway.createCheckout(b);
      const payment = await repo.upsertPayment(b.id, { ...base, provider_ref: session.id }, tx);
      return { payment, checkout_url: session.url };
    });
  },

  /**
   * Applies a verified Stripe webhook event. Idempotent: Stripe retries deliveries, and events can
   * arrive out of order. Money captured for a booking that is no longer payable (cancelled while the
   * checkout page was open, or replaced by another attempt) is refunded automatically.
   */
  async handleStripeEvent(event) {
    const session = event.data.object;
    const bookingId = Number(session.metadata?.booking_id ?? session.client_reference_id);
    if (!bookingId) return;

    if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
      if (session.payment_status !== "paid") return; // delayed methods: wait for async_payment_succeeded
      const outcome = await withLockedBooking(bookingId, async (b, tx) => {
        const p = await repo.findPayment(b.id, tx);
        if (p?.provider_ref === session.id && p.status === "paid") return { b, result: "duplicate" };
        if (b.status === "approved" && p?.provider_ref === session.id && p.status === "pending") {
          await repo.updatePayment(b.id, { status: "paid", paid_at: new Date(), provider_payment_id: session.payment_intent }, tx);
          return { b, result: "paid" };
        }
        await gateway.refund(session.payment_intent, `refund-session-${session.id}`);
        if (p?.provider_ref === session.id) {
          await repo.updatePayment(b.id, { status: "refunded", provider_payment_id: session.payment_intent, refunded_at: new Date() }, tx);
        }
        return { b, result: "refunded" };
      });
      if (outcome.result === "paid") {
        await bookingChanged(outcome.b);
        notify(outcome.b.renter_email, "Payment received", [`We've received your card payment for ${label(outcome.b)}.`], "/my-bookings");
      } else if (outcome.result === "refunded") {
        logger.warn({ bookingId, session: session.id }, "card payment for a booking that is no longer payable was refunded");
        notify(outcome.b.renter_email, "Your payment was refunded", [`Your booking was no longer active, so we refunded your payment for ${label(outcome.b)}.`], "/my-bookings");
      }
      return;
    }

    if (event.type === "checkout.session.expired" || event.type === "checkout.session.async_payment_failed") {
      await withLockedBooking(bookingId, async (b, tx) => {
        const p = await repo.findPayment(b.id, tx);
        if (p?.provider_ref === session.id && p.status === "pending") await repo.updatePayment(b.id, { status: "failed" }, tx);
      });
    }
  },

  /* ---------- maintenance ---------- */

  /** Expires pending requests whose start date has passed and tells the renters. Returns the count. */
  async expireStaleRequests() {
    const expired = await repo.expireStalePending(todayIso());
    if (!expired.length) return 0;
    const detailed = await repo.findManyDetailed(expired.map((e) => e.id));
    for (const b of detailed) {
      await bookingChanged(b);
      notify(b.renter_email, "Your booking request expired", [`The host didn't respond before your trip date: ${label(b)}.`], "/cars");
    }
    return expired.length;
  },

  /** Data for the PDF invoice (renter, host or admin). */
  async invoice(id, actor) {
    const booking = await this.get(id, actor);
    if (!["approved", "completed"].includes(booking.status)) {
      throw conflict("Invoices are available once a booking is approved", "INVOICE_UNAVAILABLE");
    }
    return booking;
  },
};
