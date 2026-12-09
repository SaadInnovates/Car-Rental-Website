// Periodic housekeeping, run inside the API process. A Postgres advisory lock makes sure only one
// instance runs it at a time, however many instances are up, so no separate cron service is needed.
import { pool } from "../db/client.js";
import { env } from "../config/env.js";
import { logger } from "../lib/logger.js";
import { bookingsService } from "../modules/bookings/bookings.service.js";
import { authRepository } from "../modules/auth/auth.repository.js";

const LOCK_ID = 727_001; // any constant; identifies this job's advisory lock

/** Runs every task once. Returns what it did, or { skipped: true } if another instance is running it. */
export async function runMaintenance() {
  const client = await pool.connect();
  try {
    const { rows } = await client.query("select pg_try_advisory_lock($1) as locked", [LOCK_ID]);
    if (!rows[0].locked) return { skipped: true };
    try {
      const expiredRequests = await bookingsService.expireStaleRequests();
      const purgedTokens = await authRepository.purgeStale();
      return { expiredRequests, purgedTokens };
    } finally {
      await client.query("select pg_advisory_unlock($1)", [LOCK_ID]);
    }
  } finally {
    client.release();
  }
}

/** Starts the schedule (first run shortly after boot). Returns a function that stops it. */
export function startJobs() {
  if (!env.JOBS_ENABLED) return () => {};
  const run = async () => {
    try {
      const result = await runMaintenance();
      if (!result.skipped && (result.expiredRequests || result.purgedTokens)) logger.info(result, "maintenance done");
    } catch (err) {
      logger.error({ err }, "maintenance failed");
    }
  };
  const first = setTimeout(run, 10_000);
  const every = setInterval(run, env.JOBS_INTERVAL_MINUTES * 60_000);
  first.unref();
  every.unref();
  return () => {
    clearTimeout(first);
    clearInterval(every);
  };
}
