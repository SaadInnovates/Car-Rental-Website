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
    },
  },
});
