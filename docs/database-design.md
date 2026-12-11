# Document 03 – Database Design & Prisma Schema

**Project:** Event Ticket Booking System
**Version:** 1.0
**Status:** Draft for review
**Backend:** Express.js + TypeScript
**Database:** PostgreSQL
**ORM:** Prisma

---

## 1. Document Purpose

This document defines the database architecture and data relationships for the Event Ticket Booking System.

The database must support:

- Individual customer registration and authentication.
- Secure admin account provisioning.
- Dynamic Role-Based Access Control (RBAC).
- Event creation, updating, searching and deletion.
- Ticket inventory and seat availability.
- Ticket bookings and booking history.
- Booking cancellation and seat restoration.
- Transactional consistency and concurrency protection.
- Persistent application data without hardcoded production records.

The database design must support the functional requirements in the Incubyte assessment.

## 2. Database Technology

| Component              | Decision                |
| ---------------------- | ----------------------- |
| Database               | PostgreSQL              |
| ORM                    | Prisma                  |
| Primary key            | UUID                    |
| Date/time storage      | UTC timestamps          |
| Monetary values        | Decimal                 |
| Database migrations    | Prisma Migrate          |
| Initial data           | Controlled seed scripts |
| Transaction management | Prisma transactions     |
| Referential integrity  | PostgreSQL foreign keys |

### Important design principles

1. Every business record must be stored persistently.
2. Database relationships must enforce data integrity.
3. Business logic must not rely on frontend-provided role information.
4. Ticket inventory must never become negative.
5. Booking and cancellation operations must be transactional.
6. Historical booking prices must remain unchanged when event prices change.

---

## 3. Database Entity Overview

The initial database contains six core models:

1. User
2. Role
3. Permission
4. RolePermission
5. Event
6. Booking

### Entity Relationship Diagram

```mermaid
erDiagram
    ROLE ||--o{ USER : assigned_to
    ROLE ||--o{ ROLE_PERMISSION : contains
    PERMISSION ||--o{ ROLE_PERMISSION : assigned_through
    USER ||--o{ BOOKING : creates
    EVENT ||--o{ BOOKING : receives

    USER {
        uuid id PK
        string name
        string email UK
        string passwordHash
        uuid roleId FK
        datetime createdAt
        datetime updatedAt
    }

    ROLE {
        uuid id PK
        string name UK
        string description
        datetime createdAt
        datetime updatedAt
    }

    PERMISSION {
        uuid id PK
        string key UK
        string description
        datetime createdAt
    }

    ROLE_PERMISSION {
        uuid roleId PK,FK
        uuid permissionId PK,FK
    }

    EVENT {
        uuid id PK
        string eventCode UK
        string name
        string venue
        enum category
        datetime startsAt
        decimal ticketPrice
        int availableSeats
        datetime createdAt
        datetime updatedAt
    }

    BOOKING {
        uuid id PK
        uuid userId FK
        uuid eventId FK
        int tickets
        decimal totalPrice
        enum status
        datetime bookedAt
        datetime cancelledAt
    }
```

### Relationship explanation

- One Role can be assigned to multiple Users.
- One Role can contain multiple Permissions.
- One Permission can belong to multiple Roles.
- One User can create multiple Bookings.
- One Event can have multiple Bookings.
- Every Booking belongs to exactly one User and one Event.

The RolePermission table implements the many-to-many relationship between Roles and Permissions.

---

## 4. Table Design

### 4.1 Users

Stores customer and admin account information.

| Column       | Type      | Constraints           |
| ------------ | --------- | --------------------- |
| id           | UUID      | Primary key           |
| name         | VARCHAR   | Required              |
| email        | VARCHAR   | Required, unique      |
| passwordHash | VARCHAR   | Required              |
| roleId       | UUID      | Foreign key to Role   |
| createdAt    | TIMESTAMP | Default now           |
| updatedAt    | TIMESTAMP | Automatically updated |

Rules:

- Email must be unique.
- Email should be normalized before storage.
- Passwords must be hashed using bcrypt.
- Plain-text passwords must never be stored.
- Public registration always assigns CUSTOMER.
- Public registration must reject role assignment attempts.
- ADMIN accounts must be provisioned through a controlled process.
- A user must have one valid role.

### 4.2 Roles

Stores the roles supported by the system.

| Column      | Type      | Constraints           |
| ----------- | --------- | --------------------- |
| id          | UUID      | Primary key           |
| name        | VARCHAR   | Required, unique      |
| description | VARCHAR   | Optional              |
| createdAt   | TIMESTAMP | Default now           |
| updatedAt   | TIMESTAMP | Automatically updated |

Initial roles:

| Role name | Purpose                    |
| --------- | -------------------------- |
| ADMIN     | Administrative operations  |
| CUSTOMER  | Customer-facing operations |

Important:

The application will initially support only ADMIN and CUSTOMER.

The role name will be stored in the database rather than implemented as a hardcoded Prisma enum.

This allows authorization logic to resolve role information from persistent data.

No public role-creation functionality is included in the initial scope.

### 4.3 Permissions

Stores individual system permissions.

| Column      | Type      | Constraints      |
| ----------- | --------- | ---------------- |
| id          | UUID      | Primary key      |
| key         | VARCHAR   | Required, unique |
| description | VARCHAR   | Required         |
| createdAt   | TIMESTAMP | Default now      |

Initial permission definitions:

| Permission key       | Description              |
| -------------------- | ------------------------ |
| events\:read         | View upcoming events     |
| events\:search       | Search and filter events |
| events\:create       | Create events            |
| events\:update       | Update event details     |
| events\:delete       | Delete events            |
| events\:add_seats    | Add seats to events      |
| bookings\:create     | Book event tickets       |
| bookings\:read_own   | View own bookings        |
| bookings\:cancel_own | Cancel own bookings      |

Permission keys must be unique.

Permission definitions are inserted through a controlled seed process.

Authorization middleware must read permission assignments from the database rather than maintaining separate hardcoded permission lists.

### 4.4 RolePermission

Connects roles with permissions.

| Column       | Type | Constraints |
| ------------ | ---- | ----------- |
| roleId       | UUID | Foreign key |
| permissionId | UUID | Foreign key |

Composite primary key:

`(roleId, permissionId)`

This prevents the same permission from being assigned to the same role multiple times.

Initial permission assignment:

| Permission           | ADMIN | CUSTOMER |
| -------------------- | ----- | -------- |
| events\:read         | Yes   | Yes      |
| events\:search       | Yes   | Yes      |
| events\:create       | Yes   | No       |
| events\:update       | Yes   | No       |
| events\:delete       | Yes   | No       |
| events\:add_seats    | Yes   | No       |
| bookings\:create     | Yes   | Yes      |
| bookings\:read_own   | Yes   | Yes      |
| bookings\:cancel_own | Yes   | Yes      |

This is the initial permission configuration, not a hardcoded authorization implementation.

Changing a RolePermission database record should change the effective permission assignment without modifying individual route handlers.

### 4.5 Events

Stores all event information.

| Column         | Type          | Constraints            |
| -------------- | ------------- | ---------------------- |
| id             | UUID          | Primary key            |
| eventCode      | VARCHAR       | Required, unique       |
| name           | VARCHAR       | Required               |
| venue          | VARCHAR       | Required               |
| category       | ENUM          | Required               |
| startsAt       | TIMESTAMPTZ   | Required               |
| ticketPrice    | DECIMAL(10,2) | Required, non-negative |
| availableSeats | INTEGER       | Required, non-negative |
| createdAt      | TIMESTAMPTZ   | Default now            |
| updatedAt      | TIMESTAMPTZ   | Automatically updated  |

Initial event categories:

- CONCERT
- CONFERENCE
- SPORTS
- THEATRE

Business rules:

- Event codes must be unique.
- Event names cannot be empty.
- Ticket prices cannot be negative.
- Available seats cannot be negative.
- Past events must not be bookable.
- Event listing should return upcoming events.
- Available seats must be modified through controlled inventory operations.

The dedicated Add Seats operation must be used for increasing ticket inventory.

The normal event-update operation should not allow arbitrary inventory manipulation.

### 4.6 Bookings

Stores every successful ticket booking.

| Column      | Type          | Constraints            |
| ----------- | ------------- | ---------------------- |
| id          | UUID          | Primary key            |
| userId      | UUID          | Foreign key to User    |
| eventId     | UUID          | Foreign key to Event   |
| tickets     | INTEGER       | Required, at least 1   |
| totalPrice  | DECIMAL(10,2) | Required, non-negative |
| status      | ENUM          | CONFIRMED / CANCELLED  |
| bookedAt    | TIMESTAMPTZ   | Default now            |
| cancelledAt | TIMESTAMPTZ   | Nullable               |

Business rules:

- Every booking belongs to one authenticated user.
- Every booking references one event.
- Ticket quantity must be a whole number of at least one.
- Total price is calculated using the event price at booking time.
- Booking price must be stored as a historical snapshot.
- A cancellation must not delete the booking record.
- Cancellation must update the status and cancellation timestamp.
- Cancelled bookings must not be cancellable again.

Example:

If an event ticket costs ₹500 and a customer books three tickets:

`totalPrice = 500 × 3 = ₹1,500`

If the event price later changes to ₹600, the existing booking must still retain ₹1,500.

---

## 5. Prisma Schema

The following is the proposed initial Prisma schema.

File location:

`backend/prisma/schema.prisma`

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum EventCategory {
  CONCERT
  CONFERENCE
  SPORTS
  THEATRE
}

enum BookingStatus {
  CONFIRMED
  CANCELLED
}

model User {
  id           String    @id @default(uuid()) @db.Uuid
  name         String
  email        String    @unique
  passwordHash String
  roleId       String    @db.Uuid

  role         Role      @relation(
    fields: [roleId],
    references: [id],
    onDelete: Restrict
  )

  bookings     Booking[]

  createdAt    DateTime  @default(now()) @db.Timestamptz(3)
  updatedAt    DateTime  @updatedAt @db.Timestamptz(3)

  @@index([roleId])
  @@map("users")
}

model Role {
  id          String           @id @default(uuid()) @db.Uuid
  name        String           @unique
  description String?

  users       User[]
  permissions RolePermission[]

  createdAt   DateTime         @default(now()) @db.Timestamptz(3)
  updatedAt   DateTime         @updatedAt @db.Timestamptz(3)

  @@map("roles")
}

model Permission {
  id          String           @id @default(uuid()) @db.Uuid
  key         String           @unique
  description String

  roles       RolePermission[]

  createdAt   DateTime         @default(now()) @db.Timestamptz(3)

  @@map("permissions")
}

model RolePermission {
  roleId       String     @db.Uuid
  permissionId String     @db.Uuid

  role         Role       @relation(
    fields: [roleId],
    references: [id],
    onDelete: Cascade
  )

  permission   Permission @relation(
    fields: [permissionId],
    references: [id],
    onDelete: Cascade
  )

  @@id([roleId, permissionId])
  @@index([permissionId])
  @@map("role_permissions")
}

model Event {
  id             String        @id @default(uuid()) @db.Uuid
  eventCode      String        @unique
  name           String
  venue          String
  category       EventCategory
  startsAt       DateTime      @db.Timestamptz(3)
  ticketPrice    Decimal       @db.Decimal(10, 2)
  availableSeats Int

  bookings       Booking[]

  createdAt      DateTime      @default(now()) @db.Timestamptz(3)
  updatedAt      DateTime      @updatedAt @db.Timestamptz(3)

  @@index([startsAt])
  @@index([category, startsAt])
  @@index([ticketPrice])
  @@map("events")
}

model Booking {
  id          String        @id @default(uuid()) @db.Uuid
  userId      String        @db.Uuid
  eventId     String        @db.Uuid

  tickets     Int
  totalPrice  Decimal       @db.Decimal(10, 2)
  status      BookingStatus @default(CONFIRMED)

  bookedAt    DateTime      @default(now()) @db.Timestamptz(3)
  cancelledAt DateTime?     @db.Timestamptz(3)

  user        User          @relation(
    fields: [userId],
    references: [id],
    onDelete: Restrict
  )

  event       Event         @relation(
    fields: [eventId],
    references: [id],
    onDelete: Restrict
  )

  @@index([userId, bookedAt])
  @@index([eventId, status])
  @@map("bookings")
}
```

### Important migration constraints

Prisma's schema above defines the main types and relationships.

Additional database-level CHECK constraints should be added through a reviewed SQL migration:

```sql
ALTER TABLE "events"
ADD CONSTRAINT "events_available_seats_nonnegative"
CHECK ("availableSeats" >= 0);

ALTER TABLE "events"
ADD CONSTRAINT "events_ticket_price_nonnegative"
CHECK ("ticketPrice" >= 0);

ALTER TABLE "bookings"
ADD CONSTRAINT "bookings_tickets_positive"
CHECK ("tickets" >= 1);

ALTER TABLE "bookings"
ADD CONSTRAINT "bookings_total_price_nonnegative"
CHECK ("totalPrice" >= 0);
```

These constraints provide a final layer of protection even if an application-level validation is accidentally missed.

---

## 6. Database Indexing Strategy

Indexes will support common application queries.

| Table            | Indexed columns      | Reason                   |
| ---------------- | -------------------- | ------------------------ |
| users            | email                | Login and registration   |
| users            | roleId               | Role-based lookups       |
| roles            | name                 | Role lookup              |
| permissions      | key                  | Permission lookup        |
| role_permissions | roleId, permissionId | Permission assignments   |
| events           | eventCode            | Unique event lookup      |
| events           | startsAt             | Upcoming events          |
| events           | category, startsAt   | Category filtering       |
| events           | ticketPrice          | Price filtering          |
| bookings         | userId, bookedAt     | Customer booking history |
| bookings         | eventId, status      | Event booking queries    |

Searches using substring matching on event name or venue may require additional PostgreSQL indexing, such as trigram indexes, if performance testing shows a need.

Indexes should be justified by actual query patterns rather than added without reason.

---

## 7. Booking Transaction Design

This is one of the most important parts of the application.

The system must prevent two customers from booking the same remaining seats.

### Example concurrency scenario

Available seats: 5

Customer A requests: 4 tickets

Customer B requests: 4 tickets

Both requests arrive almost simultaneously.

Expected result:

- Only one booking succeeds.
- The other booking receives an insufficient availability error.
- Final available seats: 1.
- No negative inventory.
- No duplicate or incomplete booking records.

### Recommended booking transaction

1. Authenticate the customer.
2. Validate ticket quantity.
3. Start a database transaction.
4. Atomically decrement seats only if enough seats remain and the event has not started.
5. If the update affects zero rows, reject the booking.
6. Read the event price after acquiring the event-row update lock.
7. Calculate the total price.
8. Create the booking record.
9. Commit the transaction.

Conceptual SQL:

```sql
UPDATE "events"
SET "availableSeats" = "availableSeats" - 4
WHERE "id" = $1
  AND "availableSeats" >= 4
  AND "startsAt" > NOW();
```

If zero rows are updated, the requested booking must fail.

The booking record and inventory decrement must be in the same transaction.

If booking creation fails, the seat decrement must roll back.

This approach uses the PostgreSQL row lock acquired by the conditional update to serialize competing inventory changes.

---

## 8. Cancellation Transaction Design

Cancellation must restore inventory exactly once.

### Cancellation workflow

1. Authenticate the requesting user.
2. Find the booking and its event.
3. Verify booking ownership.
4. Acquire the event row lock.
5. Verify that the event has not started.
6. Verify the booking is still CONFIRMED.
7. Change booking status to CANCELLED.
8. Set cancelledAt.
9. Restore the ticket quantity to availableSeats.
10. Commit the transaction.

### Important concurrency rule

Two cancellation requests must never restore the same tickets twice.

The transaction must ensure that only one request can change the booking from CONFIRMED to CANCELLED.

If the booking is already cancelled, the second request must be rejected without changing inventory.

Booking creation and cancellation should follow a consistent event-first locking strategy to reduce deadlock risks.

---

## 9. Deletion and Historical Data Policy

We must preserve booking history.

Recommended policy:

| Record                     | Deletion policy                                 |
| -------------------------- | ----------------------------------------------- |
| User with bookings         | Restrict deletion                               |
| Event with bookings        | Restrict deletion                               |
| Event without bookings     | Admin may delete                                |
| Role assigned to users     | Restrict deletion                               |
| Role permission assignment | Can be changed through controlled configuration |
| Booking                    | Do not physically delete for cancellation       |

An event with existing bookings must not be physically deleted in the initial implementation.

The Admin should receive a clear explanation when deletion is blocked.

This is a proposed data-integrity policy that extends the assessment's stated requirements.

---

## 10. Dynamic RBAC Data Flow

The database-driven authorization process will work as follows:

1. User logs in.
2. Backend verifies credentials.
3. Backend issues an authenticated JWT.
4. Each protected request identifies the authenticated user.
5. Backend retrieves the user's role and effective permissions from the database.
6. Authorization middleware checks the required permission.
7. If permission is missing, the backend returns HTTP 403.
8. Frontend renders the reusable Forbidden page.

Example permission check:

```text
Required permission: events:create

Logged-in user:
  role = CUSTOMER

Effective permissions:
  events:read
  events:search
  bookings:create
  bookings:read_own
  bookings:cancel_own

Result:
  403 Forbidden
```

The frontend may use permission data to hide or disable unavailable actions, but the backend must always enforce authorization.

A JWT must not be treated as the permanent source of truth for mutable permissions. Permission changes should take effect through a defined refresh or database-backed authorization strategy.

---

## 11. Seed Data Strategy

Seed scripts will create initial system configuration.

### Required seed data

**Roles**

- ADMIN
- CUSTOMER

**Permissions**

- events\:read
- events\:search
- events\:create
- events\:update
- events\:delete
- events\:add_seats
- bookings\:create
- bookings\:read_own
- bookings\:cancel_own

**RolePermission assignments**

- Assign the initial ADMIN permissions.
- Assign the initial CUSTOMER permissions.

**Initial admin account**

The initial administrator must be provisioned securely.

Requirements:

- Read initial credentials from environment variables or an approved secret source.
- Hash the password before saving.
- Never store plaintext credentials in the repository.
- Never expose an admin registration option to public users.
- Make the seed operation safe to rerun without creating duplicate accounts or assignments.
- Do not reset an existing administrator's password unexpectedly on repeated seed runs.

### Customer data

Customers must register individually through the application.

No fixed production customer accounts should be inserted through seed scripts.

### Event data

Optional development events may be inserted through a development-only seed script.

Development fixtures must never be mistaken for real production event records.

---

## 12. Database Environment Separation

The project should use separate databases for:

| Environment | Purpose                       |
| ----------- | ----------------------------- |
| Development | Local application development |
| Test        | Automated test execution      |
| Production  | Actual application data       |

Example environment variable:

```env
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/event_booking_dev"
```

The actual credentials must be stored in local environment files and never committed to Git.

Test execution must not accidentally connect to the production database.

---

## 13. Database Migration Strategy

All schema changes must be version-controlled through Prisma Migrate.

Expected workflow:

1. Update Prisma schema.
2. Generate a migration.
3. Review the generated SQL.
4. Add required database CHECK constraints.
5. Apply the migration to development.
6. Generate Prisma Client.
7. Run database integration tests.
8. Commit the migration with the related code changes.

Do not use `prisma db push` as a substitute for reviewed, version-controlled migrations in the final submission workflow.

---

## 14. Data Integrity and Security Requirements

| ID     | Requirement                                              |
| ------ | -------------------------------------------------------- |
| DB-001 | Every user must have a valid role.                       |
| DB-002 | Every role must have a unique name.                      |
| DB-003 | Every permission must have a unique key.                 |
| DB-004 | A role-permission assignment must be unique.             |
| DB-005 | Every event must have a unique event code.               |
| DB-006 | Event ticket price must not be negative.                 |
| DB-007 | Event available seats must not be negative.              |
| DB-008 | Every booking must reference an existing user and event. |
| DB-009 | Booking ticket quantity must be at least one.            |
| DB-010 | Booking total price must be non-negative.                |
| DB-011 | Booking and seat updates must be atomic.                 |
| DB-012 | Cancellation must restore seats exactly once.            |
| DB-013 | Booking history must be retained.                        |
| DB-014 | Customer registration must never create ADMIN accounts.  |
| DB-015 | Passwords must be stored as hashes.                      |
| DB-016 | Production data must come from persistent storage.       |

---

## 15. Database Testing Requirements

The following database behaviors must be tested.

### User and RBAC

- Create a customer with CUSTOMER role.
- Create an admin through secure provisioning.
- Reject duplicate email addresses.
- Reject duplicate role names.
- Reject duplicate permission keys.
- Reject duplicate role-permission assignments.
- Verify permission assignments are read dynamically.
- Verify foreign-key integrity.

### Events

- Create an event.
- Reject duplicate event codes.
- Reject negative ticket prices.
- Reject negative available seats.
- Update event details.
- Query upcoming events.
- Filter by category and date.
- Restrict deletion when booking history exists.

### Bookings

- Create a valid booking.
- Reject zero tickets.
- Reject negative ticket quantities.
- Reject fractional ticket quantities.
- Reject quantities exceeding availability.
- Reject booking after event start.
- Verify historical booking price.
- Verify available seats decrease correctly.

### Cancellation

- Cancel a valid booking.
- Reject cancellation by another customer.
- Reject cancellation after event start.
- Reject duplicate cancellation.
- Verify seats are restored correctly.
- Verify simultaneous cancellation does not restore seats twice.

### Concurrency

Use a real PostgreSQL test database for concurrent booking and cancellation tests.

Mocked database tests alone are insufficient to verify row-locking and transaction behavior.

---

## 16. Acceptance Criteria

This document can be considered finalized when:

- [ ] ER diagram is reviewed.
- [ ] All six database models are approved.
- [ ] ADMIN and CUSTOMER role strategy is confirmed.
- [ ] Permission keys and role assignments are confirmed.
- [ ] Prisma schema is reviewed.
- [ ] Database constraints are documented.
- [ ] Indexing strategy is approved.
- [ ] Booking transaction strategy is approved.
- [ ] Cancellation transaction strategy is approved.
- [ ] Data deletion policy is approved.
- [ ] Seed-data rules are approved.
- [ ] Development and test database separation is defined.

---

## 17. Final Architecture Decisions

The following decisions form the initial database baseline:

1. PostgreSQL is the persistent database.
2. Prisma is the ORM.
3. UUIDs are used for primary keys.
4. Users reference roles through a database relationship.
5. Permissions are stored separately from roles.
6. RolePermission manages dynamic role-permission assignments.
7. Only ADMIN and CUSTOMER are provisioned initially.
8. Public registration creates CUSTOMER accounts only.
9. Admin accounts are provisioned securely.
10. Events and bookings are stored in PostgreSQL.
11. Booking prices are historical snapshots.
12. Booking and cancellation operations are transactional.
13. Seat inventory must never become negative.
14. Booking history must be retained.
15. Seed data is limited to controlled system configuration and optional development fixtures.

**Document status:** Draft for review. No database has been created, no migration has been executed, and no tests have been run at this stage.
