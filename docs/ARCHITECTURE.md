# AutoInnovates — Architecture

Car rental marketplace: renters book cars listed by hosts; admins moderate.

## Deployment

| Piece | Runs on | Notes |
|---|---|---|
| Client (React + Vite SPA) | **Vercel** service `client` | Static build from `Client/`. The root `vercel.json` (Vercel Services, beta) sends `/api/*` to the `api` service and everything else to `client`, which falls back to `index.html` for app routes. |
| Server (Express API) | **Vercel** service `api` (a Vercel Function, same project) | `Server/index.js` exports the Express app; the API is same-origin, so the session cookie is first-party and there is no CORS. Stateless: no local files, sessions are signed cookies, shared state lives in Postgres/Redis, so instances scale with traffic. Background mail is kept alive with `waitUntil`. Health check `GET /api/v1/health`. `Server/src/server.js` (listen + in-process timer) is for local development and long-running hosts such as Render (`render.yaml`). |
| Cache + rate limits | **Redis** (optional) | Upstash via `REDIS_URL`. Without it, both live in each function instance's memory, so limits are per instance. |
| Card payments | **Stripe Checkout** (optional) | Hosted payment page; state changes arrive by signed webhook. Without keys, cash on pickup only. |
| Error tracking | **Sentry** (optional) | Server and browser, enabled by `SENTRY_DSN` / `VITE_SENTRY_DSN`. |
| Database (Postgres) | **Supabase** | Server connects through the Supavisor **pooler** (Supabase direct connections are IPv6-only). SSL on. |
| Images | **Cloudinary** | Uploaded by the server (already resized to WebP), served from Cloudinary's CDN at `res.cloudinary.com`. The DB stores the object key; `lib/storage` turns it into a URL. Chosen over Cloudflare R2 because its free plan needs no card. |
| Email | SMTP (nodemailer) | Any SMTP provider (Gmail with an app password today); credentials from env. Vercel allows outbound SMTP on 465/587. |

```
Browser ──► Vercel ── /* ─────► SPA (static)
   │           └──── /api/* ──► Vercel Function (Express /api/v1) ──► Supabase Postgres
   │                                    ├──────────────────► Redis (cache, rate limits)
   │                                    ├──────────────────► Cloudinary (upload/destroy)
   │                                    └──────────────────► Stripe API (checkout, refunds)
   ├──────── <img src> ────────────────────────────────────► Cloudinary CDN
   └──────── card payment ─► Stripe Checkout ── webhook ──► Vercel /api/v1/payments/stripe/webhook
Vercel Cron (daily) ──► GET /api/v1/internal/maintenance (Bearer CRON_SECRET)
```

## Server layout (feature modules)

```
Server/
  drizzle.config.js
  drizzle/                    generated SQL migrations (committed, applied by `npm run db:migrate`)
  src/
    server.js                 boot: env check, listen, graceful shutdown
    app.js                    express app: security middleware, routes, error handler
    config/env.js             loads + validates env with zod; the ONLY place that reads process.env
    db/
      client.js               pg Pool + drizzle instance
      schema.js               all tables, enums, relations, indexes
    instrument.js             Sentry, loaded with --import before the app (only when SENTRY_DSN is set)
    lib/                      framework-free helpers: errors, logger, mailer, storage (Cloudinary), images (sharp),
                              cache (Redis/memory), session (cookie), payments (Stripe), tokens, pagination
    middleware/               authenticate, authorize(role), validate(zod), upload, rateLimit, errorHandler
    jobs/maintenance.js       periodic housekeeping (expire stale requests, purge used tokens)
    docs/openapi.js           OpenAPI 3.1 spec generated from the routers (served at /api/v1/docs)
    modules/<feature>/
      <feature>.routes.js     URL → middleware → controller. No logic.
      <feature>.controller.js HTTP only: read req, call service, send response.
      <feature>.service.js    business rules, permissions on records, transactions.
      <feature>.repository.js Drizzle queries. No business rules.
      <feature>.schemas.js    zod schemas for params/query/body.
```

Modules: `auth`, `users` (me), `cars`, `host`, `bookings`, `payments` (Stripe webhook), `reviews`, `support`, `admin`. `/health` and `/config` live in `routes.js`.

**Rules**
- Dependencies point one way: routes → controller → service → repository → db. Services never touch `req`/`res`; repositories never throw HTTP errors.
- Every input is validated by a zod schema in `validate()` before the controller runs.
- Errors are thrown as `AppError(status, code, message)`; one error handler turns them into the error shape below. Unknown errors become a logged 500 with no internals leaked.
- Role checks happen in routes (`authorize('host')`); ownership checks happen in services (`car.hostId === user.id`).
- Multi-step writes (book a car, approve a booking, pay) run in a DB transaction.

## API conventions

- Base path `/api/v1`. Plural nouns, standard verbs: `GET` read, `POST` create/action, `PATCH` partial update, `DELETE` remove.
- Success: `{ "data": ... }`, lists add `"meta": { "page", "limit", "total", "totalPages" }`.
- Error: `{ "error": { "code": "BOOKING_CONFLICT", "message": "...", "details": [...] } }`.
- Lists accept `?page=1&limit=20` (max 100).
- Full reference: `GET /api/v1/docs` (Swagger UI) or `GET /api/v1/openapi.json`, generated from the routers and their zod schemas; `npm run docs:openapi` writes it to a file.
- Dates are ISO `YYYY-MM-DD` for rental days; timestamps are ISO-8601 UTC.
- Money is `numeric(10,2)` in the DB and a string in JSON (no float rounding).

### Endpoints

| Area | Endpoints |
|---|---|
| System | `GET /health`, `GET /config` (`card_payments`, `currency`), `POST /payments/stripe/webhook` (Stripe only) |
| Auth | `POST /auth/register`, `POST /auth/login`, `POST /auth/verify-email`, `POST /auth/resend-verification`, `POST /auth/forgot-password`, `POST /auth/reset-password`, `POST /auth/logout`, `POST /auth/logout-all` |
| Me | `GET /me`, `PATCH /me`, `DELETE /me`, `PUT /me/avatar`, `POST /me/become-host`, `GET /me/bookings`, `GET /me/tickets` |
| Cars (public) | `GET /cars` (filters: city, brand, type, minPrice, maxPrice, startDate, endDate, sort, page, limit), `GET /cars/:id`, `GET /cars/:id/availability`, `GET /cars/:id/reviews`, `GET /cars/filters` (distinct cities/brands/types) |
| Host | `GET /host/dashboard`, `GET/POST /host/cars`, `GET/PATCH/DELETE /host/cars/:id`, `POST /host/cars/:id/images`, `DELETE /host/cars/:id/images/:imageId`, `GET/POST /host/cars/:id/blocked-dates`, `DELETE /host/cars/:id/blocked-dates/:date`, `GET /host/bookings`, `POST /host/bookings/:id/{approve,reject,complete}` |
| Bookings | `POST /bookings`, `GET /bookings/:id`, `POST /bookings/:id/cancel`, `POST /bookings/:id/payments` (`cash_on_pickup`, or `card` → `checkout_url`), `GET /bookings/:id/invoice` (PDF) |
| Reviews | `POST /cars/:id/reviews`, `PATCH /reviews/:id`, `DELETE /reviews/:id` |
| Support | `POST /support/tickets`, `GET /support/tickets/:id`, `POST /support/tickets/:id/replies`, `POST /support/tickets/:id/close` (owner or admin) |
| Admin | `GET /admin/stats`, `GET /admin/users`, `PATCH /admin/users/:id`, `DELETE /admin/users/:id`, `GET /admin/cars`, `DELETE /admin/cars/:id`, `GET /admin/bookings`, `POST /admin/bookings/:id/cancel`, `GET /admin/tickets?status=` |

## Auth

- Passwords: bcrypt (cost 12).
- Session: a JWT (HS256, `JWT_SECRET`, claims `{ sub, role, tv }`) in an **httpOnly, SameSite=Lax, Secure** cookie `ai_session`, so page scripts can never read it. 7 days, renewed daily while in use. The same token is accepted as `Authorization: Bearer` for non-browser clients and tests.
- The browser reaches the API on its own origin (Vercel rewrite in production, Vite proxy in development), which keeps the cookie first-party; no third-party cookies are needed.
- `tv` = `users.token_version`; bumping it (password reset, logout-all, role change, delete) revokes every session. The per-request user lookup is cached, and every write to the user clears that cache, so revocation is still immediate.
- CSRF: SameSite=Lax cookies, plus every state-changing request carrying an `Origin` header must come from `CORS_ORIGINS`.
- Email-verification and password-reset tokens: random 32 bytes, **stored hashed** (sha256) in `auth_tokens` with purpose + expiry, single use. They are not JWTs, so they can't be swapped for each other or for a login. Used/expired ones are purged by the maintenance job.
- Roles: `user` → `host` → `admin`. The admin is seeded by `npm run db:seed:admin`, not identified by name.
- Forgot-password and resend-verification always answer 200 (no account enumeration). Rate limits: 300/min per IP for the API, 20 per 15 min per IP on auth routes, and 10 per 15 min **per email address** on login and the email-sending routes (so rotating IPs doesn't help a password guesser).

## Payments

- `cash_on_pickup`: recorded as pending; becomes paid when the host completes the trip.
- `card`: `POST /bookings/:id/payments` creates a Stripe Checkout Session and returns its URL. The payment becomes `paid` only from the signed `checkout.session.completed` webhook, never from the browser redirect. Webhook handling is idempotent and locks the booking like every other booking change.
- Cancelling a paid card booking refunds it (idempotency key per booking). Money that arrives for a booking that is no longer payable (cancelled while the checkout page was open, or replaced by another attempt) is refunded automatically.
- Completing a trip with no finished card payment records it as paid in cash.

## Data model (Drizzle, `src/db/schema.js`)

`users` · `auth_tokens` · `cars` · `car_images` · `car_blocked_dates` · `bookings` · `payments` · `reviews` · `support_tickets` · `ticket_replies`

Key constraints:
- `bookings`: `end_date >= start_date`; request-to-book flow (`pending` → host `approved`/`rejected` → `completed`, or `cancelled`; a request still pending when its start date passes becomes `expired`). Several `pending` requests may overlap; a Postgres **exclusion constraint** (`btree_gist`) forbids overlapping `approved`/`completed` bookings for the same car, so double booking is impossible even under concurrent approvals. Approving one booking auto-rejects the overlapping pending ones in the same transaction. Bookings snapshot `price_per_day`, `days` and `total_price` at request time.
- `payments.booking_id` unique (one payment per booking).
- `reviews (user_id, car_id)` unique; rating 1–5.
- Enums for role, booking status, ticket status, payment status.
- **Soft deletes** for `users` and `cars` (`deleted_at`). Deleting an account anonymises it (name "Deleted user", freed email, no password), revokes sessions, removes the user's listings and cancels their open requests; bookings, payments and reviews keep pointing at the rows. `bookings → users/cars` and `cars → users` are `ON DELETE RESTRICT`, so financial history can't be cascaded away by accident.
- `car_images` store a full-size key and a thumbnail key: uploads are re-encoded by sharp (EXIF/GPS stripped, rotated, WebP, max 1600 px, plus a 480×360 thumbnail).
- Indexes on every FK and on search columns (`cars.city`, `cars.brand`, `cars.car_type`, `cars.price_per_day`).

## Caching

`src/lib/cache.js`: Redis when `REDIS_URL` is set, otherwise process memory. Every entry has a TTL, and writes invalidate through **versioned tags** (one `INCR` drops a whole group). If Redis is slow (>500 ms) or down, calls fall through to the database.

| Cached | TTL | Invalidated by |
|---|---|---|
| User lookup on every authenticated request | 5 min | any write to that user (role, profile, token version, delete) |
| Car search pages, filter options | 60 s / 10 min | any car create/edit/delete, image, blocked date, review, approval, cancellation of an approved trip, completion |
| Car details, availability, reviews | 5 min | changes to that car, its reviews, its bookings, or its host's name/photo |
| Host dashboard | 2 min | any booking change on the host's cars |
| Admin stats | 30 s | TTL only |

HTTP: every API response is `Cache-Control: no-store` unless it opts in. Public car reads send `public, max-age, s-maxage, stale-while-revalidate` plus an ETag (304 when unchanged), so browsers and Vercel's edge can serve repeats. Errors are never cacheable. Booking requests always re-check the database, so cached availability can't cause a double booking.

## Background jobs

`src/jobs/maintenance.js` runs once a day on Vercel, through a Cron Job that calls `GET /api/v1/internal/maintenance` with `Authorization: Bearer <CRON_SECRET>` (the route is off without the secret); on a long-running server it runs in-process every `JOBS_INTERVAL_MINUTES` (15). A transaction-scoped Postgres advisory lock lets exactly one run happen at a time. It expires pending requests whose start date passed (emailing the renter) and purges used/expired email tokens.

## Scalability notes

- Stateless API → Vercel adds function instances with traffic; set `REDIS_URL` so cache and rate limits are shared between them.
- Pagination everywhere; list queries select only the columns they return; car list uses one query with aggregates (no N+1).
- Images are served from Cloudinary's CDN, never by the API. Uploads go through the API function (Vercel accepts request bodies up to 4.5 MB, so `UPLOAD_MAX_MB=4`); photos are shrunk in the browser before upload and re-encoded on the server.
- Pool size from env (`DB_POOL_MAX`), sized to the Supabase pooler limit ÷ instances. The maintenance lock is transaction-scoped, so either Supabase pooler (session 5432 or transaction 6543) works.
- Structured JSON logs (pino) with a request id on every line; unexpected 500s go to Sentry when configured.

## Client layout

```
Client/src/
  config.js                 API_URL (same-origin /api/v1 by default), image fallbacks, MAX_PHOTO_MB
  api/client.js             one axios instance: cookie credentials, error normalization (ApiError), 401 → logout event
  api/index.js              one function per endpoint, grouped by area (authApi, carsApi, bookingsApi, hostApi, adminApi, ...)
  context/AuthContext.jsx   signed-in user; confirmed with GET /me on load (the cookie is invisible to scripts)
  routes/RoleRoute.jsx      route guard by minimum role
  utils/shrinkImage.js      downsizes photos in the browser before upload
  components/HomeFilm.jsx   home-page hero: scroll-scrubbed film (engine in lib/letsScroll.js)
  components/ui/            shared Tailwind pieces: Alert, Button, CarCard, Chip, Field (labelled inputs, password show/hide), Sheet (modal / bottom sheet); styles.js holds shared class strings
  components/admin/         admin dashboard tabs (Overview, People, Cars, Bookings, Support) and their list helpers
  index.css                 design tokens (Tailwind v4 @theme), cascade layers, Bootstrap theming
  lib/palette.js            the same brand colors for JS consumers (charts, date pickers, the film)
  components/ ...           UI, calling api/* only — never fetch/axios directly
```

### Styling and design tokens

Visual direction lives in `DESIGN-BRIEF.md`; its palette, type, radii, shadows and motion are tokens in `src/index.css` (one `@theme` block). Tailwind v4 runs through `@tailwindcss/vite` with the `tw` prefix (`tw:flex`, `tw:bg-primary`, `tw:rounded-md`) because Bootstrap, still used by older screens, owns many of the same class names. Every token is also a CSS variable with that prefix, so component CSS uses `var(--tw-color-text)`, `var(--tw-radius-md)`, `var(--tw-shadow-md)` and so on; hard-coded hex values, radii and shadows do not belong in component styles.

Cascade layers, lowest first: `bootstrap`, `sw` (the film engine), then Tailwind's `theme, base, components, utilities`. Component files in `src/styles` are unlayered and win over all of them; a Tailwind utility class wins over Bootstrap. Semantic color tokens (`bg`, `surface`, `text`, `text-muted`, `border`, `primary`, `on-primary`, `accent`, `inverse`, `success`, `danger`, ...) are what components use, so a dark theme later is a second set of values for the same names. Amber is a fill (text on it is Midnight, `on-primary`); text links on light backgrounds use `accent` (`#0E766D`, AA on white and Paper). The font is Plus Jakarta Sans, self-hosted through `@fontsource-variable`. Every screen now uses Tailwind classes and the shared pieces in `components/ui`; the only plain CSS left is `Bookings.css` (overrides for the react-date-range calendar, shared by the booking box and the host's blocked-dates sheet) and `HomeFilm.css` (the scroll film). Plain stylesheets are global once loaded (a single-page app never unloads them), so any new one must scope its selectors to a page's root class, never bare elements like `p` or `section`. Content pages (About, How it works, Become a host) open with `PageHero`, a banner built from the film stills. Lists and status labels are shared through `utils/bookings.js` and `utils/tickets.js`. The navbar is sticky (fixed and transparent over the home film, which toggles `body.film-live`); phones get a full-screen menu rendered through a portal. Search (`/cars`) and the admin dashboard (`/admin/dashboard?tab=…`) keep their state in the URL, so back, refresh and shared links keep it. Admin lists (`components/admin`) search, filter and page on the server through `useList`. The host's earnings and the admin overview are drawn with plain elements in the `chart` colour token, with the numbers printed or in a table view. Status colours (success, danger, warning) are dark enough to use as text on white, paper or their own soft tint.

### Home page film

The home hero is a scroll-scrubbed film: six 8-second clips of one continuous camera move (city → street → host's driveway → key handover → open road → overlook with the call to action), made with Google Flow (Veo 3.1 Lite) by chaining each clip from the previous clip's real last frame. Files in `Client/public/film/`: `<scene>.mp4` (16:9, 1280×720, keyframe every 8 frames) and `<scene>-m.mp4` (9:16 for phones, keyframe every 4 frames), plus `.webp` posters that are each clip's first frame. `lib/letsScroll.js` (vendored from the lets-scroll skill, MIT) fetches clips as blobs so seeking works on any host, loads only clips near the scroll position, serves the phone versions on phones, and shows only the stills under `prefers-reduced-motion`. Prompts and raw renders live in the git-ignored `scroll-work/` folder.
