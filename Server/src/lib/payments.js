// Card payments through Stripe Checkout: the renter pays on Stripe's hosted page, so card details
// never touch this server. Payment state changes arrive by signed webhook, never from the browser.
// Without STRIPE_SECRET_KEY the gateway is disabled and only cash on pickup is offered.
import Stripe from "stripe";
import { env } from "../config/env.js";
import { toCents } from "./sql.js";

const stripe = env.STRIPE_SECRET_KEY
  ? new Stripe(env.STRIPE_SECRET_KEY, { maxNetworkRetries: 2, timeout: 15_000, appInfo: { name: "AutoInnovates" } })
  : null;

const CHECKOUT_MINUTES = 30; // Stripe's minimum session lifetime

export const gateway = {
  get enabled() {
    return !!stripe;
  },

  /** Creates a hosted checkout page for an approved booking. Returns { id, url }. */
  async createCheckout(booking) {
    const back = (result) => `${env.CLIENT_URL}/my-bookings?payment=${result}&booking=${booking.id}`;
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: env.CURRENCY,
            unit_amount: toCents(booking.total_price),
            product_data: {
              name: `${booking.brand} ${booking.model} rental`,
              description: `${booking.start_date} to ${booking.end_date} (${booking.days} day${booking.days === 1 ? "" : "s"})`,
            },
          },
        },
      ],
      customer_email: booking.renter_email,
      client_reference_id: String(booking.id),
      metadata: { booking_id: String(booking.id) },
      payment_intent_data: { metadata: { booking_id: String(booking.id) } },
      success_url: back("success"),
      cancel_url: back("cancelled"),
      expires_at: Math.floor(Date.now() / 1000) + CHECKOUT_MINUTES * 60,
    });
    return { id: session.id, url: session.url };
  },

  /** Closes an open checkout page so it can't be paid any more. No-op if it already finished. */
  async expireCheckout(sessionId) {
    if (!sessionId) return;
    try {
      await stripe.checkout.sessions.expire(sessionId);
    } catch (err) {
      if (err?.code !== "resource_missing" && !/not in an? .*open/i.test(err?.message ?? "")) throw err;
    }
  },

  /**
   * Full refund. Retrying with the same idempotency key (within Stripe's 24 h window) returns the
   * first refund instead of creating another; Stripe also refuses to refund more than was paid.
   */
  async refund(paymentIntentId, idempotencyKey) {
    await stripe.refunds.create({ payment_intent: paymentIntentId }, { idempotencyKey });
  },

  /** Verifies the Stripe-Signature header and parses the event. Throws if it doesn't verify. */
  constructEvent(rawBody, signature) {
    return stripe.webhooks.constructEvent(rawBody, signature, env.STRIPE_WEBHOOK_SECRET);
  },
};
