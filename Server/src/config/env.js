// The only module that reads process.env. Everything else imports `env` from here.
import "dotenv/config";
import { z } from "zod";

const bool = z
  .enum(["true", "false", "1", "0"])
  .transform((v) => v === "true" || v === "1");

const csv = z
  .string()
  .transform((s) => s.split(",").map((x) => x.trim()).filter(Boolean));

const schema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().positive().default(5000),
    LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),
    TRUST_PROXY: z.coerce.number().int().min(0).default(1),

    DATABASE_URL: z.url(),
    DB_SSL: bool.optional(),
    DB_SSL_CA: z.string().optional(), // PEM text of Supabase's CA; enables full cert verification
    DB_POOL_MAX: z.coerce.number().int().positive().default(10),

    JWT_SECRET: z.string().min(32, "JWT_SECRET must be at least 32 characters"),
    JWT_EXPIRES_IN: z.string().default("7d"), // session length; active sessions are renewed daily (lib/session.js)

    CLIENT_URL: z.url(),
    CORS_ORIGINS: csv.optional(),

    MAIL_DRIVER: z.enum(["smtp", "log"]).default("log"),
    SMTP_HOST: z.string().optional(),
    SMTP_PORT: z.coerce.number().int().positive().default(587),
    SMTP_SECURE: bool.default(false),
    SMTP_USER: z.string().optional(),
    SMTP_PASS: z.string().optional(),
    MAIL_FROM: z.string().default("AutoInnovates <no-reply@autoinnovates.local>"),
    SUPPORT_INBOX: z.email().optional(),

    STORAGE_DRIVER: z.enum(["r2", "local"]).default("local"),
    R2_ACCOUNT_ID: z.string().optional(),
    R2_ACCESS_KEY_ID: z.string().optional(),
    R2_SECRET_ACCESS_KEY: z.string().optional(),
    R2_BUCKET: z.string().optional(),
    R2_PUBLIC_URL: z.url().optional(), // e.g. https://images.example.com or https://pub-xxxx.r2.dev
    LOCAL_UPLOAD_DIR: z.string().default("uploads"),
    PUBLIC_API_URL: z.url().optional(), // used to build local-storage URLs in dev
    UPLOAD_MAX_MB: z.coerce.number().positive().max(25).default(10),

    // Shared cache + rate-limit store. Without it both live in process memory (fine for one instance).
    REDIS_URL: z.string().regex(/^rediss?:\/\//, "must start with redis:// or rediss://").optional(),

    // Session cookie. The client must reach the API on the same site (Vercel rewrite or a shared domain).
    COOKIE_SECURE: bool.optional(),
    COOKIE_DOMAIN: z.string().optional(),

    // Card payments (Stripe Checkout). Leave both unset to offer cash on pickup only.
    STRIPE_SECRET_KEY: z.string().startsWith("sk_").optional(),
    STRIPE_WEBHOOK_SECRET: z.string().startsWith("whsec_").optional(),
    CURRENCY: z.string().length(3).toLowerCase().default("usd"),

    // Error tracking.
    SENTRY_DSN: z.url().optional(),
    SENTRY_TRACES_SAMPLE_RATE: z.coerce.number().min(0).max(1).default(0),
    RELEASE: z.string().optional(), // e.g. the git commit; Render sets RENDER_GIT_COMMIT

    // Background maintenance (expire stale requests, purge used tokens).
    JOBS_ENABLED: bool.default(true),
    JOBS_INTERVAL_MINUTES: z.coerce.number().int().min(1).max(1440).default(15),
  })
  .superRefine((e, ctx) => {
    const need = (keys, why) =>
      keys
        .filter((k) => !e[k])
        .forEach((k) => ctx.addIssue({ code: "custom", path: [k], message: `required when ${why}` }));

    if (e.MAIL_DRIVER === "smtp") need(["SMTP_HOST", "SMTP_USER", "SMTP_PASS"], "MAIL_DRIVER=smtp");
    if (e.STORAGE_DRIVER === "r2")
      need(["R2_ACCOUNT_ID", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY", "R2_BUCKET", "R2_PUBLIC_URL"], "STORAGE_DRIVER=r2");
    if (!!e.STRIPE_SECRET_KEY !== !!e.STRIPE_WEBHOOK_SECRET) {
      ctx.addIssue({ code: "custom", path: ["STRIPE_WEBHOOK_SECRET"], message: "set STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET together" });
    }
    if (e.NODE_ENV === "production") {
      if (e.MAIL_DRIVER !== "smtp") ctx.addIssue({ code: "custom", path: ["MAIL_DRIVER"], message: "must be smtp in production" });
      if (e.STORAGE_DRIVER !== "r2") ctx.addIssue({ code: "custom", path: ["STORAGE_DRIVER"], message: "must be r2 in production (Render disk is not persistent)" });
    }
  });

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  const lines = parsed.error.issues.map((i) => `  - ${i.path.join(".")}: ${i.message}`);
  // Logger depends on env, so plain stderr here.
  console.error(`Invalid environment configuration:\n${lines.join("\n")}`);
  process.exit(1);
}

const e = parsed.data;

export const env = Object.freeze({
  ...e,
  isProd: e.NODE_ENV === "production",
  isTest: e.NODE_ENV === "test",
  // SSL defaults on for anything that isn't a local database.
  DB_SSL: e.DB_SSL ?? !/@(localhost|127\.0\.0\.1)(:|\/)/.test(e.DATABASE_URL),
  CORS_ORIGINS: e.CORS_ORIGINS ?? [e.CLIENT_URL],
  PUBLIC_API_URL: e.PUBLIC_API_URL ?? `http://localhost:${e.PORT}`,
  COOKIE_SECURE: e.COOKIE_SECURE ?? e.NODE_ENV === "production",
  RELEASE: e.RELEASE ?? process.env.RENDER_GIT_COMMIT,
  cardPayments: !!e.STRIPE_SECRET_KEY,
});
