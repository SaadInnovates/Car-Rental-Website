import { env } from "./config/env.js"; // first: validates configuration before anything else loads
import { createApp } from "./app.js";
import { logger } from "./lib/logger.js";
import { closeDb, pingDb } from "./db/client.js";

try {
  await pingDb();
} catch (err) {
  logger.fatal({ err }, "cannot reach the database");
  process.exit(1);
}

const server = createApp().listen(env.PORT, () => {
  logger.info(`API listening on :${env.PORT} (${env.NODE_ENV}, storage=${env.STORAGE_DRIVER}, mail=${env.MAIL_DRIVER})`);
});
// Longer than Render's load balancer idle timeout, so it closes connections first.
server.keepAliveTimeout = 65_000;
server.headersTimeout = 66_000;

// Render sends SIGTERM on deploy/scale-down: finish in-flight requests, then close the pool.
let shuttingDown = false;
async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info(`${signal} received, shutting down`);
  const force = setTimeout(() => process.exit(1), 25_000).unref();
  server.close(async () => {
    await closeDb().catch(() => {});
    clearTimeout(force);
    process.exit(0);
  });
}
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
process.on("unhandledRejection", (err) => logger.error({ err }, "unhandled rejection"));
