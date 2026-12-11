import Stripe from "stripe";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { pool } from "../src/db/client.js";
import { gateway } from "../src/lib/payments.js";
import { runMaintenance } from "../src/jobs/maintenance.js";
import { sentMail } from "../src/lib/mailer.js";
import { act, api, book, createCar, day, signUp } from "./helpers.js";

async function setup() {
  const host = await signUp("Host", { role: "host" });
  const ali = await signUp("Ali");
  const car = await createCar(host, { price_per_day: 49.99 });
  return { host, ali, car };
}

describe("maintenance job", () => {
  it("expires requests the host never answered and tells the renter", async () => {
    const { host, ali, car } = await setup();
    const fresh = (await book(ali, car, day(2), day(3)).expect(201)).body.data;
    const { rows } = await pool.query(
      `insert into bookings (user_id, car_id, start_date, end_date, days, price_per_day, total_price)
       values ($1, $2, $3, $4, 2, 49.99, 99.98) returning id`,
      [ali.user.id, car.id, day(-2), day(-1)]
    );
    const stale = { id: rows[0].id };
    await api().get("/api/v1/host/dashboard").set("Authorization", host.auth).expect(200); // cache it

    expect(await runMaintenance()).toMatchObject({ expiredRequests: 1 });
    const status = async (id) => (await pool.query("select status from bookings where id = $1", [id])).rows[0].status;
    expect(await status(stale.id)).toBe("expired");
    expect(await status(fresh.id)).toBe("pending");
    await new Promise((r) => setTimeout(r, 20));
    expect(sentMail.find((m) => m.to === ali.email && /expired/i.test(m.subject))).toBeDefined();
    expect((await act(host, stale, "approve").expect(409)).body.error.code).toBe("INVALID_BOOKING_STATE");
    // the trips page's "Expired" tab filters by it
    const mine = await api().get("/api/v1/me/bookings?status=expired").set("Authorization", ali.auth).expect(200);
    expect(mine.body.data.map((b) => b.id)).toEqual([stale.id]);
    const dash = await api().get("/api/v1/host/dashboard").set("Authorization", host.auth).expect(200);
    expect(dash.body.data.stats.pending_requests).toBe(1);
  });

  it("purges used and long-expired email tokens", async () => {
    const u = await signUp("Tok");
    await pool.query(
      `insert into auth_tokens (user_id, purpose, token_hash, expires_at) values ($1, 'reset_password', 'old', now() - interval '3 days')`,
      [u.user.id]
    );
    const before = (await pool.query("select count(*)::int n from auth_tokens")).rows[0].n;
    const { purgedTokens } = await runMaintenance();
    expect(purgedTokens).toBeGreaterThanOrEqual(1);
    expect((await pool.query("select count(*)::int n from auth_tokens")).rows[0].n).toBe(before - purgedTokens);
  });

  it("runs on one instance at a time", async () => {
    const other = await pool.connect();
    try {
      await other.query("select pg_advisory_lock(727001)");
      expect(await runMaintenance()).toEqual({ skipped: true });
    } finally {
      await other.query("select pg_advisory_unlock(727001)");
      other.release();
    }
  });
});

describe("card payments (Stripe Checkout)", () => {
  const stripe = new Stripe("sk_test_autoinnovates_dummy");
  let sessions = 0;

  beforeEach(() => {
    sessions = 0;
    vi.spyOn(gateway, "createCheckout").mockImplementation(async () => {
      sessions += 1;
      return { id: `cs_test_${sessions}`, url: `https://checkout.stripe.test/cs_test_${sessions}` };
    });
    vi.spyOn(gateway, "expireCheckout").mockResolvedValue();
    vi.spyOn(gateway, "refund").mockResolvedValue();
  });
  afterEach(() => vi.restoreAllMocks());

  const webhook = (type, session, { secret = "whsec_autoinnovates_test_secret" } = {}) => {
    const payload = JSON.stringify({ id: `evt_${Math.random()}`, object: "event", type, data: { object: session } });
    return api()
      .post("/api/v1/payments/stripe/webhook")
      .set("Content-Type", "application/json")
      .set("Stripe-Signature", stripe.webhooks.generateTestHeaderString({ payload, secret }))
      .send(payload);
  };
  const completed = (bookingId, n = 1) =>
    webhook("checkout.session.completed", {
      id: `cs_test_${n}`,
      object: "checkout.session",
      payment_status: "paid",
      payment_intent: `pi_test_${n}`,
      metadata: { booking_id: String(bookingId) },
    });
  const payCard = (who, b) => api().post(`/api/v1/bookings/${b.id}/payments`).set("Authorization", who.auth).send({ method: "card" });
  const paymentRow = async (b) => (await pool.query("select * from payments where booking_id = $1", [b.id])).rows[0];

  async function approvedBooking() {
    const ctx = await setup();
    const b = (await book(ctx.ali, ctx.car, day(3), day(4)).expect(201)).body.data;
    await act(ctx.host, b, "approve").expect(200);
    return { ...ctx, b };
  }

  it("charges through Checkout, records payment only from the signed webhook, and refunds on cancel", async () => {
    const { ali, b } = await approvedBooking();
    const res = await payCard(ali, b).expect(201);
    expect(res.body.data.checkout_url).toBe("https://checkout.stripe.test/cs_test_1");
    expect(gateway.createCheckout).toHaveBeenCalledWith(expect.objectContaining({ id: b.id, total_price: "99.98" }));
    expect(await paymentRow(b)).toMatchObject({ method: "card", status: "pending", provider_ref: "cs_test_1" });

    await completed(b.id).expect(200);
    await completed(b.id).expect(200); // Stripe retries: applying it twice changes nothing
    expect(await paymentRow(b)).toMatchObject({ status: "paid", provider_payment_id: "pi_test_1" });
    expect(gateway.refund).not.toHaveBeenCalled();
    expect((await payCard(ali, b).expect(409)).body.error.code).toBe("ALREADY_PAID");

    await api().post(`/api/v1/bookings/${b.id}/cancel`).set("Authorization", ali.auth).expect(200);
    expect(gateway.refund).toHaveBeenCalledWith("pi_test_1", `refund-booking-${b.id}`);
    expect(await paymentRow(b)).toMatchObject({ status: "refunded" });
  });

  it("refunds automatically if the checkout completes after the booking was cancelled", async () => {
    const { ali, b } = await approvedBooking();
    await payCard(ali, b).expect(201);
    await api().post(`/api/v1/bookings/${b.id}/cancel`).set("Authorization", ali.auth).expect(200);
    expect(gateway.expireCheckout).toHaveBeenCalledWith("cs_test_1");
    expect((await paymentRow(b)).status).toBe("failed");

    await completed(b.id).expect(200);
    expect(gateway.refund).toHaveBeenCalledWith("pi_test_1", "refund-session-cs_test_1");
    expect((await paymentRow(b)).status).toBe("refunded");
  });

  it("lets the renter retry after an abandoned checkout or switch to cash", async () => {
    const { ali, b } = await approvedBooking();
    await payCard(ali, b).expect(201);
    await webhook("checkout.session.expired", { id: "cs_test_1", object: "checkout.session", metadata: { booking_id: String(b.id) } }).expect(200);
    expect((await paymentRow(b)).status).toBe("failed");

    await payCard(ali, b).expect(201);
    expect((await paymentRow(b)).provider_ref).toBe("cs_test_2");

    await api().post(`/api/v1/bookings/${b.id}/payments`).set("Authorization", ali.auth).send({ method: "cash_on_pickup" }).expect(201);
    expect(gateway.expireCheckout).toHaveBeenCalledWith("cs_test_2");
    expect(await paymentRow(b)).toMatchObject({ method: "cash_on_pickup", status: "pending", provider_ref: null });

    // a late payment for the replaced card attempt is refunded, not double-charged
    await completed(b.id, 2).expect(200);
    expect(gateway.refund).toHaveBeenCalledWith("pi_test_2", "refund-session-cs_test_2");
    expect(await paymentRow(b)).toMatchObject({ method: "cash_on_pickup", status: "pending" });
  });

  it("records an unfinished card checkout as cash when the host completes the trip", async () => {
    const ctx = await setup();
    const b = (await book(ctx.ali, ctx.car, day(0), day(1)).expect(201)).body.data;
    await act(ctx.host, b, "approve").expect(200);
    await payCard(ctx.ali, b).expect(201);
    await act(ctx.host, b, "complete").expect(200);
    expect(gateway.expireCheckout).toHaveBeenCalledWith("cs_test_1");
    expect(await paymentRow(b)).toMatchObject({ method: "cash_on_pickup", status: "paid" });
  });

  it("rejects webhooks with a bad signature and ignores unknown bookings", async () => {
    const { b } = await approvedBooking();
    const forged = await webhook(
      "checkout.session.completed",
      { id: "cs_x", payment_status: "paid", metadata: { booking_id: String(b.id) } },
      { secret: "whsec_not_ours" }
    ).expect(400);
    expect(forged.body.error.code).toBe("INVALID_SIGNATURE");
    await completed(999999).expect(200);
    expect(gateway.refund).not.toHaveBeenCalled();
  });
});

describe("maintenance endpoint (Vercel Cron)", () => {
  const path = "/api/v1/internal/maintenance";

  it("refuses calls without the cron secret", async () => {
    await api().get(path).expect(401);
    await api().get(path).set("Authorization", "Bearer wrong-secret").expect(401);
    await api().get(path).set("Authorization", "test-cron-secret-0123456789").expect(401); // no "Bearer "
  });

  it("runs the housekeeping when Vercel Cron calls it", async () => {
    const res = await api().get(path).set("Authorization", "Bearer test-cron-secret-0123456789").expect(200);
    expect(res.body.data).toEqual({ expiredRequests: expect.any(Number), purgedTokens: expect.any(Number) });
  });

  it("skips the run while another one holds the lock", async () => {
    const other = await pool.connect();
    try {
      await other.query("select pg_advisory_lock(727001)");
      const res = await api().get(path).set("Authorization", "Bearer test-cron-secret-0123456789").expect(200);
      expect(res.body.data).toEqual({ skipped: true });
    } finally {
      await other.query("select pg_advisory_unlock(727001)");
      other.release();
    }
  });
});
