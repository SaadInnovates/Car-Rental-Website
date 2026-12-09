import express, { Router } from "express";
import { env } from "../../config/env.js";
import { logger } from "../../lib/logger.js";
import { gateway } from "../../lib/payments.js";
import { bookingsService } from "../bookings/bookings.service.js";

// Mounted before express.json(): signature verification needs the exact raw bytes Stripe sent.
const router = Router();

router.post("/stripe/webhook", express.raw({ type: "application/json", limit: "1mb" }), async (req, res) => {
  if (!env.cardPayments) return res.status(404).json({ error: { code: "NOT_FOUND", message: "Card payments are not enabled" } });

  let event;
  try {
    event = gateway.constructEvent(req.body, req.get("stripe-signature") ?? "");
  } catch (err) {
    logger.warn({ err: err.message }, "rejected a Stripe webhook with a bad signature");
    return res.status(400).json({ error: { code: "INVALID_SIGNATURE", message: "Invalid signature" } });
  }

  try {
    await bookingsService.handleStripeEvent(event);
  } catch (err) {
    // A booking that no longer exists will never succeed: acknowledge so Stripe stops retrying.
    if (err.status === 404) {
      logger.warn({ eventId: event.id, type: event.type }, "Stripe event for an unknown booking ignored");
      return res.json({ received: true });
    }
    throw err; // 500 → Stripe retries with backoff
  }
  res.json({ received: true });
});

export default router;
