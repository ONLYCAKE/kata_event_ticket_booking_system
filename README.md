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

*To be documented progressively as AI-assisted development proceeds, alongside preserved conversation exports in `prompts/`.*
