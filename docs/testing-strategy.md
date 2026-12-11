# Testing Strategy
## Event Ticket Booking System – Incubyte Assessment

**Document Version:** 1.0  
**Status:** Draft for implementation  
**Methodology:** Test-Driven Development (TDD)

---

# 1. Purpose

This document defines the testing architecture, tools, workflows, test cases, configuration and quality standards for the Event Ticket Booking System.

The primary objective is to ensure that every important business requirement works correctly and that changes do not introduce regressions.

The project will follow Test-Driven Development, using the Red-Green-Refactor cycle.

Testing is particularly important for this application because ticket booking involves:
- Financial calculations.
- Limited ticket inventory.
- Concurrent user requests.
- Authentication and authorization.
- Transactional database operations.
- Booking cancellation and seat restoration.

# 2. Testing Technology Stack

We will use separate testing frameworks for backend and frontend development.

| Application Layer | Technology | Responsibility |
|---|---|---|
| Backend | Jest | Unit testing and test execution |
| Backend API | Supertest | HTTP integration testing |
| Frontend | Vitest | Frontend test execution |
| Frontend UI | React Testing Library | Component and interaction testing |
| DOM assertions | @testing-library/jest-dom | Readable DOM assertions |
| Backend database | PostgreSQL | Real database integration testing |
| Frontend environment | jsdom | Simulated browser DOM |

## 2.1 Why separate Jest and Vitest?

The backend uses Express.js and TypeScript.

The frontend uses React, TypeScript and Vite.

Jest is a mature backend testing framework with extensive support for mocking, assertions and coverage.

Vitest is designed to integrate naturally with Vite and supports a familiar Jest-like testing API.

Using separate frameworks gives us:
- Backend testing independence.
- Native frontend build-tool integration.
- Simpler frontend configuration.
- Appropriate testing environments for each application.
- Clear separation between frontend and backend responsibilities.

The two frameworks have similar testing syntax, which makes the project easier to understand and maintain.

# 3. Testing Architecture

We will divide testing into four major categories.

## 3.1 Unit Testing

**Purpose:** Test individual functions and business logic independently.

Backend examples:
- Calculate ticket prices.
- Validate ticket quantities.
- Validate event dates.
- Check booking eligibility.
- Validate cancellation eligibility.
- Check role permissions.

Frontend examples:
- Calculate displayed ticket totals.
- Format event dates.
- Validate form input.
- Determine whether a booking button should be disabled.

Unit tests should be fast and should not require a running application or a real database.

## 3.2 Integration Testing

**Purpose:** Verify that multiple application components work together correctly.

Backend examples:
- Express routes connect to controllers.
- Controllers call services.
- Services communicate with Prisma.
- Authentication middleware protects endpoints.
- Booking operations update PostgreSQL correctly.

Tools:
- Jest
- Supertest
- PostgreSQL test database

Integration tests will verify actual application behavior rather than testing isolated functions only.

## 3.3 Component Testing

**Purpose:** Verify that individual React components render and behave correctly.

Examples:
- Login form.
- Registration form.
- Event card.
- Search filters.
- Ticket quantity selector.
- Booking confirmation.
- Cancellation button.

Tools:
- Vitest
- React Testing Library
- jsdom

These tests will focus on what the user sees and does.

## 3.4 End-to-End Testing

**Purpose:** Verify complete user workflows across the frontend and backend.

Example:

1. Customer logs in.
2. Customer searches for an event.
3. Customer selects tickets.
4. Customer books tickets.
5. Customer views booking history.
6. Customer cancels the booking.
7. System restores available seats.

End-to-end browser testing is not part of our initial mandatory test stack. Playwright may be introduced later for a small number of critical workflows.

# 4. Testing Responsibility Matrix

| Requirement | Test type | Tool |
|---|---|---|
| User registration | Unit + API integration | Jest + Supertest |
| User login | Unit + API integration | Jest + Supertest |
| JWT verification | API integration | Jest + Supertest |
| Admin authorization | API integration | Jest + Supertest |
| Event creation | Unit + API integration | Jest + Supertest |
| Duplicate event code | Unit + API integration | Jest + Supertest |
| Event search | API integration | Jest + Supertest |
| Ticket calculation | Unit | Jest |
| Ticket booking | Unit + API integration | Jest + Supertest |
| Concurrent booking | Database integration | Jest + PostgreSQL |
| Cancellation | Unit + API integration | Jest + Supertest |
| Seat restoration | Database integration | Jest + PostgreSQL |
| Login form | Component | Vitest + RTL |
| Event cards | Component | Vitest + RTL |
| Search filters | Component | Vitest + RTL |
| Booking form | Component | Vitest + RTL |
| Sold-out button | Component | Vitest + RTL |
| Cancellation UI | Component | Vitest + RTL |

# 5. TDD Development Methodology

The entire backend business logic will follow Red-Green-Refactor.

## 5.1 RED – Write a failing test

Before writing implementation code, define the expected behavior.

Example requirement:

A customer should be able to book two tickets when at least two seats are available.

First, write the test.

```typescript
describe("Ticket Booking", () => {
  it("should confirm a valid booking", async () => {
    const result = await bookingService.bookTickets({
      userId: "user-1",
      eventId: "event-1",
      tickets: 2
    });

    expect(result.status).toBe("CONFIRMED");
    expect(result.tickets).toBe(2);
  });
});
```

Initially, this test should fail because the implementation does not exist.

## 5.2 GREEN – Implement minimum functionality

Write the minimum code needed to make the test pass.

The implementation must:
- Validate the request.
- Verify event availability.
- Reserve the seats.
- Create the booking.
- Return the confirmed booking.

Run the test again.

Expected result: PASS.

## 5.3 REFACTOR – Improve implementation

Once the test passes:
- Remove duplicated code.
- Improve naming.
- Separate responsibilities.
- Improve error handling.
- Improve transaction handling.
- Preserve existing behavior.

Run the test suite again.

All existing tests must continue to pass.

## 5.4 TDD workflow

```text
Understand requirement
        |
        v
Write failing test
        |
        v
RED - Test fails
        |
        v
Implement minimum functionality
        |
        v
GREEN - Test passes
        |
        v
Refactor implementation
        |
        v
Run regression tests
        |
        v
Commit changes
        |
        v
Next requirement
```

The Git history should demonstrate this progression, especially for backend business logic.

# 6. Backend Testing Strategy

## 6.1 Jest – Responsibilities

Jest will be responsible for:
- Executing backend tests.
- Grouping test cases.
- Assertions.
- Mocking dependencies.
- Measuring code coverage.
- Reporting test results.

Important Jest functions:

| Function | Purpose |
|---|---|
| describe() | Groups related tests |
| test() | Defines a test case |
| it() | Alternative test declaration |
| expect() | Validates expected results |
| jest.fn() | Creates mock functions |
| jest.spyOn() | Monitors or mocks methods |
| beforeEach() | Runs before each test |
| afterEach() | Runs after each test |
| beforeAll() | Runs before the test group |
| afterAll() | Runs after the test group |

## 6.2 Backend unit test structure

Example:

```text
backend/
└── src/
    └── modules/
        ├── auth/
        │   ├── auth.service.ts
        │   └── auth.service.test.ts
        │
        ├── events/
        │   ├── event.service.ts
        │   └── event.service.test.ts
        │
        └── bookings/
            ├── booking.service.ts
            └── booking.service.test.ts
```

Unit tests should isolate the service's business logic.

For example, a unit test can mock the database dependency to test how the booking service handles insufficient seats.

It should not pretend that a mocked database test proves that a real PostgreSQL transaction works.

## 6.3 Supertest – API integration testing

Supertest will send HTTP requests through the Express application.

Example:

```typescript
import request from "supertest";
import app from "../../app";

describe("POST /api/events/:id/book", () => {
  it("should book two tickets", async () => {
    const response = await request(app)
      .post("/api/events/event-1/book")
      .set("Authorization", `Bearer ${userToken}`)
      .send({
        tickets: 2
      });

    expect(response.status).toBe(201);

    expect(response.body.success).toBe(true);

    expect(response.body.data.tickets).toBe(2);
  });
});
```

This test verifies the HTTP behavior of our actual Express application.

We will export the Express application separately from the server startup logic so that Supertest can import it without requiring a manually running network server.

## 6.4 PostgreSQL integration testing

Some application behaviors cannot be reliably verified with mocked database calls.

Examples:
- Unique constraints.
- Foreign-key constraints.
- Transactions.
- Rollbacks.
- Concurrent booking requests.
- Atomic seat updates.
- Cancellation consistency.

We will maintain a dedicated test database.

Example:

```text
Development:
event_booking_dev

Testing:
event_booking_test

Production:
event_booking_prod
```

Tests must never connect to the production database.

Database tests should use isolated records, predictable fixtures and cleanup procedures.

For transactional tests, we must use actual PostgreSQL behavior.

# 7. Frontend Testing Strategy

## 7.1 Vitest – Responsibilities

Vitest will execute frontend tests.

It provides:
- Test execution.
- Assertions.
- Mock functions.
- Coverage reporting.
- TypeScript support.
- Vite configuration integration.
- Watch mode.

Its familiar API makes it easy to write tests using describe, it, expect and vi.fn.

## 7.2 React Testing Library – Responsibilities

React Testing Library will:
- Render React components.
- Find elements visible to users.
- Simulate user interactions.
- Verify UI updates.
- Check validation messages.
- Check disabled controls.

We will use:
- render()
- screen
- userEvent
- waitFor()
- within()

Prefer userEvent for realistic user interactions.

Example:

```tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect } from "vitest";

import BookingForm from "./BookingForm";

describe("BookingForm", () => {
  it("should update total when ticket quantity changes", async () => {
    const user = userEvent.setup();

    render(<BookingForm ticketPrice={1000} />);

    const quantity = screen.getByRole("spinbutton", {
      name: /tickets/i
    });

    await user.clear(quantity);
    await user.type(quantity, "2");

    expect(screen.getByText("₹2,000"))
      .toBeInTheDocument();
  });
});
```

The test verifies the actual user-visible behavior instead of depending on internal React state.

# 8. Detailed Test Cases

## 8.1 Authentication Module

### Registration

| ID | Scenario | Expected result |
|---|---|---|
| AUTH-001 | Register valid user | User created |
| AUTH-002 | Register duplicate email | Rejected |
| AUTH-003 | Missing name | Validation error |
| AUTH-004 | Missing email | Validation error |
| AUTH-005 | Invalid email format | Validation error |
| AUTH-006 | Missing password | Validation error |
| AUTH-007 | Password storage | Hashed password |
| AUTH-008 | Public registration with ADMIN role | Role cannot be escalated |

### Login

| ID | Scenario | Expected result |
|---|---|---|
| AUTH-009 | Valid credentials | Login successful |
| AUTH-010 | Incorrect password | Rejected |
| AUTH-011 | Unknown email | Rejected |
| AUTH-012 | Missing credentials | Validation error |
| AUTH-013 | Valid login | JWT generated |
| AUTH-014 | Invalid JWT | Unauthorized |
| AUTH-015 | Missing JWT | Unauthorized |

## 8.2 Event Management

| ID | Scenario | Expected result |
|---|---|---|
| EVT-001 | Admin creates valid event | Event created |
| EVT-002 | Customer creates event | Forbidden |
| EVT-003 | Duplicate event code | Conflict |
| EVT-004 | Missing event name | Validation error |
| EVT-005 | Negative ticket price | Rejected |
| EVT-006 | Negative seats | Rejected |
| EVT-007 | Update valid event | Updated |
| EVT-008 | Update with duplicate code | Conflict |
| EVT-009 | Delete eligible event | Deleted |
| EVT-010 | Delete event with bookings | Rejected under project policy |
| EVT-011 | List upcoming events | Past events excluded |
| EVT-012 | Search by event name | Matching results |
| EVT-013 | Search by venue | Matching results |
| EVT-014 | Search by category | Matching results |
| EVT-015 | Search by date range | Matching results |
| EVT-016 | Search by price range | Matching results |
| EVT-017 | Combine filters | Matching results |

## 8.3 Seat Management

| ID | Scenario | Expected result |
|---|---|---|
| SEAT-001 | Add 50 seats | Availability increases by 50 |
| SEAT-002 | Add zero seats | Rejected |
| SEAT-003 | Add negative seats | Rejected |
| SEAT-004 | Add decimal seats | Rejected |
| SEAT-005 | Customer adds seats | Forbidden |
| SEAT-006 | Event does not exist | Not found |

## 8.4 Ticket Booking

| ID | Scenario | Expected result |
|---|---|---|
| BOOK-001 | Book one ticket | Confirmed |
| BOOK-002 | Book multiple tickets | Confirmed |
| BOOK-003 | Book zero tickets | Rejected |
| BOOK-004 | Book negative tickets | Rejected |
| BOOK-005 | Book decimal tickets | Rejected |
| BOOK-006 | Request more than available | Rejected |
| BOOK-007 | Book sold-out event | Rejected |
| BOOK-008 | Book past event | Rejected |
| BOOK-009 | Book event exactly at start time | Rejected |
| BOOK-010 | Verify total price | Correct calculation |
| BOOK-011 | Verify available seats | Correct reduction |
| BOOK-012 | Verify booking record | All required data stored |
| BOOK-013 | Invalid request | Seats unchanged |
| BOOK-014 | Database failure during booking | Transaction rolled back |
| BOOK-015 | Two users compete for limited seats | No overselling |
| BOOK-016 | Event price changes during booking | Consistent captured price |

## 8.5 Booking Cancellation

| ID | Scenario | Expected result |
|---|---|---|
| CANCEL-001 | Owner cancels confirmed booking | Cancelled |
| CANCEL-002 | Different user cancels booking | Forbidden |
| CANCEL-003 | Cancel after event starts | Rejected |
| CANCEL-004 | Cancel already cancelled booking | Rejected |
| CANCEL-005 | Cancel valid booking | Seats restored |
| CANCEL-006 | Cancellation database failure | Rollback |
| CANCEL-007 | Two simultaneous cancellation requests | Seats restored once |
| CANCEL-008 | Booking does not exist | Not found |

## 8.6 Frontend Components

| ID | Scenario | Expected result |
|---|---|---|
| UI-001 | Render login form | Visible |
| UI-002 | Submit invalid login form | Validation shown |
| UI-003 | Render event cards | Event information shown |
| UI-004 | Search events | Results updated |
| UI-005 | Apply filters | Matching results shown |
| UI-006 | Select two tickets | Correct total shown |
| UI-007 | Sold-out event | Book button disabled |
| UI-008 | Started event | Book button disabled |
| UI-009 | Valid booking | Confirmation shown |
| UI-010 | Booking API failure | Error shown |
| UI-011 | Display booking history | Correct bookings shown |
| UI-012 | Cancel eligible booking | Cancellation interaction works |
| UI-013 | Customer views admin actions | Admin controls hidden |
| UI-014 | Admin views dashboard | Admin controls visible |

# 9. Important Concurrency Testing

Concurrency is a critical requirement for ticket booking.

### Scenario

An event has 5 available seats.

Two users simultaneously request 4 tickets each.

Expected result:
- One booking succeeds.
- The other booking fails due to insufficient seats.
- Final availability equals 1.
- Only one confirmed booking is created.

### Additional cancellation scenario

Two requests attempt to cancel the same booking simultaneously.

Expected result:
- Exactly one cancellation succeeds.
- The booking status becomes CANCELLED.
- Seats are restored exactly once.

### Verification

We must inspect:
- Final event seat count.
- Number of confirmed bookings.
- Booking statuses.
- Database transaction outcomes.

A passing mocked unit test is insufficient evidence for concurrency correctness. We must execute these tests against PostgreSQL.

# 10. Configuration Strategy

## 10.1 Backend Jest Configuration

Required development packages:

```bash
npm install -D jest ts-jest @types/jest supertest @types/supertest
```

Example configuration:

```typescript
// jest.config.ts

import type { Config } from "jest";

const config: Config = {
  preset: "ts-jest",

  testEnvironment: "node",

  roots: ["<rootDir>/src", "<rootDir>/tests"],

  testMatch: [
    "**/*.test.ts",
    "**/*.spec.ts"
  ],

  clearMocks: true,

  collectCoverageFrom: [
    "src/**/*.ts",
    "!src/server.ts",
    "!src/**/*.test.ts"
  ],

  coverageDirectory: "coverage",

  coverageReporters: [
    "text",
    "lcov",
    "html"
  ]
};

export default config;
```

This is a starting configuration. We will align ts-jest, TypeScript module settings and the actual project structure during setup.

## 10.2 Backend scripts

Example:

```json
{
  "scripts": {
    "test": "jest",
    "test:watch": "jest --watch",
    "test:coverage": "jest --coverage",
    "test:ci": "jest --runInBand"
  }
}
```

## 10.3 Frontend Vitest Configuration

Required development packages:

```bash
npm install -D vitest jsdom \
  @testing-library/react \
  @testing-library/jest-dom \
  @testing-library/user-event
```

Example:

```typescript
// vite.config.ts

import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],

  test: {
    globals: true,

    environment: "jsdom",

    setupFiles: "./src/test/setup.ts",

    css: true,

    coverage: {
      provider: "v8",
      reporter: [
        "text",
        "html",
        "lcov"
      ]
    }
  }
});
```

This example requires importing Vitest's `defineConfig` from `vitest/config` rather than `vite` so that the test configuration is correctly typed.

Correct import:

```typescript
import { defineConfig } from "vitest/config";
```

Frontend setup:

```typescript
// src/test/setup.ts

import "@testing-library/jest-dom/vitest";
```

## 10.4 Frontend scripts

```json
{
  "scripts": {
    "test": "vitest",
    "test:run": "vitest run",
    "test:watch": "vitest",
    "test:coverage": "vitest run --coverage"
  }
}
```

Coverage provider packages and TypeScript configurations will be installed and verified during project initialization.

# 11. Test Data and Database Isolation

Testing must not depend on unpredictable development data.

We will use:
- Dedicated test database.
- Test fixtures.
- Predictable users and events.
- Database cleanup.
- Controlled test timestamps.
- Unique test identifiers.

Example test fixture:

```typescript
const testEvent = {
  eventCode: "TEST-EVT-001",
  name: "Test Music Festival",
  venue: "Ahmedabad",
  category: "CONCERT",
  ticketPrice: 1000,
  availableSeats: 100,
  dateTime: "2027-01-01T18:00:00.000Z"
};
```

For date-sensitive tests, we will use controlled clocks or fixed timestamps instead of depending on the actual current time.

Test execution must be safe even when tests are run repeatedly.

# 12. Code Coverage Strategy

Coverage helps identify untested parts of the codebase.

It does not guarantee that the application is correct.

Proposed initial coverage goals:

| Module | Target |
|---|---:|
| Authentication services | 90% |
| Event services | 90% |
| Booking services | 95% |
| Cancellation services | 95% |
| Backend controllers | 85% |
| Frontend components | 80% |

We will prioritize:
- Business logic coverage.
- Failure scenario coverage.
- Authorization coverage.
- Transaction coverage.
- Critical user interactions.

We will not write meaningless tests just to increase the coverage percentage.

# 13. Test Execution Workflow

## Backend

```bash
# Run all backend tests
npm test

# Watch mode
npm run test:watch

# Coverage report
npm run test:coverage
```

## Frontend

```bash
# Run frontend tests
npm run test:run

# Watch mode
npm run test:watch

# Coverage report
npm run test:coverage
```

## Integration workflow

1. Start the dedicated PostgreSQL test database.
2. Apply migrations.
3. Execute backend unit tests.
4. Execute API integration tests.
5. Execute database transaction tests.
6. Execute frontend component tests.
7. Generate coverage reports.
8. Verify production builds.
9. Document the final test results.

# 14. Git and TDD Commit Strategy

The commit history should demonstrate the development process.

Example:

```text
test(auth): add registration validation tests

feat(auth): implement user registration

refactor(auth): extract password hashing utility

test(events): add event creation tests

feat(events): implement event creation

test(bookings): add ticket booking test cases

feat(bookings): implement transactional ticket booking

test(bookings): add concurrent booking tests

refactor(bookings): improve inventory transaction handling
```

For AI-assisted commits, include the required co-author trailer.

Example:

```text
Co-authored-by: ChatGPT <AI@users.noreply.github.com>
```

Use the appropriate AI tool identity and document how it was used.

# 15. CI and Regression Testing

Once the project is integrated, we should run the complete test suite whenever changes are pushed.

Proposed CI stages:

1. Install dependencies.
2. Validate TypeScript.
3. Run backend tests.
4. Run frontend tests.
5. Generate coverage reports.
6. Build frontend.
7. Build backend.

The test database should be provisioned independently in the CI environment for database integration tests.

We should not deploy if critical tests fail.

# 16. Definition of Done – Testing

A feature is considered tested when:

- Requirements have corresponding test cases.
- Tests were written before implementation where TDD applies.
- RED-GREEN-REFACTOR progression is demonstrated.
- Relevant unit tests pass.
- Relevant integration tests pass.
- Database behavior is verified where applicable.
- Relevant frontend component tests pass.
- Existing regression tests continue to pass.
- No critical test failures remain.
- Test results are recorded.

---

# 17. Final Testing Architecture Decision

The project will use the following testing tools:

**Backend**
- Jest for unit testing.
- Supertest for API integration testing.
- PostgreSQL for real database integration tests.

**Frontend**
- Vitest for test execution.
- React Testing Library for component testing.
- jsdom for DOM simulation.
- @testing-library/user-event for realistic interactions.

**Optional**
- Playwright for end-to-end browser testing after core implementation.

**Methodology**
- Test-Driven Development.
- Red-Green-Refactor.
- Automated regression testing.
- Meaningful test coverage.

---

**Document Status:** Draft for implementation.

**Source requirement:** Incubyte TDD Kata – Event Ticket Booking System.

**Important distinction:** Incubyte mandates TDD, meaningful test coverage and a visible Red-Green-Refactor development history. The specific testing libraries, coverage targets and test architecture in this document are our selected implementation strategy, not technologies mandated by the company.