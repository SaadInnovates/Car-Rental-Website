// Vercel entry point: the whole Express API runs as one Vercel Function. vercel.json rewrites
// /api/* here, and Express still sees the original path (/api/v1/...).
// On a long-running host (local dev, Render) Server/src/server.js is used instead: it listens on a
// port and runs the maintenance timer, which here is replaced by a daily Vercel Cron Job.
import "../Server/src/instrument.js"; // Sentry, only when SENTRY_DSN is set
import { createApp } from "../Server/src/app.js";

export default createApp();
