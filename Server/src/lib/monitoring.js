// Error reporting hook. src/instrument.js plugs Sentry in when SENTRY_DSN is set; otherwise this is a
// no-op and the (slow to load) SDK is never imported.
let reporter = null;

export function setErrorReporter(fn) {
  reporter = fn;
}

export function reportError(err) {
  reporter?.(err);
}
