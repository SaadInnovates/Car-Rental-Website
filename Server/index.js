// Vercel entry point (the "api" service in the root vercel.json): the whole Express API runs as one
// Vercel Function. Vercel routes /api/* here with the original path, so routes stay /api/v1/...
// On a long-running host (local dev, Render) src/server.js is used instead: it listens on a port and
// runs the maintenance timer, which on Vercel is replaced by a daily Cron Job.
import "express"; // Vercel's Express detection looks for a file that imports express
import "./src/instrument.js"; // Sentry, only when SENTRY_DSN is set
import { createApp } from "./src/app.js";

export default createApp();
