# Event Ticket Booking System

A full-stack Event Ticket Booking System built for the Incubyte TDD Kata technical assessment. It enables customers to discover upcoming events, search and filter by category/venue/date/price, verify their email, book tickets atomically, view digital QR tickets, and cancel eligible bookings, while enabling administrators to manage events, seat inventory, pre-event check-in windows, QR ticket verification, and customer accounts.

## Table of Contents

- [Project Features](#project-features)
- [Technology Stack](#technology-stack)
- [Application Architecture](#application-architecture)
- [Project Directory Structure](#project-directory-structure)
- [Application Screenshots](#application-screenshots)
- [Prerequisites](#prerequisites)
- [Local Development Setup](#local-development-setup)
- [Environment Variables Reference](#environment-variables-reference)
- [API Documentation](#api-documentation)
- [Database Overview](#database-overview)
- [Authentication and Security](#authentication-and-security)
- [Running Tests](#running-tests)
- [Test Results](#test-results)
- [My AI Usage](#my-ai-usage)
- [Git and Development Workflow](#git-and-development-workflow)
- [Future Improvements](#future-improvements)
- [Author and Repository](#author-and-repository)

---

## Project Features

### Customer Features
- **Registration & Email Verification:** Public registration (`CUSTOMER` role enforced), 24-hour single-use email verification links (`/verify-email`), and rate-limited verification email resends.
- **Authentication:** Secure HttpOnly cookie-based JWT authentication with CSRF protection and cross-tab session synchronization.
- **Event Discovery & Search:** Browse upcoming events on the homepage and filter by name, venue, category (`CONCERT`, `CONFERENCE`, `SPORTS`, `THEATRE`), date range, and price range on `/events`.
- **Ticket Booking:** Atomic seat reservation with booking review, decimal total calculation, and immediate redirect to `/my-tickets`.
- **Digital Tickets & QR Codes:** Individual `Ticket` records with unique ticket numbers, AES-256-GCM encrypted QR token retrieval, combined group QR code on booking confirmation, and `/my-tickets/:id` digital ticket view.
- **Booking History & Cancellation:** View personal bookings (`/my-bookings`) and cancel eligible `CONFIRMED` bookings before the event starts (atomically restoring seats and cancelling associated `ISSUED` tickets).

### Admin Features
- **Admin Dashboard:** Live overview of upcoming events, seat availability, and quick management shortcuts (`/admin`).
- **Event & Seat Management:** Create, edit, and delete eligible events, configure pre-event check-in windows (`checkInOpensAt`, `checkInClosesAt`), and atomically add seats (`/admin/events`).
- **QR Verification & Check-In Scanner:** Verify ticket QR tokens and atomically check in `ISSUED` tickets (`ISSUED` → `USED`) within the configured pre-event window (`/admin/ticket-scanner`).
- **Customer Management:** Search, filter, and paginate customer accounts (`/admin/customers`), inspect customer profiles/bookings/tickets/audit logs (`/admin/customers/:id`), suspend/reactivate accounts, and resend verification emails.

---

## Technology Stack

- **Frontend:** React, Vite, TypeScript, React Router, React Hook Form, Zod, Axios
- **UI Libraries:** Tailwind CSS, Lucide React, `qrcode.react`, `html5-qrcode`, `react-datepicker`, `country-state-city`
- **Backend:** Node.js, Express.js, TypeScript, Zod, `ws` (WebSocket auth sync)
- **Database & ORM:** PostgreSQL, Prisma ORM, Prisma Migrate
- **Authentication & Security:** JWT (`jsonwebtoken`), `bcrypt`, `cookie-parser`, `express-rate-limit`, Node.js `crypto` (SHA-256 & AES-256-GCM)
- **Email Services:** Nodemailer (SMTP) with PostgreSQL transactional outbox (`EmailOutbox`) and background polling worker
- **Testing:** Jest, Supertest (Backend), Vitest, React Testing Library (Frontend), Playwright (E2E)
- **Development Tools:** ESLint, Prettier, `tsx`, Git

---

## Application Architecture

```mermaid
flowchart LR
    Client["React + Vite SPA"] -->|HTTP + Cookies + CSRF| API["Express.js REST API"]
    Client -->|WebSocket /ws| WS["Auth Sync WS"]
    API --> Auth["Auth & Dynamic RBAC Middleware"]
    Auth --> Services["Services (Events, Bookings, Tickets, Customers, Email)"]
    Services --> Prisma["Prisma ORM"]
    Prisma --> PG[("PostgreSQL")]
    Worker["Email Outbox Worker"] --> Prisma
    Worker --> SMTP["SMTP Provider (Nodemailer)"]
```

- **Frontend:** Single-Page Application using route-level lazy loading, Emerald & Ivory design tokens, and permission-aware navigation.
- **Backend:** Layered Express architecture (`Routes -> Middleware -> Controller -> Service -> Repository/Prisma`).
- **Database:** PostgreSQL as the single source of truth with UUID primary keys, `Decimal(10, 2)` for monetary values, UTC timestamps, and row-level locking (`FOR UPDATE` / `FOR UPDATE SKIP LOCKED`) for seat booking, ticket check-in, and outbox processing.

---

## Project Directory Structure

```text
.
├── backend/
│   ├── prisma/
│   │   ├── migrations/          # Prisma SQL migrations
│   │   ├── schema.prisma        # PostgreSQL data models
│   │   ├── seed.ts              # Idempotent RBAC & admin bootstrap seed
│   │   ├── seedRbac.ts          # Role & permission matrix
│   │   └── e2eReset.ts          # E2E test database reset script
│   ├── src/
│   │   ├── config/              # Env & JWT configuration
│   │   ├── middleware/          # Auth, CSRF, rate-limit, validation, error handler
│   │   ├── modules/
│   │   │   ├── auth/            # Register, login, email verification, profile
│   │   │   ├── bookings/        # Atomic booking & cancellation
│   │   │   ├── customers/       # Admin customer directory & status management
│   │   │   ├── email/           # Nodemailer provider, templates, outbox, worker
│   │   │   ├── events/          # Event CRUD, search, add-seats
│   │   │   ├── rbac/            # Dynamic database-backed permission middleware
│   │   │   └── tickets/         # Digital tickets, AES-256-GCM crypto, QR verify/check-in
│   │   ├── shared/              # AppError, Prisma client, WebSocket auth sync
│   │   ├── app.ts               # Express app setup
│   │   └── server.ts            # HTTP server, WS, and email worker startup
│   ├── tests/                   # Jest & Supertest suites
│   └── package.json
├── frontend/
│   ├── e2e/                     # Playwright full-stack E2E tests
│   ├── src/
│   │   ├── components/          # Reusable UI & common components
│   │   ├── context/             # AuthContext & ToastContext
│   │   ├── features/            # admin, auth, bookings, events, tickets
│   │   ├── layouts/             # PublicLayout & AdminLayout
│   │   ├── routes/              # AppRoutes & PermissionGuard
│   │   ├── services/            # Axios apiClient & error extraction
│   │   └── types/               # Shared API TypeScript types
│   ├── tests/                   # Vitest & React Testing Library suites
│   └── package.json
├── docs/                        # PRD, architecture, database, API, test report
├── prompts/                     # AI prompt history
└── README.md
```

---

## Application Screenshots

### Customer Homepage
![Customer Homepage](docs/screenshots/customer-home.png)

### Event Details and Booking
![Event Details and Booking](docs/screenshots/event-details-booked.png)

### My Bookings
![My Bookings](docs/screenshots/my-bookings.png)

### Digital Tickets
![Digital Tickets](docs/screenshots/digital-ticket.png)

### Admin Dashboard
![Admin Dashboard](docs/screenshots/admin-dashboard.png)

### Admin Customer Management
![Admin Customer Management](docs/screenshots/admin-customers.jpg)

### QR Scanner and Check-in
![QR Scanner](docs/screenshots/admin-scanner.png)

---

## Prerequisites

- **Node.js** (v20+ recommended; verified on v22.14.0)
- **npm**
- **PostgreSQL** (14+ recommended)
- **Git**

---

## Local Development Setup

### Step 1: Clone the Repository
```bash
git clone <YOUR_REPOSITORY_URL>
cd "Kata ticket booking"
```

### Step 2: Backend Installation
```bash
cd backend
npm install
cp .env.example .env
```
Configure `backend/.env` with your PostgreSQL connection string, `JWT_SECRET`, and SMTP credentials.

### Step 3: Database Setup
Create your PostgreSQL database (e.g., `event_booking_dev`), then run Prisma migrations and the seed script:
```bash
npx prisma migrate dev
npx prisma db seed
```

### Step 4: Start Backend
```bash
npm run dev
```
Backend runs at `http://localhost:5000` (API base: `http://localhost:5000/api`).

### Step 5: Frontend Installation
```bash
cd ../frontend
npm install
```
Create `frontend/.env` (optional if using default `http://localhost:5000/api`):
```env
VITE_API_BASE_URL=http://localhost:5000/api
```

### Step 6: Start Frontend
```bash
npm run dev
```
Frontend runs at `http://localhost:5173`.

### Step 7: Verify Application
1. Confirm backend logs `Server running in development mode on port 5000`.
2. Open `http://localhost:5173` to verify upcoming events load from PostgreSQL.
3. Register a customer, verify email via `/verify-email`, sign in, and book a ticket.

---

## Environment Variables Reference

### Backend (`backend/.env`)

| Variable | Purpose | Required | Example |
|---|---|---|---|
| `NODE_ENV` | Runtime environment | No | `development` |
| `PORT` | HTTP server port | No | `5000` |
| `DATABASE_URL` | PostgreSQL connection string | Yes | `postgresql://postgres:password@localhost:5432/event_booking_dev` |
| `JWT_SECRET` | Secret for signing JWTs (min 16 chars) | Yes | `replace-with-secure-random-secret` |
| `JWT_EXPIRES_IN` | JWT expiration duration | No | `1d` |
| `FRONTEND_URL` | Allowed CORS origin & email link base | No | `http://localhost:5173` |
| `QR_ENCRYPTION_KEY` | Secret for AES-256-GCM QR token encryption | No (falls back to `JWT_SECRET` in dev) | `replace-with-32-byte-secret` |
| `SMTP_HOST` | SMTP server hostname | Yes (in prod) | `sandbox.smtp.mailtrap.io` |
| `SMTP_PORT` | SMTP server port | No | `2525` |
| `SMTP_SECURE` | Use TLS (`true` for port 465) | No | `false` |
| `SMTP_USER` | SMTP username | Yes (in prod) | `your-smtp-user` |
| `SMTP_PASSWORD` | SMTP password / app password | Yes (in prod) | `your-smtp-password` |
| `EMAIL_FROM_NAME` | Sender display name | No | `EventPulse` |
| `EMAIL_FROM_ADDRESS` | Sender email address | No | `no-reply@eventpulse.local` |
| `EMAIL_WORKER_POLL_MS` | Outbox polling interval (ms) | No | `5000` |
| `EMAIL_MAX_ATTEMPTS` | Max delivery retry attempts | No | `5` |

### Frontend (`frontend/.env`)

| Variable | Purpose | Required | Example |
|---|---|---|---|
| `VITE_API_BASE_URL` | Backend API base URL | No | `http://localhost:5000/api` |

---

## API Documentation

### Authentication & Email Verification (`/api/auth`)

| Method | Endpoint | Auth | Permission / Role | Description |
|---|---|---|---|---|
| `POST` | `/api/auth/register` | Public | — | Register unverified `CUSTOMER` & queue verification email |
| `POST` | `/api/auth/login` | Public | — | Authenticate verified, active user & set HttpOnly JWT cookie |
| `POST` | `/api/auth/logout` | Required | Any authenticated | Clear auth & CSRF cookies |
| `GET` | `/api/auth/me` | Required | Any authenticated | Restore session & effective permissions |
| `PATCH` | `/api/auth/me` | Required | Any authenticated | Update current user profile |
| `POST` | `/api/auth/verify-email` | Public | — | Consume single-use verification token |
| `POST` | `/api/auth/resend-verification` | Public | — | Rate-limited resend of verification email |

### Events (`/api/events`)

| Method | Endpoint | Auth | Permission | Description |
|---|---|---|---|---|
| `GET` | `/api/events` | Public | — | List upcoming events |
| `GET` | `/api/events/search` | Public | — | Search & filter events |
| `GET` | `/api/events/:id` | Public | — | Get event details |
| `POST` | `/api/events` | Required | `events:create` | Create event with check-in window |
| `PUT` | `/api/events/:id` | Required | `events:update` | Update event details |
| `DELETE` | `/api/events/:id` | Required | `events:delete` | Delete eligible event |
| `POST` | `/api/events/:id/add-seats` | Required | `events:add_seats` | Atomically add seats |
| `POST` | `/api/events/:id/book` | Required | `bookings:create` | Atomically book seats, create tickets & queue email |

### Bookings (`/api/bookings`)

| Method | Endpoint | Auth | Permission | Description |
|---|---|---|---|---|
| `GET` | `/api/bookings/me` | Required | `bookings:read_own` | List authenticated user's bookings |
| `POST` | `/api/bookings/:id/cancel` | Required | `bookings:cancel_own` | Cancel eligible booking & restore seats |

### Tickets (`/api/tickets`)

| Method | Endpoint | Auth | Permission | Description |
|---|---|---|---|---|
| `GET` | `/api/tickets/me` | Required | `tickets:read_own` | List authenticated user's tickets |
| `GET` | `/api/tickets/:id` | Required | `tickets:read_own` | Get owned ticket details & decrypted QR token |
| `POST` | `/api/tickets/verify` | Required | `tickets:verify` | Verify QR token & check-in window (read-only) |
| `POST` | `/api/tickets/check-in` | Required | `tickets:check_in` | Atomically check in `ISSUED` ticket (`ISSUED` → `USED`) |

### Admin Customer Management (`/api/admin/customers`)

| Method | Endpoint | Auth | Permission | Description |
|---|---|---|---|---|
| `GET` | `/api/admin/customers` | Required | `customers:read` | Paginated, searchable, filterable customer list |
| `GET` | `/api/admin/customers/:id` | Required | `customers:view` | Customer profile, booking summary & ticket summary |
| `GET` | `/api/admin/customers/:id/bookings` | Required | `customers:view` | Paginated customer booking history |
| `GET` | `/api/admin/customers/:id/tickets` | Required | `customers:view` | Paginated customer ticket history |
| `GET` | `/api/admin/customers/:id/audit-logs` | Required | `customers:view` | Paginated admin audit logs for customer |
| `PATCH` | `/api/admin/customers/:id/status` | Required | `customers:update_status` | Suspend or activate `CUSTOMER` account |
| `POST` | `/api/admin/customers/:id/resend-verification` | Required | `customers:resend_verification` | Resend verification email to unverified customer |

---

## Database Overview

Managed with Prisma ORM (`backend/prisma/schema.prisma`):
- **`User` & `Role` & `Permission` & `RolePermission`:** Dynamic RBAC, `emailVerifiedAt`, and `AccountStatus` (`ACTIVE | SUSPENDED`).
- **`EmailVerificationToken`:** Single-use SHA-256 hashed tokens with 24-hour expiry.
- **`EmailOutbox`:** Transactional outbox (`PENDING | PROCESSING | SENT | FAILED`) with exponential backoff.
- **`Event`:** Event metadata, `Decimal(10, 2)` ticket price, `availableSeats`, and `checkInOpensAt` / `checkInClosesAt`.
- **`Booking` & `Ticket`:** One `Booking` creates `N` `Ticket` records (`ISSUED | USED | CANCELLED`) with SHA-256 `tokenHash` and AES-256-GCM `encryptedToken`.
- **`AuditLog`:** Immutable record of administrative customer actions.

---

## Authentication and Security

- **Password Hashing:** `bcrypt` (12 salt rounds).
- **Session & CSRF:** HttpOnly JWT cookie (`AUTH_COOKIE_NAME`) + double-submit `X-CSRF-Token` header on state-changing requests.
- **Dynamic RBAC:** Permissions loaded from PostgreSQL on every authenticated request; suspended users are immediately rejected.
- **QR & Verification Tokens:** Generated with `crypto.randomBytes(32)`, stored as SHA-256 hashes; QR tokens are encrypted with AES-256-GCM for owner-only re-display.
- **Rate Limiting:** Applied to authentication, resend verification, and check-in endpoints.

---

## Running Tests

### Backend (`backend/`)
```bash
npm test              # Run Jest test suite
npm run lint          # ESLint
npm run typecheck     # TypeScript check
npm run build         # Compile TypeScript
```

### Frontend (`frontend/`)
```bash
npm test              # Run Vitest suite
npm run test:e2e      # Run Playwright E2E suite
npm run lint          # ESLint
npm run typecheck     # TypeScript check
npm run build         # Vite production build
```

---

## Test Results

| Test Suite | Total Tests | Passed | Failed |
|---|---:|---:|---:|
| Backend (Jest, Phase 14 full run) | 110 | 110 | 0 |
| Frontend (Vitest, Phase 14 full run) | 32 | 32 | 0 |
| Integration / E2E (Playwright, Phase 14 full run) | 2 | 2 | 0 |
| Total | 144 | 144 | 0 |

> **Note:** Full-suite counts above are from the Phase 14 verification run. Subsequent Phase 15–16 changes were verified with targeted unit tests, ESLint, `tsc`, and production builds.

---

## My AI Usage

### 1. AI Tools Used
- **Antigravity (Google DeepMind coding agent):** Used collaboratively inside the IDE for planning, incremental implementation, debugging, and test verification.

### 2. How I Used AI
- **Planning & Architecture:** Structured multi-phase implementation plans (database schemas, RBAC permission matrices, transactional outbox, and QR check-in flows) before writing code.
- **Implementation & Debugging:** Assisted with TypeScript/Express/Prisma/React boilerplate, resolving Express 5 `req.query` coercion issues, Prisma migration fixes, and UI refinements.
- **Testing & Documentation:** Helped write unit/integration/E2E tests and organize project documentation. All generated code was reviewed, tested locally against PostgreSQL, and adjusted where needed.

### 3. My Reflection
Using AI accelerated repetitive setup and helped surface edge cases early (such as concurrent seat booking, `FOR UPDATE SKIP LOCKED` outbox claiming, and AES-256-GCM QR token retrieval). Every suggestion still required careful human review—especially around database migrations, RBAC permission seeding, and UI layout details—validated through TypeScript checks, automated tests, and manual browser testing.

### 4. AI Transparency
Prompt logs and session records are maintained in the root-level [`prompts/`](file:///c:/Users/divy2/Desktop/Kata%20ticket%20booking/prompts/README.md) directory.

---

## Git and Development Workflow

- Feature-by-feature incremental development with `lint`, `typecheck`, and test verification before committing.
- AI-assisted commits follow the assessment's co-author trailer convention where applicable.

---

## Future Improvements

- Automated background cleanup job for expired `EmailVerificationToken` records.
- Moving `country-state-city` lookup data to a lightweight backend endpoint to reduce the lazy-loaded `EventForm` bundle size.
- Replacing placeholder screenshots with final captured screenshots before submission.

---

## Author and Repository

- **Author:** Pattani Divy
- **GitHub Profile:** https://github.com/ONLYCAKE
- **Repository URL:** https://github.com/ONLYCAKE/kata_event_ticket_booking_system
