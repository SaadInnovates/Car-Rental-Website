// Errors the API is allowed to show to clients. Anything else becomes a generic 500.
export class AppError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.name = "AppError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const badRequest = (message, code = "BAD_REQUEST", details) => new AppError(400, code, message, details);
export const unauthorized = (message = "Authentication required", code = "UNAUTHORIZED") =>
  new AppError(401, code, message);
export const forbidden = (message = "You don't have permission to do this", code = "FORBIDDEN") =>
  new AppError(403, code, message);
export const notFound = (what = "Resource", code = "NOT_FOUND") => new AppError(404, code, `${what} not found`);
export const conflict = (message, code = "CONFLICT") => new AppError(409, code, message);

// Postgres error codes we translate into client errors.
export const PG = {
  UNIQUE_VIOLATION: "23505",
  FOREIGN_KEY_VIOLATION: "23503",
  CHECK_VIOLATION: "23514",
  EXCLUSION_VIOLATION: "23P01",
  SERIALIZATION_FAILURE: "40001",
  DEADLOCK_DETECTED: "40P01",
};

// Drizzle wraps driver errors; the pg error is on .cause.
export const pgCode = (err) => err?.code ?? err?.cause?.code;
export const pgConstraint = (err) => err?.constraint ?? err?.cause?.constraint;
