# AutoInnovates — Architecture

Car rental marketplace: renters book cars listed by hosts; admins moderate.

## Deployment

| Piece | Runs on | Notes |
|---|---|---|
| Client (React + Vite SPA) | **Vercel** | Static build; `vercel.json` rewrites all routes to `index.html`. API base from `VITE_API_URL`. |
| Server (Express API) | **Render** web service | Stateless: no local files, no in-memory sessions, so it scales horizontally. Health check `GET /api/v1/health`. |
| Database (Postgres) | **Supabase** | Server connects through the Supavisor **pooler** (Render has no IPv6, Supabase direct connections are IPv6-only). SSL on. |
| Images | **Cloudflare R2** | Uploaded by the server through the S3 API, served from the bucket's public/custom domain (CDN). DB stores the object key. |
| Email | SMTP (nodemailer) | Any SMTP provider; credentials from env. |

```
Browser ──► Vercel (SPA) ──fetch──► Render (Express /api/v1) ──► Supabase Postgres
   │                                        └──────────────► Cloudflare R2 (put/delete)
   └──────────── <img src> ──────────────────────────────► R2 public domain / CDN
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
    lib/                      framework-free helpers: errors, logger, mailer, storage (R2), tokens, pagination
    middleware/               authenticate, authorize(role), validate(zod), upload, rateLimit, errorHandler
    modules/<feature>/
      <feature>.routes.js     URL → middleware → controller. No logic.
      <feature>.controller.js HTTP only: read req, call service, send response.
      <feature>.service.js    business rules, permissions on records, transactions.
      <feature>.repository.js Drizzle queries. No business rules.
      <feature>.schemas.js    zod schemas for params/query/body.
```

Modules: `auth`, `users` (me), `cars`, `host`, `bookings`, `payments`, `reviews`, `support`, `admin`, `health`.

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
- Dates are ISO `YYYY-MM-DD` for rental days; timestamps are ISO-8601 UTC.
- Money is `numeric(10,2)` in the DB and a string in JSON (no float rounding).

### Endpoints

| Area | Endpoints |
|---|---|
| Auth | `POST /auth/register`, `POST /auth/login`, `POST /auth/verify-email`, `POST /auth/resend-verification`, `POST /auth/forgot-password`, `POST /auth/reset-password`, `POST /auth/logout-all` |
| Me | `GET /me`, `PATCH /me`, `DELETE /me`, `PUT /me/avatar`, `POST /me/become-host`, `GET /me/bookings`, `GET /me/tickets` |
| Cars (public) | `GET /cars` (filters: city, brand, type, minPrice, maxPrice, startDate, endDate, sort, page, limit), `GET /cars/:id`, `GET /cars/:id/availability`, `GET /cars/:id/reviews`, `GET /cars/filters` (distinct cities/brands/types) |
| Host | `GET /host/dashboard`, `GET/POST /host/cars`, `GET/PATCH/DELETE /host/cars/:id`, `POST /host/cars/:id/images`, `DELETE /host/cars/:id/images/:imageId`, `GET/POST /host/cars/:id/blocked-dates`, `DELETE /host/cars/:id/blocked-dates/:date`, `GET /host/bookings`, `POST /host/bookings/:id/{approve,reject,complete}` |
| Bookings | `POST /bookings`, `GET /bookings/:id`, `POST /bookings/:id/cancel`, `POST /bookings/:id/payments`, `GET /bookings/:id/invoice` (PDF) |
| Reviews | `POST /cars/:id/reviews`, `PATCH /reviews/:id`, `DELETE /reviews/:id` |
| Support | `POST /support/tickets`, `GET /support/tickets/:id`, `POST /support/tickets/:id/replies`, `POST /support/tickets/:id/close` (owner or admin) |
| Admin | `GET /admin/stats`, `GET /admin/users`, `PATCH /admin/users/:id`, `DELETE /admin/users/:id`, `GET /admin/cars`, `DELETE /admin/cars/:id`, `GET /admin/bookings`, `POST /admin/bookings/:id/cancel`, `GET /admin/tickets?status=` |

## Auth

- Passwords: bcrypt (cost 12).
- Access token: JWT (HS256, `JWT_SECRET`), `Authorization: Bearer`, 24h, claims `{ sub, role, tv }`. `tv` = `users.token_version`; bumping it (password reset, logout-all, role change, delete) revokes every issued token.
- Email-verification and password-reset tokens: random 32 bytes, **stored hashed** (sha256) in `auth_tokens` with purpose + expiry, single use. They are not JWTs, so they can't be swapped for each other or for a login.
- Roles: `user` → `host` → `admin`. The admin is seeded by `npm run db:seed:admin`, not identified by name.
- Forgot-password and resend-verification always answer 200 (no account enumeration). Auth routes are rate limited.
- Cookie-based refresh tokens need client and API on the same site (custom domain `app.` + `api.`). Until then Bearer tokens are used and kept short-lived.

## Data model (Drizzle, `src/db/schema.js`)

`users` · `auth_tokens` · `cars` · `car_images` · `car_blocked_dates` · `bookings` · `payments` · `reviews` · `support_tickets` · `ticket_replies`

Key constraints:
- `bookings`: `end_date >= start_date`; request-to-book flow (`pending` → host `approved`/`rejected` → `completed`, or `cancelled`). Several `pending` requests may overlap; a Postgres **exclusion constraint** (`btree_gist`) forbids overlapping `approved`/`completed` bookings for the same car, so double booking is impossible even under concurrent approvals. Approving one booking auto-rejects the overlapping pending ones in the same transaction. Bookings snapshot `price_per_day`, `days` and `total_price` at request time.
- `payments.booking_id` unique (one payment per booking).
- `reviews (user_id, car_id)` unique; rating 1–5.
- Enums for role, booking status, ticket status, payment status.
- Foreign keys with explicit `ON DELETE` behavior; indexes on every FK and on search columns (`cars.city`, `cars.brand`, `cars.car_type`, `cars.price_per_day`).

## Scalability notes

- Stateless API → add Render instances freely. Rate limits use an in-memory store per instance; switch to a Redis store (`rate-limit-redis`) when running more than one instance.
- Pagination everywhere; list queries select only the columns they return; car list uses one query with aggregates (no N+1).
- Images never pass through Vercel and are served from R2's CDN, not the API.
- Pool size from env (`DB_POOL_MAX`), sized to the Supabase pooler limit ÷ instances.
- Structured JSON logs (pino) with a request id on every line.

## Client layout

```
Client/src/
  config.js                 API_URL, assetUrl(), defaults
  api/client.js             one axios instance: base URL, auth header, error normalization, 401 → logout
  api/<feature>.js          one function per endpoint (cars.js, bookings.js, host.js, admin.js, ...)
  context/AuthContext.jsx
  routes/                   PrivateRoute, RoleRoute
  components/ ...           UI (existing), calling api/* only — never fetch/axios directly
```
