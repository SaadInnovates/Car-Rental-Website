// Periodic housekeeping. On a long-running server (local, Render) it runs inside the API process
// on a timer; on Vercel a daily Cron Job calls GET /api/v1/internal/maintenance instead. A Postgres
// advisory lock makes sure only one run happens at a time, however many instances are up.
import { pool } from "../db/client.js";
import { env } from "../config/env.js";
import { logger } from "../lib/logger.js";
import { bookingsService } from "../modules/bookings/bookings.service.js";
import { authRepository } from "../modules/auth/auth.repository.js";

const LOCK_ID = 727_001; // any constant; identifies this job's advisory lock

/** Runs every task once. Returns what it did, or { skipped: true } if another instance is running it. */
export async function runMaintenance() {
  // A transaction-scoped lock: it is released by COMMIT on the same connection, so it also works
  // behind a connection pooler in transaction mode (where separate lock/unlock statements could
  // land on different database connections).
  const client = await pool.connect();
  try {
    await client.query("begin");
    const { rows } = await client.query("select pg_try_advisory_xact_lock($1) as locked", [LOCK_ID]);
    if (!rows[0].locked) {
      await client.query("rollback");
      return { skipped: true };
    }
    try {
      const expiredRequests = await bookingsService.expireStaleRequests();
      const purgedTokens = await authRepository.purgeStale();
      return { expiredRequests, purgedTokens };
    } finally {
      await client.query("commit");
    }
  } catch (err) {
    await client.query("rollback").catch(() => {});
    throw err;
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
