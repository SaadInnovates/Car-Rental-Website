# AutoInnovates — Car Rental Marketplace

Renters find and book cars listed by local hosts; hosts manage listings, availability and booking requests; admins moderate users, listings, bookings and support.

- **Client**: React 19 + Vite SPA → deployed on **Vercel**
- **API**: Node 22 + Express 5 + Drizzle ORM → deployed on **Render**
- **Database**: PostgreSQL on **Supabase**
- **Images**: **Cloudflare R2**
- **Optional**: Redis (cache + shared rate limits), Stripe Checkout (card payments), Sentry (error tracking)

How the code is organized and why: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## Run it locally

Prerequisites: Node 20.11+ and Docker (for Postgres).

```bash
# 1. Database (Postgres 17, same major version as Supabase)
docker run -d --name autoinn-pg -e POSTGRES_PASSWORD=devpass -e POSTGRES_DB=autoinnovates -p 54329:5432 postgres:17-alpine

# 2. API
cd Server
cp .env.example .env          # defaults work for local dev; set JWT_SECRET to a long random string
npm install
npm run db:migrate
ADMIN_PASSWORD='choose-a-strong-one' npm run db:seed:admin -- admin@example.com "Admin"
npm run dev                   # http://localhost:5000/api/v1/health · API reference: /api/v1/docs

# 3. Client (second terminal)
cd Client
npm install
npm run dev                   # http://localhost:5173 (forwards /api to the local API)
```

Optional locally: `docker run -d --name autoinn-redis -p 63799:6379 redis:7-alpine` and `REDIS_URL=redis://localhost:63799` in `Server/.env` to use Redis instead of the in-memory cache.

In development, emails (verification links, password resets) are **printed in the API console** instead of sent (`MAIL_DRIVER=log`), and uploaded images are stored in `Server/uploads/` (`STORAGE_DRIVER=local`).

### Tests

```bash
docker exec autoinn-pg psql -U postgres -c "create database autoinnovates_test"   # once
cd Server && npm test
```

The suite runs against a real Postgres: auth and sessions, permissions, double-booking races, cash and card payments (Stripe calls stubbed, webhooks signed locally), caching and invalidation, soft deletes, image processing, the maintenance job and the API reference. `TEST_REDIS_URL=redis://localhost:63799 npm test` runs the same suite against Redis. CI (`.github/workflows/ci.yml`) runs lint, both test modes and the client build on every push and PR.

### Changing the database

Edit `Server/src/db/schema.js`, then:

```bash
npm run db:generate -- --name=describe_the_change   # writes a SQL migration in Server/drizzle/
npm run db:migrate
```

Commit the generated SQL. Never edit a migration that has already been deployed.

## Deploy

Do these in order; each step needs a value from the previous one.

### 1. Supabase (database)
1. Create a project. Pick the region closest to your users, and use the same region for Render.
   Use the **Session pooler** (port 5432) below, not the transaction pooler: the maintenance job relies on session-level locks.
2. **Connect → Session pooler**: copy the URI. This is `DATABASE_URL`. (Render has no IPv6, and Supabase's direct connection is IPv6-only, so use the pooler.)
3. Optional, for full TLS verification: **Settings → Database → SSL** → download the CA certificate; its text is `DB_SSL_CA`.
4. Apply the schema from your machine: `DATABASE_URL='<pooler uri>' npm run db:migrate` in `Server/`.
5. Create the first admin the same way: `DATABASE_URL='<pooler uri>' ADMIN_PASSWORD='…' npm run db:seed:admin -- you@domain.com "Your Name"`.

### 2. Cloudflare R2 (images)
1. **R2 → Create bucket** `autoinnovates-images`.
2. Bucket **Settings → Public access**: connect a custom domain (recommended, cached by Cloudflare's CDN) or enable the `r2.dev` URL for testing. That URL is `R2_PUBLIC_URL`.
3. **R2 → Manage API tokens → Create**: *Object Read & Write*, scoped to this bucket. Note the Access Key ID, Secret and your Account ID.

### 3. Redis (optional now, required before a second API instance)
Create a free **Upstash** Redis database (or a Render Key Value instance in the same region) and copy its URL (`rediss://…` for Upstash). That is `REDIS_URL`. Without it, cache and rate limits live in one instance's memory, which is fine until you scale out.

### 4. Stripe (optional: card payments)
1. In the Stripe dashboard (test mode first), copy the **secret key**: `STRIPE_SECRET_KEY`.
2. **Developers → Webhooks → Add endpoint**: `https://<your-render-service>.onrender.com/api/v1/payments/stripe/webhook`, events `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired`. Copy its signing secret: `STRIPE_WEBHOOK_SECRET`.
3. Without these two, the site offers cash on pickup only.

### 5. Render (API)
1. **New → Blueprint** → select this repo. It reads [`render.yaml`](render.yaml).
2. Fill in the secret values it asks for: `DATABASE_URL`, `CLIENT_URL` (your Vercel URL, you can update it after step 6), SMTP settings, `SUPPORT_INBOX`, the R2 keys, and optionally `REDIS_URL`, the Stripe keys and `SENTRY_DSN`. `JWT_SECRET` is generated for you.
3. Deploy. Migrations run before each release (`preDeployCommand`, paid plans; on the free plan run `npm run db:migrate` yourself first); `GET /api/v1/health` must return `{"status":"ok"}`.

SMTP: any provider works (Resend, Postmark, Brevo, Gmail with an app password, …). Use a sender domain with SPF/DKIM set up or mail will land in spam.

### 6. Vercel (client)
1. In [`Client/vercel.json`](Client/vercel.json), set the `/api/:path*` rewrite's destination to your Render URL (it defaults to `https://autoinnovates-api.onrender.com`). Browsers call the API through this rewrite, on the site's own origin, which is what lets the session be a secure httpOnly cookie.
2. **Add New → Project** → import the repo, **Root Directory: `Client`**. Framework preset: Vite. No environment variables are needed (`VITE_SENTRY_DSN` is optional).
3. Deploy, then put the Vercel URL into Render's `CLIENT_URL`. Add any preview or custom domains to `CORS_ORIGINS`: writes from any other site are refused.

### Scaling notes
- The API is stateless: add Render instances freely once `REDIS_URL` is set (shared cache and rate limits). Keep `instances × DB_POOL_MAX` below the Supabase pooler's connection limit.
- Public car pages are cached in Redis and sent with CDN-friendly `Cache-Control` headers; see the Caching section of `docs/ARCHITECTURE.md`.
- Background housekeeping runs inside the API on one instance at a time (Postgres advisory lock); no cron service needed.
- Images are served by Cloudflare's CDN and never pass through the API.

## License

Not currently licensed.
