# AutoInnovates — Car Rental Marketplace

Renters find and book cars listed by local hosts; hosts manage listings, availability and booking requests; admins moderate users, listings, bookings and support.

- **Client**: React 19 + Vite SPA, and
- **API**: Node 22 + Express 5 + Drizzle ORM, both deployed as one **Vercel** project with two services (the API runs as a Vercel Function at `/api`)
- **Database**: PostgreSQL on **Supabase**
- **Images**: **Cloudinary**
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
1. Create a project in the region closest to your users. The API runs in the Vercel region named in `vercel.json` (`regions`, now `sin1` Singapore); keep the two close, since every query crosses that distance.
2. **Connect → Session pooler**: copy the URI. This is `DATABASE_URL`. (Supabase's direct connection is IPv6-only, so use the pooler. The transaction pooler on port 6543 also works.)
3. Optional, for full TLS verification: **Settings → Database → SSL** → download the CA certificate; its text is `DB_SSL_CA`.
4. Apply the schema from your machine: `DATABASE_URL='<pooler uri>' npm run db:migrate` in `Server/`.
5. Create the first admin the same way: `DATABASE_URL='<pooler uri>' ADMIN_PASSWORD='…' npm run db:seed:admin -- you@domain.com "Your Name"`.
6. Optional, for demos and screenshots: `DEMO_PASSWORD='…' node scripts/seed-demo.js --images <photo folder> --yes` in `Server/` adds hosts, renters, cars with photos, bookings in every state, reviews and support requests (all `@example.com`; `--reset` replaces them). Photo sources are listed in `scripts/demo-photo-credits.json`.

### 2. Cloudinary (images)
1. Sign up at cloudinary.com (the free plan needs no card).
2. **Settings → API Keys**: copy the **API environment variable** (`cloudinary://<api key>:<api secret>@<cloud name>`) with the real secret in place of the stars. That is `CLOUDINARY_URL`. Uploads go under the `autoinnovates/` folder.

### 3. Redis (optional now, required before a second API instance)
Create a free **Upstash** Redis database and copy its URL (`rediss://…` for Upstash). That is `REDIS_URL`. Without it, cache and rate limits live in one instance's memory, which is fine until you scale out.

### 4. Stripe (optional: card payments)
1. In the Stripe dashboard (test mode first), copy the **secret key**: `STRIPE_SECRET_KEY`.
2. **Developers → Webhooks → Add endpoint**: `https://<your-vercel-domain>/api/v1/payments/stripe/webhook`, events `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired`. Copy its signing secret: `STRIPE_WEBHOOK_SECRET`.
3. Without these two, the site offers cash on pickup only.

### 5. Vercel (site and API)
1. **Add New → Project** → import the repo. Keep **Root Directory** as the repository root: [`vercel.json`](vercel.json) defines two [Vercel Services](https://vercel.com/docs/services) (beta): `client` (the Vite site in `Client/`) and `api` (the Express app, entry [`Server/index.js`](Server/index.js)). `/api/*` goes to `api` and everything else to `client`, on the same domain, so the session is a first-party httpOnly cookie and there is no CORS. Migrations are not part of the build.
2. **Environment Variables** (Production), all from `Server/.env.example`:
   `NODE_ENV=production`, `DATABASE_URL`, `JWT_SECRET` (`openssl rand -hex 32`), `CLIENT_URL` (the site's URL, e.g. `https://autoinnovates.vercel.app`), `MAIL_DRIVER=smtp` with the SMTP settings, `MAIL_FROM`, `SUPPORT_INBOX`, `STORAGE_DRIVER=cloudinary`, `CLOUDINARY_URL`,
   `CRON_SECRET` (any random string of 16+ characters), `UPLOAD_MAX_MB=4` (Vercel accepts request bodies up to 4.5 MB), `DB_POOL_MAX=3`, `NODEJS_HELPERS=0`; optionally `REDIS_URL`, the Stripe keys and `SENTRY_DSN`.
3. Deploy. `GET /api/v1/health` must return `{"status":"ok"}`. Apply migrations from your machine (step 1) before deploying a release that adds one.
4. Housekeeping (expiring unanswered booking requests, purging used email tokens) runs once a day through the Vercel Cron Job in `vercel.json`, which calls `GET /api/v1/internal/maintenance` with `CRON_SECRET`. Hobby plans allow daily crons only.

SMTP: Vercel allows outbound SMTP on ports 465 and 587 (Gmail with an app password works). For your own sender domain, set up SPF/DKIM or mail will land in spam.

**Other hosts.** [`render.yaml`](render.yaml) still describes the API as a long-running Render service (`Server/src/server.js`, with the maintenance timer in-process). Render's free plan blocks outbound SMTP, so it needs a paid instance or an HTTP email API.

### Scaling notes
- The API is stateless: Vercel runs as many function instances as traffic needs. Set `REDIS_URL` so cache and rate limits are shared between them, and keep `DB_POOL_MAX` small so `instances × DB_POOL_MAX` stays below the Supabase pooler's connection limit.
- Public car pages are cached in Redis and sent with CDN-friendly `Cache-Control` headers; see the Caching section of `docs/ARCHITECTURE.md`.
- Background housekeeping runs once at a time (Postgres advisory lock): daily via Vercel Cron, or on a timer inside a long-running server.
- Images are served by Cloudinary's CDN and never pass through the API.

## License

Not currently licensed.
