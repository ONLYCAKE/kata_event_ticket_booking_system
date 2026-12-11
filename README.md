# Event Ticket Booking System

Full-stack Event Ticket Booking System built for the Incubyte TDD Kata using Test-Driven Development (Red-Green-Refactor).

## Technology Stack

- **Backend:** Node.js, Express.js, TypeScript, PostgreSQL, Prisma ORM, bcrypt, Zod, Jest, Supertest
- **Frontend:** React, Vite, TypeScript, Tailwind CSS, React Router, Lucide React, Vitest, React Testing Library

## Project Structure

```text
event-ticket-booking/
├── backend/       # Express.js + TypeScript REST API & Prisma schema
├── frontend/      # React + Vite + TypeScript SPA
├── docs/          # Architecture, PRD, database, API, security, and testing docs
├── prompts/       # Preserved original AI conversation exports
└── README.md
```

## Database & Environment Setup (PostgreSQL + Prisma)

### 1. Create Separate Development and Test Databases

```sql
CREATE DATABASE event_booking_dev;
CREATE DATABASE event_booking_test;
```

### 2. Configure Environment Variables

Copy `backend/.env.example` to `backend/.env` (development) and `backend/.env.test` (automated tests). Never commit `.env` or `.env.test`.

- `DATABASE_URL`: Connection string for `event_booking_dev`
- `TEST_DATABASE_URL`: Connection string for `event_booking_test` (URL-encode special characters in passwords, e.g. `@` as `%40`)
- `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`: Controlled bootstrap credentials for the initial `ADMIN` user

### 3. Generate Prisma Client & Apply Migrations

```bash
cd backend
npm install
npx prisma generate
npx prisma migrate deploy
```

To apply migrations to the test database before running tests:

```bash
# PowerShell
$env:DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/event_booking_test"
npx prisma migrate deploy
```

### 4. Seed RBAC Roles, Permissions & Admin Bootstrap

```bash
cd backend
npx prisma db seed
```

- Seeds `ADMIN` and `CUSTOMER` roles, all 9 permission keys, and `role_permissions` idempotently.
- Bootstraps the initial `ADMIN` account using `ADMIN_EMAIL` / `ADMIN_PASSWORD` (hashed with bcrypt) without overwriting an existing admin's password on subsequent runs.
- Development-only sample events are isolated in `backend/prisma/seedDevEvents.ts` and only run when `SEED_DEV_DATA=true` and `NODE_ENV !== 'production'`.

### 5. Run Backend & Database Tests

```bash
cd backend
npm test
npm run typecheck
npm run lint
npm run build
```

Jest loads `backend/.env.test` via `tests/setupEnv.ts` and refuses to run if `DATABASE_URL` points to `event_booking_dev`.

### Schema & Design Notes

- **Models:** `User`, `Role`, `Permission`, `RolePermission`, `Event`, `Booking` (UUID primary keys, UTC `TIMESTAMPTZ(3)`, `DECIMAL(10,2)` for monetary columns).
- **Database CHECK Constraints:** Enforced in SQL migration (`events_available_seats_nonnegative`, `events_ticket_price_nonnegative`, `bookings_tickets_positive`, `bookings_total_price_nonnegative`).
- **Historical Data Protection:** `onDelete: Restrict` on `Booking -> User`, `Booking -> Event`, and `User -> Role` preserves booking history.
- **Deviation from Document 03:** Added `updatedAt` to `Permission` in `schema.prisma` to align with Phase 1 model specifications.

## Authentication & Authorization (Phase 2)

### Endpoints
- `POST /api/auth/register` — Public customer registration (`CUSTOMER` role assigned by backend; ignores/strips `role` and `roleId`).
- `POST /api/auth/login` — Authenticates email/password via bcrypt, issues JWT in `HttpOnly` cookie (`access_token`) + readable `csrf_token` cookie, returns user profile & live DB permissions.
- `POST /api/auth/logout` — Requires authentication + `X-CSRF-Token` header; clears `access_token` and `csrf_token` cookies (stateless JWTs expire naturally per `JWT_EXPIRES_IN`).
- `GET /api/auth/me` — Requires authentication; returns current user profile, role, and effective permissions loaded from PostgreSQL.

*(Note: `POST /api/auth/logout` is included alongside `/api/auth/register`, `/api/auth/login`, and `/api/auth/me` for complete session lifecycle management.)*

### Security & RBAC Architecture
- **Environment Variables:** `JWT_SECRET` (minimum 16 characters, required at startup), `JWT_EXPIRES_IN` (default `1d`).
- **Password Policy:** 8–72 characters with at least 1 uppercase letter, 1 lowercase letter, and 1 number; hashed with bcrypt (12 salt rounds).
- **Middleware Flow:** `authenticate` verifies the `access_token` cookie JWT (`sub`, `jti`), loads `User -> Role -> RolePermission -> Permission` from PostgreSQL, and fails closed with `401 UNAUTHORIZED` if missing, invalid, expired, or user deleted.
- **Dynamic RBAC:** `requirePermission(key)` checks the DB-loaded `req.user.permissions` and returns `403 FORBIDDEN` with `error.requiredPermission` metadata when missing.
- **Rate Limiting & CSRF:** `authRateLimiter` protects `/register` and `/login`; `verifyCsrf` enforces double-submit `X-CSRF-Token` validation on cookie-authenticated state-changing requests.

## Event Management APIs (Phase 3)

### Endpoints & Access Policy
- `GET /api/events` — **Public** upcoming event listing (`startsAt > now` in UTC, sorted `startsAt ASC`, paginated via `page`, `limit`, `sortBy`, `sortOrder`).
- `GET /api/events/search` — **Public** database-level search & filtering (`name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice`, `page`, `limit`). Name and venue searches are case-insensitive.
- `GET /api/events/:id` — **Public** supporting endpoint for retrieving single event details by UUID.
- `POST /api/events` — Protected (`authenticate`, `verifyCsrf`, `requirePermission('events:create')`). Returns `201 Created`.
- `PUT /api/events/:id` — Protected (`authenticate`, `verifyCsrf`, `requirePermission('events:update')`). Full-update `PUT` semantics; rejects direct `availableSeats` changes when bookings already exist (`409 CONFLICT`).
- `DELETE /api/events/:id` — Protected (`authenticate`, `verifyCsrf`, `requirePermission('events:delete')`). Blocks deletion when booking history exists (`409 EVENT_HAS_BOOKINGS`).

*(Discrepancy Note: The original assessment groups event routes under "Events (Protected)", whereas the approved API Contract specifies public access for `GET /api/events` and `GET /api/events/search` while keeping `events:read` and `events:search` in RBAC.)*

### Error Codes & Tests
- `EVENT_CODE_ALREADY_EXISTS` (`409`), `EVENT_NOT_FOUND` (`404`), `EVENT_HAS_BOOKINGS` (`409`), `VALIDATION_ERROR` (`422`).
- Run event tests: `cd backend && npm test -- tests/integration/events.test.ts`

## Booking Engine (Phase 4)

### Endpoint
- `POST /api/events/:id/book` — Protected (`authenticate`, `verifyCsrf`, `requirePermission('bookings:create')`).
  - Body: `{ "tickets": 2 }` (strictly validated positive integer `1..10000`; extra fields like `userId`, `totalPrice`, or `status` are rejected with `422 VALIDATION_ERROR`).
  - Returns `201 Created` with `{ booking: { id, eventId, tickets, totalPrice, status, bookedAt }, event: { id, name, availableSeats } }`.

### Transaction & Concurrency Strategy (Why Overselling Is Prevented)
1. All booking steps execute inside `prisma.$transaction` under PostgreSQL `READ COMMITTED`.
2. `decrementEventSeatsIfAvailable` runs a conditional `UPDATE` (`WHERE id = $1 AND availableSeats >= $tickets AND startsAt > $now`). PostgreSQL acquires a row-level exclusive lock on the event row: a concurrent request waits for the first transaction to commit, then re-evaluates the `WHERE` predicate against the updated `availableSeats`. If insufficient seats remain, `0` rows are updated and the second request fails with `409 INSUFFICIENT_SEATS`.
3. `totalPrice` is computed inside the transaction using `Prisma.Decimal` (`event.ticketPrice.mul(tickets)`) and stored as a historical snapshot on `Booking`.
4. If `Booking` creation fails, PostgreSQL rolls back the entire transaction, restoring `availableSeats`.

### Error Codes & Tests
- `EVENT_NOT_FOUND` (`404`), `EVENT_ALREADY_STARTED` (`409`), `INSUFFICIENT_SEATS` (`409`), `VALIDATION_ERROR` (`422`).
- Run booking & concurrency tests: `cd backend && npm test -- tests/integration/bookings.test.ts`

## Cancellation & Seat Management (Phase 5)

### Endpoints
- `GET /api/bookings/me` — Protected (`authenticate`, `requirePermission('bookings:read_own')`). Returns only the authenticated user's bookings (newest first, paginated, optional `status` filter) with event details. Never accepts a `userId` query parameter to read another user's bookings.
- `POST /api/bookings/:id/cancel` — Protected (`authenticate`, `verifyCsrf`, `requirePermission('bookings:cancel_own')`). Cancels a `CONFIRMED` booking owned by the authenticated user before `startsAt` and atomically restores `availableSeats`.
- `POST /api/events/:id/add-seats` — Protected (`authenticate`, `verifyCsrf`, `requirePermission('events:add_seats')`, `ADMIN` only). Atomically increments `availableSeats` via `{ increment: seats }`.

### Why Cancelled Bookings Are Retained (Not Deleted)
- Marking `status = CANCELLED` and setting `cancelledAt` preserves financial history (`totalPrice`, `tickets`, `bookedAt`) for auditing and customer booking history, and prevents duplicate seat restoration.

### Cancellation Transaction & Concurrency Strategy
1. `lockEventForBookingTx` acquires a row-level `FOR UPDATE` lock on the associated `Event` row first (`Event → Booking` lock order, matching Phase 4's booking lock order to prevent deadlocks).
2. Inside the same `prisma.$transaction`, ownership (`BOOKING_NOT_OWNED`), status (`BOOKING_ALREADY_CANCELLED`), and start time (`EVENT_ALREADY_STARTED`) are verified.
3. A conditional update (`WHERE id = $1 AND status = 'CONFIRMED'`) ensures only one concurrent cancellation can transition the booking to `CANCELLED`, followed by atomic seat restoration (`availableSeats + tickets`). If seat restoration fails, PostgreSQL rolls back the booking status to `CONFIRMED`.

### Tests
- Run Phase 5 tests: `cd backend && npm test -- tests/integration/cancellation-seats.test.ts`

## Frontend Customer Application (Phase 6)

### Architecture & Design System
- **Stack:** React 19, Vite 6, TypeScript (strict), Tailwind CSS v4, React Router v7, Axios, React Hook Form, Zod, Lucide React, Vitest + React Testing Library.
- **Design Tokens:** Midnight Navy (`#17172B`), Electric Violet (`#6C5CE7`), Warm White (`#F8F8FC`), Coral Accent (`#FF8A5B`); typography uses **Plus Jakarta Sans** (headings) and **Inter** (body/UI), with `prefers-reduced-motion` respected in `frontend/src/styles/index.css`.
- **Feature Structure:** `src/components/ui/`, `src/components/common/`, `src/context/` (`AuthContext`, `ToastContext`), `src/services/api-client.ts`, `src/features/{auth,events,bookings}/`, `src/layouts/`, `src/routes/`.

### API Connection & Auth Flow
- Copy `frontend/.env.example` to `frontend/.env` (`VITE_API_BASE_URL=http://localhost:5000/api`).
- `apiClient` sets `withCredentials: true` for `HttpOnly` cookie sessions and automatically attaches `X-CSRF-Token` from the `csrf_token` cookie on `POST`/`PUT`/`PATCH`/`DELETE` requests.
- `AuthProvider` restores sessions via `GET /api/auth/me` (treating `401` as logged out while surfacing network errors separately).

### Customer Routes
- `/` (Event Discovery), `/events` (Debounced Search & Filters with URL sync), `/events/:id` (Event Details & Ticket Booking), `/login`, `/register`, `/my-bookings` (Protected + `bookings:read_own`), `/403` (Reusable Forbidden page), `*` (404 Not Found).

### Admin Routes (Phase 7, Lazy-Loaded)
- `/admin` (`AdminDashboardPage`), `/admin/events` (`AdminEventsPage`), `/admin/events/create` (`CreateEventPage`, requires `events:create`), `/admin/events/:id/edit` (`EditEventPage`, requires `events:update`).
- Guarded by `ProtectedRoute` + `PermissionGuard` (requires `events:read` and at least one admin management permission: `events:create`, `events:update`, `events:delete`, or `events:add_seats`). Customers without those permissions are redirected to `/403`.

### Frontend Commands
```bash
cd frontend
npm install
npm run dev       # http://localhost:5173
npm test          # Vitest + React Testing Library
npm run test:e2e  # Playwright full-stack E2E against live backend + event_booking_test
npm run typecheck
npm run lint
npm run build
```

## Getting Started

### Backend

```bash
cd backend
npm run dev
```

### Frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

## My AI Usage

- **AI Tools Used:** Antigravity (AI coding assistant) for phase-by-phase architecture alignment, Red-Green-Refactor TDD implementation, PostgreSQL/Prisma schema & transaction design, React + TypeScript UI implementation, and Playwright E2E automation.
- **How Generated Code & Tests Were Reviewed:** Every Prisma migration SQL, transaction boundary (`Event → Booking` lock ordering), RBAC middleware, Zod schema, and test suite was inspected and executed against real PostgreSQL (`event_booking_test`), Vitest, ESLint, TypeScript (`tsc`), Vite production build, and Chromium Playwright E2E runs.
- **Manual / Verified Adjustments:** Configured local PostgreSQL credentials in untracked `.env` / `.env.test` files, resolved Vite `ImportMeta.env` typing, split React Context hooks for Fast Refresh, and added route-level lazy loading to reduce the main bundle from `509.03 kB` to `375.70 kB`.
- **Reflection:** Enforcing strict TDD (verifying RED failures before GREEN implementations) and real-database concurrency tests caught real edge cases (lock ordering, strict-mode UI locators, and lazy-route timing) early without compromising code quality.
- **Conversation Exports:** Original AI conversation exports are preserved in `prompts/`.
