// Loaded before the app (`node --import ./src/instrument.js src/server.js`) so Sentry can hook into
// http/express/pg. Does nothing (and loads nothing) unless SENTRY_DSN is set.
import { env } from "./config/env.js";
import { setErrorReporter } from "./lib/monitoring.js";

if (env.SENTRY_DSN) {
  const Sentry = await import("@sentry/node");
  Sentry.init({
    dsn: env.SENTRY_DSN,
    environment: env.NODE_ENV,
    release: env.RELEASE,
    tracesSampleRate: env.SENTRY_TRACES_SAMPLE_RATE,
    sendDefaultPii: false, // don't attach IP addresses, cookies or user details
    beforeSend(event) {
      if (event.request?.headers) {
        delete event.request.headers.authorization;
        delete event.request.headers.cookie;
      }
      return event;
    },
  });
  setErrorReporter((err) => Sentry.captureException(err));
}
