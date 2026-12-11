<div align="center">

# AutoInnovates

**Rent the car next door.**

A peer-to-peer car rental marketplace. People rent cars from owners in their own city, and owners earn from cars that would otherwise sit parked.

[**Live site**](https://autoinnovates.vercel.app) · [Product video](#product-video) · [Features](#what-it-does) · [Run it locally](#run-it-locally) · [Architecture](docs/ARCHITECTURE.md)

![React 19](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)
![Vite 7](https://img.shields.io/badge/Vite-7-646cff?logo=vite&logoColor=white)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4-38bdf8?logo=tailwindcss&logoColor=white)
![Node 22](https://img.shields.io/badge/Node-22-5fa04e?logo=nodedotjs&logoColor=white)
![Express 5](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Supabase-336791?logo=postgresql&logoColor=white)
![Deployed on Vercel](https://img.shields.io/badge/Deployed_on-Vercel-000000?logo=vercel&logoColor=white)

<img src="docs/media/demo-teaser.gif" alt="Opening of the AutoInnovates product video: a city at sunrise and the line Rent the car next door" width="720">

</div>

## Product video

<table>
  <tr>
    <td width="68%" align="center">
      <a href="docs/media/demo-90s.mp4?raw=true"><img src="docs/media/demo-90s-poster.jpg" alt="Play the 90-second AutoInnovates product video"></a>
      <br><sub><b>90-second walkthrough</b> (16:9): finding a car, booking, hosting and the admin side</sub>
    </td>
    <td width="32%" align="center">
      <a href="docs/media/demo-30s-vertical.mp4?raw=true"><img src="docs/media/demo-30s-poster.jpg" alt="Play the 30-second phone cut of the product video" width="220"></a>
      <br><sub><b>30-second phone cut</b> (9:16)</sub>
    </td>
  </tr>
</table>

Click a poster to play the video. Everything shown in the video and on this page is the live site running on demo data: the people, cars, trips and reviews are made up.

## What it does

Most cars stand still for most of the day. AutoInnovates lets their owners list them, and lets people nearby rent them by the day, with the owner approving every booking. Three kinds of accounts share one site.

### For renters

![The home page: a full-screen film of a city at sunrise with the headline Rent the car next door](docs/media/home.jpg)

- **Search by city and dates.** Only cars that are free on those days show up. Narrow it down by type, brand or price range, search by name, and sort by price, rating or newest.
- **See the car properly first.** Every listing has real photos, the owner's name, the full feature list and reviews from people who finished a trip in it.
- **Request to book.** Pick the days and send a request. Nothing is charged until the host says yes.
- **Pay by card or in cash at pickup.** Card payments go through Stripe Checkout; cash bookings are marked paid by the host when the keys change hands.
- **Keep track of every trip.** Tabs for requested, upcoming, completed, cancelled, declined and expired trips, with an invoice for each one.
- **Review the car** after a completed trip, and open a support request any time.

<table>
  <tr>
    <td><img src="docs/media/browse-cars.jpg" alt="Browse cars page with search, type chips, filters and a grid of cars"></td>
    <td><img src="docs/media/car-page.jpg" alt="Car page with photos, host, price per day and the date picker"></td>
  </tr>
  <tr>
    <td align="center"><sub>Browse and search</sub></td>
    <td align="center"><sub>Car page with dates chosen</sub></td>
  </tr>
  <tr>
    <td colspan="2"><img src="docs/media/trips.jpg" alt="Your trips page with status tabs and trip cards"></td>
  </tr>
  <tr>
    <td colspan="2" align="center"><sub>Your trips, grouped by status</sub></td>
  </tr>
</table>

### For hosts

- **List a car in minutes**: photos, specs, features, city and a daily price.
- **Approve every renter yourself.** Requests come with the dates and the total. Approving one declines any other request for the same days, so a car is never double-booked.
- **Block the days you need the car**, or pause the listing altogether.
- **See what the car earns**: totals up front and a month-by-month chart for the last year.

<table>
  <tr>
    <td><img src="docs/media/host-dashboard.jpg" alt="Hosting dashboard with requests waiting, upcoming and completed trips, total earned and Approve and Decline buttons"></td>
    <td><img src="docs/media/host-block-dates.jpg" alt="Block dates calendar for a Mercedes-Benz C 200"></td>
  </tr>
  <tr>
    <td align="center"><sub>Requests and stats</sub></td>
    <td align="center"><sub>Blocking dates</sub></td>
  </tr>
  <tr>
    <td colspan="2" align="center"><img src="docs/media/host-earnings.jpg" alt="Bar chart of a host's earnings by month over the last 12 months" width="720"></td>
  </tr>
  <tr>
    <td colspan="2" align="center"><sub>Earnings by month</sub></td>
  </tr>
</table>

### For admins

- **One overview of the platform**: people, cars, bookings and revenue, with bookings broken down by status and people by role.
- **Moderate everything**: change a person's role or remove their account, pause or edit any listing, cancel bookings, and filter bookings by every status.
- **Answer support requests** in a threaded conversation; the renter or host gets an email for each reply.
- **Export** totals and the latest users and bookings as CSV.

![Admin overview with totals for people, cars, bookings and revenue, plus bookings by status and people by role](docs/media/admin-overview.jpg)

<table>
  <tr>
    <td><img src="docs/media/admin-bookings.jpg" alt="Admin bookings table with status filters"></td>
    <td><img src="docs/media/admin-support.jpg" alt="Admin answering a support request"></td>
  </tr>
  <tr>
    <td align="center"><sub>Every booking, filterable by status</sub></td>
    <td align="center"><sub>Answering a support request</sub></td>
  </tr>
</table>

### On a phone

Every page is built for small screens first: a slide-out menu, a sticky price bar on the car page, and dashboards that stack into one column.

![The home page, a car page and the hosting dashboard on a phone](docs/media/mobile.jpg)

## Under the hood

| | |
|---|---|
| **Site** | React 19 single-page app, built with Vite 7 and styled with Tailwind CSS 4 |
| **API** | Node 22 and Express 5, REST under `/api/v1`, request validation with Zod, an OpenAPI reference at `/api/v1/docs` |
| **Database** | PostgreSQL on Supabase, schema and migrations with Drizzle ORM |
| **Images** | Uploaded through the API, resized, and served from Cloudinary's CDN |
| **Payments** | Stripe Checkout with signed webhooks, or cash at pickup |
| **Email** | Verification, password reset, booking and support emails over SMTP |
| **Hosting** | One Vercel project with two services: the site, and the API as a Vercel Function, on the same domain |
| **Optional** | Redis for a shared cache and rate limits, Sentry for error tracking |

A few things worth knowing:

- **No double bookings.** Overlapping bookings are rejected inside the database, so two renters who request the same days at the same moment can't both get the car.
- **Sessions in httpOnly cookies.** The site and the API share one domain, so the session cookie is first-party and there is no CORS to configure.
- **Housekeeping on a schedule.** A daily Vercel Cron Job expires requests a host never answered and clears used email tokens.
- **Tested against a real database.** 60 API tests run on Postgres, covering sign-in and sessions, permissions, booking races, cash and card payments, caching, image processing and the scheduled jobs. CI runs lint, the tests and the site build on every push.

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
