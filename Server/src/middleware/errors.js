import { AppError, PG, pgCode, pgConstraint } from "../lib/errors.js";

export function notFoundHandler(req, res) {
  res.status(404).json({ error: { code: "ROUTE_NOT_FOUND", message: `No route for ${req.method} ${req.path}` } });
}

// Constraint violations that can reach here despite service checks (races) map to friendly errors.
const CONSTRAINT_ERRORS = {
  bookings_no_overlap: [409, "BOOKING_CONFLICT", "The car is already booked for some of these dates"],
  users_email_key: [409, "EMAIL_TAKEN", "An account with this email already exists"],
  reviews_user_car_key: [409, "ALREADY_REVIEWED", "You have already reviewed this car"],
  payments_booking_key: [409, "ALREADY_PAID", "This booking already has a payment"],
};

// Express recognizes error handlers by their 4-argument signature, so _next must stay.
export function errorHandler(err, req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.status).json({
      error: { code: err.code, message: err.message, ...(err.details && { details: err.details }) },
    });
  }

  if (err?.type === "entity.parse.failed") {
    return res.status(400).json({ error: { code: "INVALID_JSON", message: "Request body is not valid JSON" } });
  }
  if (err?.type === "entity.too.large") {
    return res.status(413).json({ error: { code: "PAYLOAD_TOO_LARGE", message: "Request body is too large" } });
  }

  const code = pgCode(err);
  const mapped = CONSTRAINT_ERRORS[pgConstraint(err)];
  if (mapped && [PG.UNIQUE_VIOLATION, PG.EXCLUSION_VIOLATION].includes(code)) {
    const [status, errCode, message] = mapped;
    return res.status(status).json({ error: { code: errCode, message } });
  }

  if ([PG.SERIALIZATION_FAILURE, PG.DEADLOCK_DETECTED].includes(code)) {
    req.log?.warn({ err }, "transaction conflict");
    return res
      .status(409)
      .json({ error: { code: "CONCURRENT_UPDATE", message: "Someone else changed this at the same time. Please try again." } });
  }

  req.log?.error({ err }, "unhandled error");
  res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Something went wrong. Please try again." } });
}
