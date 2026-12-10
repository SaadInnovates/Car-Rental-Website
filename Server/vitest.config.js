import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    globalSetup: ["./test/global-setup.js"],
    setupFiles: ["./test/setup.js"],
    fileParallelism: false, // tests share one database
    testTimeout: 20_000,
    hookTimeout: 60_000,
    env: {
      NODE_ENV: "test",
      DATABASE_URL: process.env.TEST_DATABASE_URL ?? "postgres://postgres:devpass@localhost:54329/autoinnovates_test",
      JWT_SECRET: "test-secret-that-is-definitely-longer-than-32-chars",
      CLIENT_URL: "http://localhost:5173",
      MAIL_DRIVER: "log",
      STORAGE_DRIVER: "local",
      LOCAL_UPLOAD_DIR: ".test-uploads",
      SUPPORT_INBOX: "support@test.local",
      JOBS_ENABLED: "false", // tests call runMaintenance() directly
      CRON_SECRET: "test-cron-secret-0123456789", // enables GET /api/v1/internal/maintenance
      // Test-mode Stripe: nothing here reaches Stripe. Tests stub the gateway's network calls and
      // sign webhook payloads locally with this secret.
      STRIPE_SECRET_KEY: "sk_test_autoinnovates_dummy",
      STRIPE_WEBHOOK_SECRET: "whsec_autoinnovates_test_secret",
      // Set TEST_REDIS_URL to run the whole suite against Redis instead of the in-memory cache.
      ...(process.env.TEST_REDIS_URL ? { REDIS_URL: process.env.TEST_REDIS_URL } : {}),
    },
  },
});
