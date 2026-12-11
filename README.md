# Event Ticket Booking System

### 1. Project Overview

A full-stack Event Ticket Booking System built for the **Incubyte TDD Kata** using Test-Driven Development (Red-Green-Refactor), PostgreSQL transactional integrity, and database-driven Role-Based Access Control (RBAC).

It solves common ticketing reliability challenges: preventing overselling under concurrent requests, preserving historical booking prices, enforcing strict booking ownership, and restoring seats atomically upon cancellation.

---

### 2. Features

**Customer:**
- Public registration (`CUSTOMER` role assigned on backend) and cookie-based JWT login
- Upcoming event discovery (`/`) with pagination
- Multi-filter event search (`/events` — name, venue, category, date range, price range)
- Event details & decimal-safe ticket quantity selection (`/events/:id`)
- Transactional ticket booking (`POST /api/events/:id/book`)
- Booking history (`/my-bookings`) and eligible booking cancellation (`POST /api/bookings/:id/cancel`)

**Admin:**
- Controlled `ADMIN` bootstrap via environment variables
- Admin Dashboard (`/admin`) displaying live upcoming event metrics
- Event Management (`/admin/events`) with search, category filter, and pagination
- Create Event (`/admin/events/create`) and Edit Event (`/admin/events/:id/edit`)
- Delete eligible events (blocked with `409 EVENT_HAS_BOOKINGS` when booking history exists)
- Atomic seat inventory addition (`POST /api/events/:id/add-seats`)
- Dynamic database-backed permissions (`Role → RolePermission → Permission`)

---

### 3. Technology Stack

- **Backend:** Node.js, Express.js, TypeScript, PostgreSQL, Prisma ORM, JWT (`jsonwebtoken`), `bcrypt`, `zod`, `cookie-parser`, `helmet`, `cors`, `express-rate-limit`
- **Frontend:** React 19, Vite 6, TypeScript, Tailwind CSS v4, React Router v7, Axios, React Hook Form, Zod, Lucide React
- **Testing & Quality:** Jest, Supertest, Vitest, React Testing Library, `@testing-library/jest-dom`, Playwright, ESLint, Prettier

---

### 4. Architecture

- **Backend Layered Flow:** `Routes → Middleware (authenticate, verifyCsrf, requirePermission, validateBody/Query/Params) → Controller → Service (transactions & business rules) → Repository (Prisma) → PostgreSQL`
- **Authentication & CSRF:** JWT (`sub`, `jti`) issued in an `HttpOnly`, `SameSite=Lax` cookie (`access_token`) alongside a readable `csrf_token` cookie verified via `X-CSRF-Token` on state-changing requests.
- **Dynamic RBAC:** `authenticate` loads the user's current role and permissions from PostgreSQL on every request so permission updates take effect immediately without re-issuing JWTs.
- **Booking & Cancellation Transactions:**
  - Booking executes a conditional `UPDATE` (`WHERE id = $1 AND availableSeats >= N AND startsAt > now`) inside `prisma.$transaction`, locking the `Event` row under PostgreSQL `READ COMMITTED` to prevent overselling.
  - Cancellation acquires `FOR UPDATE OF e` on the `Event` row first (`Event → Booking` lock order to prevent deadlocks), transitions `CONFIRMED → CANCELLED` conditionally, and atomically restores `availableSeats`.

---

### 5. Project Structure

```text
event-ticket-booking/
├── backend/
│   ├── prisma/
│   │   ├── migrations/20261211080447_init/migration.sql
│   │   ├── e2eReset.ts
│   │   ├── schema.prisma
│   │   ├── seed.ts
│   │   ├── seedAdmin.ts
│   │   ├── seedDevEvents.ts
│   │   └── seedRbac.ts
│   ├── src/
│   │   ├── config/          # env.ts, jwt.ts
│   │   ├── middleware/      # authenticate.ts, csrf.ts, error-handler.ts, rate-limit.ts, validate.ts
│   │   ├── modules/
│   │   │   ├── auth/        # register, login, logout, me
│   │   │   ├── bookings/    # book, my-bookings, cancel
│   │   │   ├── events/      # CRUD, upcoming, search, add-seats
│   │   │   └── rbac/        # permission.service.ts, rbac.middleware.ts, ownership.helper.ts
│   │   ├── shared/          # prisma.ts, AppError.ts, auth.types.ts
│   │   ├── app.ts
│   │   └── server.ts
│   └── tests/integration/   # health, database, rbac-seed, auth, rbac, events, bookings, cancellation-seats
├── frontend/
│   ├── e2e/                 # Playwright full-stack E2E tests & global setup
│   ├── src/
│   │   ├── components/      # ui/ and common/ reusable components
│   │   ├── context/         # AuthContext, ToastContext + separated hooks
│   │   ├── features/        # auth/, events/, bookings/, admin/
│   │   ├── layouts/         # PublicLayout.tsx, AdminLayout.tsx
│   │   ├── lib/             # money.ts, utils.ts
│   │   ├── routes/          # AppRoutes.tsx (lazy-loaded), ProtectedRoute.tsx, PermissionGuard.tsx
│   │   ├── services/        # api-client.ts
│   │   └── styles/          # index.css (design tokens & reduced-motion)
│   └── tests/               # Vitest unit & component test suites
├── docs/                    # PRD, architecture, database-design, api-contract, security-design, testing-strategy, TEST_REPORT.md, screenshots/
├── prompts/                 # Preserved original AI conversation exports
└── README.md
```

---

### 6. Prerequisites

- **Node.js:** v22.x (verified on `v22.14.0`)
- **npm:** v10.x (verified on `10.9.2`)
- **PostgreSQL:** v18 (or v15+) running locally

---

### 7. Environment Setup

Create two separate PostgreSQL databases:

```sql
CREATE DATABASE event_booking_dev;
CREATE DATABASE event_booking_test;
```

- **Backend:** Copy `backend/.env.example` to `backend/.env` (development) and `backend/.env.test` (automated tests). Required variables:
  - `NODE_ENV`, `PORT`, `FRONTEND_URL`
  - `DATABASE_URL` / `TEST_DATABASE_URL` (URL-encode special password characters, e.g. `@` as `%40`)
  - `JWT_SECRET` (at least 16 characters), `JWT_EXPIRES_IN`
  - `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` (controlled admin bootstrap)
- **Frontend:** Copy `frontend/.env.example` to `frontend/.env` (`VITE_API_BASE_URL=http://localhost:5000/api`).

Never commit `.env` or `.env.test` files.

---

### 8. Installation

```bash
# 1. Backend setup
cd backend
npm install
npx prisma generate
npx prisma migrate deploy
npx prisma db seed

# Apply migrations to test database (PowerShell example)
$env:DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/event_booking_test"
npx prisma migrate deploy

# Start backend dev server (http://localhost:5000)
npm run dev

# 2. Frontend setup (in a new terminal)
cd frontend
npm install
npx playwright install chromium   # Required for E2E tests
npm run dev                       # http://localhost:5173
```

---

### 9. API Documentation

| Method | Endpoint | Auth / CSRF | Permission |
|---|---|---|---|
| `GET` | `/api/health` | Public | — |
| `POST` | `/api/auth/register` | Public | — |
| `POST` | `/api/auth/login` | Public | — |
| `POST` | `/api/auth/logout` | Auth + CSRF | — |
| `GET` | `/api/auth/me` | Auth | — |
| `GET` | `/api/events` | Public | — |
| `GET` | `/api/events/search` | Public | — |
| `GET` | `/api/events/:id` | Public | — |
| `POST` | `/api/events` | Auth + CSRF | `events:create` |
| `PUT` | `/api/events/:id` | Auth + CSRF | `events:update` |
| `DELETE` | `/api/events/:id` | Auth + CSRF | `events:delete` |
| `POST` | `/api/events/:id/add-seats` | Auth + CSRF | `events:add_seats` |
| `POST` | `/api/events/:id/book` | Auth + CSRF | `bookings:create` |
| `GET` | `/api/bookings/me` | Auth | `bookings:read_own` |
| `POST` | `/api/bookings/:id/cancel` | Auth + CSRF | `bookings:cancel_own` |

---

### 10. Database Design

Six core models in `backend/prisma/schema.prisma` (UUID PKs, UTC `TIMESTAMPTZ(3)`, `DECIMAL(10,2)` for prices):
- `User` → belongs to `Role` (`onDelete: Restrict`)
- `Role` ↔ `Permission` via `RolePermission` (composite PK `(roleId, permissionId)`)
- `Event` (`eventCode` unique, `availableSeats >= 0`, `ticketPrice >= 0` SQL `CHECK` constraints)
- `Booking` → belongs to `User` and `Event` (`onDelete: Restrict`, `tickets >= 1`, `totalPrice >= 0` SQL `CHECK` constraints, `CONFIRMED` / `CANCELLED` status)

---

### 11. Testing

```bash
# Backend integration & concurrency tests (against event_booking_test)
cd backend
npm test
npm run typecheck
npm run lint
npm run build

# Frontend unit/component tests, build & Playwright E2E
cd frontend
npm test
npm run typecheck
npm run lint
npm run build
npm run test:e2e
```

See [docs/TEST_REPORT.md](docs/TEST_REPORT.md) for detailed test results.

---

### 12. Screenshots

- **Customer Homepage:** [docs/screenshots/customer-home.png](docs/screenshots/customer-home.png)
- **Event Details & Booking Confirmation:** [docs/screenshots/event-details-booked.png](docs/screenshots/event-details-booked.png)
- **My Bookings:** [docs/screenshots/my-bookings.png](docs/screenshots/my-bookings.png)
- **Admin Dashboard:** [docs/screenshots/admin-dashboard.png](docs/screenshots/admin-dashboard.png)
- **Admin Event Management:** [docs/screenshots/admin-events.png](docs/screenshots/admin-events.png)

---

### 13. My AI Usage

- **AI Tool Used:** Antigravity (AI coding assistant) across Phases 0–9.
- **How It Assisted:** Requirements & conflict analysis, Prisma schema and SQL `CHECK` constraint design, Red-Green-Refactor TDD implementation of Auth, Dynamic RBAC, Event CRUD/search, transactional Booking/Cancellation/Add-Seats, React + TypeScript UI, Vite code-splitting optimization, and Playwright E2E automation.
- **Review & Verification:** Every generated module, SQL migration, and test was inspected and verified via live PostgreSQL queries (`psql`), Jest integration/concurrency suites, Vitest + RTL component suites, ESLint, TypeScript `tsc`, Vite production build, and Playwright Chromium E2E runs against `event_booking_test`.
- **Manual Decisions & Adjustments:** Provided local PostgreSQL configuration in untracked `.env`/`.env.test`, approved architectural decisions (public event discovery, `Event → Booking` lock order, `HttpOnly` + CSRF cookies, Playwright setup), and resolved real edge cases surfaced during E2E and lint checks (Fast Refresh hook separation, lazy-route chunking, Axios timeout handling).
- **Reflection:** Following strict Red-Green-Refactor TDD and real-database concurrency testing kept AI-assisted velocity high while catching race-condition, lint, and async UI timing issues early.
- **Conversation Exports:** Original AI conversation histories are to be preserved in `prompts/`.

---

### 14. Known Limitations

- `POST /api/auth/logout` clears client cookies without a server-side token revocation list (stateless JWTs expire naturally per `JWT_EXPIRES_IN`).
- `GET /api/events` returns upcoming events (`startsAt > now`), so `/admin` Dashboard metrics reflect upcoming events rather than historical/cancelled analytics.
- Original AI conversation exports in `prompts/` must be exported manually from the IDE/AI tool before final submission.

---

### 15. Future Improvements

- Server-side refresh-token / JWT revocation store for immediate session invalidation.
- Dedicated Admin analytics & system-wide booking report endpoints (with explicit RBAC permissions).
- Payment gateway integration and email ticket confirmations.
