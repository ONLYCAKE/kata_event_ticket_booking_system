# Event Ticket Booking System
## Document 08 – Development Roadmap, Phase Breakdown & Acceptance Criteria

**Version:** 1.0  
**Status:** Draft – For Review  
**Project Type:** Full-Stack TDD Application  
**Backend:** Express.js + TypeScript  
**Database:** PostgreSQL + Prisma  
**Frontend:** React + Vite + TypeScript  
**Testing:** Jest, Supertest, Vitest, React Testing Library

---

# 1. Purpose

This document defines the complete implementation roadmap for the Event Ticket Booking System.

It translates the PRD, database design, architecture, API contract, RBAC design, UI/UX design and testing strategy into executable development phases.

The development approach must ensure:

- Requirements are implemented in a controlled sequence.
- Every feature follows Red-Green-Refactor.
- Backend and frontend responsibilities remain separated.
- Security is implemented from the beginning.
- Database integrity is maintained.
- Every phase has clear acceptance criteria.
- No phase is considered complete without verification.
- The final application satisfies the assessment requirements.

# 2. Development Principles

## 2.1 TDD – Test-Driven Development

Every feature must follow:

**RED → GREEN → REFACTOR**

1. RED: Write a test that describes the expected behaviour and confirm it fails for the expected reason.
2. GREEN: Write the minimum implementation needed to pass the test.
3. REFACTOR: Improve the implementation without breaking passing tests.

Do not write a large feature first and add tests afterward.

## 2.2 Small and verifiable changes

- Work on one task at a time.
- Avoid implementing multiple unrelated features in one task.
- Run relevant tests after every meaningful change.
- Review generated code.
- Keep commits small and descriptive.
- Never claim a task is complete without execution evidence.

## 2.3 Source of truth

The following are authoritative planning documents:

1. Product Requirements Document.
2. Database Design & Prisma Schema.
3. System Architecture & Folder Structure.
4. API Contract & Endpoint Specification.
5. RBAC & Security Design.
6. UI/UX Design System & Screen Specifications.
7. Testing Strategy.
8. This Development Roadmap.

If implementation exposes conflicting requirements, stop and document the conflict before changing the agreed design.

# 3. Overall Development Phases

<escape>
Phase 0  → Project Foundation
Phase 1  → Database & RBAC Foundation
Phase 2  → Authentication & Authorization
Phase 3  → Event Management Backend
Phase 4  → Booking Engine
Phase 5  → Cancellation & Seat Management
Phase 6  → Frontend Design System & Customer Website
Phase 7  → Admin Dashboard
Phase 8  → Frontend–Backend Integration & Quality Assurance
Phase 9  → Final Verification & Delivery
</escape>

TDD is applied throughout all phases, not just Phase 8.

# 4. Phase 0 – Project Foundation

## Objective

Establish the project structure, development environment, tooling, Git repository and coding standards.

## Tasks

### T-001: Repository Initialization
- Create a fresh project repository.
- Initialize Git.
- Create backend and frontend directories.
- Add a README.
- Add `.gitignore`.
- Create `docs/` and `prompts/` directories.

### T-002: Backend Initialization
- Initialize Node.js and TypeScript.
- Install Express.js.
- Configure TypeScript.
- Configure ESLint and Prettier.
- Create `app.ts` and `server.ts`.
- Create a basic health-check endpoint.

### T-003: Frontend Initialization
- Initialize React with Vite and TypeScript.
- Install and configure Tailwind CSS.
- Configure React Router.
- Install Lucide React.
- Configure the initial application entry point.

### T-004: Testing Infrastructure
- Configure Jest and Supertest for backend testing.
- Configure Vitest and React Testing Library for frontend testing.
- Add test scripts.
- Configure test environments.
- Confirm both test runners execute successfully.

### T-005: Development Configuration
- Create `.env.example`.
- Configure environment validation.
- Separate development, test and production settings.
- Ensure secrets are excluded from Git.

## Acceptance Criteria

- [ ] Fresh Git repository exists.
- [ ] Backend starts successfully.
- [ ] Frontend starts successfully.
- [ ] Health-check endpoint works.
- [ ] Backend test runner works.
- [ ] Frontend test runner works.
- [ ] Environment configuration is valid.
- [ ] No secrets are committed.

**Completion gate:** Both applications start and their test infrastructure runs successfully.

# 5. Phase 1 – Database & RBAC Foundation

## Objective

Implement the persistent database structure and database-backed permission foundation.

## Tasks

### T-010: PostgreSQL and Prisma Setup
- Configure PostgreSQL.
- Install Prisma.
- Connect the backend to the database.
- Create Prisma configuration.
- Verify database connectivity.

### T-011: Database Schema
Implement the agreed models:

- User
- Role
- Permission
- RolePermission
- Event
- Booking

Add:
- UUID identifiers.
- Foreign keys.
- Unique constraints.
- Appropriate indexes.
- Decimal pricing.
- UTC timestamps.
- Booking and event enums.

### T-012: Database Migrations
- Create initial migration.
- Review generated SQL.
- Apply migrations.
- Verify the resulting database schema.
- Test migration execution against the test database.

### T-013: RBAC Seed
- Seed ADMIN and CUSTOMER roles.
- Seed approved permissions.
- Assign permissions according to the agreed matrix.
- Make the seed idempotent.
- Verify duplicate assignments are not created.

### T-014: Database Integrity Tests
Test:
- Unique email.
- Unique event code.
- Foreign-key relationships.
- Valid seat counts.
- Valid ticket quantities.
- Valid booking status.
- Price constraints.
- Referential integrity.

## Acceptance Criteria

- [ ] PostgreSQL connection works.
- [ ] All six agreed models exist.
- [ ] Migrations apply successfully.
- [ ] Database constraints are present.
- [ ] Two initial roles are seeded.
- [ ] Permission records are seeded.
- [ ] Role-permission relationships are correct.
- [ ] Database tests pass.

**Completion gate:** The database can be created from migrations and seeded reproducibly.

# 6. Phase 2 – Authentication & Authorization

## Objective

Implement secure registration, login, session handling and dynamic RBAC.

## Tasks

### T-020: Customer Registration
- Create registration endpoint.
- Validate request using Zod.
- Hash password using bcrypt.
- Assign CUSTOMER role server-side.
- Enforce unique email.
- Return safe user information.

### T-021: Login
- Create login endpoint.
- Verify credentials.
- Check account status.
- Generate JWT.
- Apply the agreed secure cookie and CSRF configuration.
- Return user information and effective permissions.

### T-022: Current User
- Implement `/api/auth/me`.
- Restore authenticated user context.
- Load current database permissions.

### T-023: Authentication Middleware
- Verify JWT.
- Extract authenticated user identity.
- Reject invalid and expired sessions.
- Load the current user securely.

### T-024: Dynamic Permission Middleware
- Load permissions from the database.
- Implement reusable `requirePermission`.
- Reject missing permissions.
- Fail closed when permission lookup fails.

### T-025: Admin Bootstrap
- Create controlled Admin provisioning.
- Read credentials from a secure source.
- Hash the password.
- Make provisioning idempotent.
- Prevent public Admin creation.

### T-026: Authentication and RBAC Tests
Test:
- Valid registration.
- Duplicate registration.
- Invalid login.
- Valid login.
- Invalid token.
- Expired token.
- Customer cannot perform Admin actions.
- Admin can perform permitted actions.
- Permission updates take effect.
- Admin cannot be created through public registration.

## Acceptance Criteria

- [ ] Customer registration works.
- [ ] Admin bootstrap works.
- [ ] Login works.
- [ ] Session restoration works.
- [ ] Authentication middleware works.
- [ ] Dynamic permission middleware works.
- [ ] Password hashes are never exposed.
- [ ] Unauthorized requests are rejected.
- [ ] Authentication and RBAC tests pass.

**Completion gate:** Authentication and database-driven authorization work independently of frontend visibility controls.

# 7. Phase 3 – Event Management Backend

## Objective

Implement the event discovery and Admin event management APIs.

## Tasks

### T-030: Event Module Foundation
- Create event module.
- Add event routes.
- Add event controllers.
- Add event services.
- Add repository/data-access layer where appropriate.
- Add Zod schemas.

### T-031: Create Event
- Implement `POST /api/events`.
- Require `events:create`.
- Validate event details.
- Enforce unique event code.
- Persist event.

### T-032: Get Upcoming Events
- Implement `GET /api/events`.
- Return upcoming events.
- Add pagination.
- Add consistent sorting.

### T-033: Search Events
- Implement `GET /api/events/search`.
- Support name and venue.
- Support category.
- Support date range.
- Support minimum and maximum price.
- Add pagination.
- Validate filter combinations.

### T-034: Update Event
- Implement `PUT /api/events/:id`.
- Require `events:update`.
- Validate editable fields.
- Preserve historical booking prices.

### T-035: Delete Event
- Implement `DELETE /api/events/:id`.
- Require `events:delete`.
- Prevent deletion when booking history exists.
- Return consistent conflict errors.

### T-036: Event API Tests
Test:
- Admin event creation.
- Customer event creation denial.
- Event listing.
- Upcoming-event filtering.
- Event search.
- Invalid filters.
- Duplicate event codes.
- Event update.
- Event deletion restrictions.
- Missing event handling.

## Acceptance Criteria

- [ ] Event CRUD APIs work.
- [ ] Search filters work.
- [ ] Pagination works.
- [ ] Permissions are enforced.
- [ ] Event deletion rules are enforced.
- [ ] Event API tests pass.

**Completion gate:** Event management works through the API and PostgreSQL.

# 8. Phase 4 – Booking Engine

## Objective

Implement safe ticket booking with correct seat availability and historical pricing.

## Tasks

### T-040: Booking Module Foundation
- Create booking module.
- Add booking routes.
- Add booking controllers.
- Add booking services.
- Add request validation.

### T-041: Booking Business Logic
Implement:
- Validate ticket quantity.
- Check event existence.
- Reject past or started events.
- Check seat availability.
- Calculate total price.
- Save booking.
- Associate booking with authenticated user.

### T-042: Atomic Seat Reservation
Implement a safe database transaction.

Requirements:
- Seat deduction must be conditional.
- Insufficient seats must reject the booking.
- Booking creation and seat deduction must succeed or fail together.
- Price must be captured consistently with the successful reservation.
- Concurrent requests must not oversell an event.

### T-043: Historical Price Snapshot
Store:
- Ticket quantity.
- Price per ticket at booking time.
- Total booking price.

The booking must retain its original price even if the event price changes later.

### T-044: Get My Bookings
- Implement `GET /api/bookings/me`.
- Scope results to authenticated user.
- Include booking status.
- Include event information.
- Add pagination and optional status filtering.

### T-045: Booking API Tests
Test:
- Successful booking.
- Invalid ticket quantity.
- Insufficient seats.
- Past event booking.
- Booking for a missing event.
- Booking ownership.
- Historical price.
- Failed booking rollback.
- Concurrent booking attempts.

## Acceptance Criteria

- [ ] Customers can book tickets.
- [ ] Admins can book tickets.
- [ ] Available seats are updated correctly.
- [ ] Booking records are persisted.
- [ ] Historical prices are correct.
- [ ] Users can view only their own bookings.
- [ ] Concurrent booking tests pass.
- [ ] No overselling occurs.

**Completion gate:** Booking works safely under concurrent database operations.

# 9. Phase 5 – Cancellation & Seat Management

## Objective

Implement cancellation and Admin seat additions while preserving data integrity.

## Tasks

### T-050: Cancellation API
- Implement `POST /api/bookings/:id/cancel`.
- Verify authentication.
- Verify permission.
- Verify booking ownership.
- Check booking status.
- Check event start time.

### T-051: Atomic Cancellation
- Update booking status.
- Restore seats.
- Execute both operations in one transaction.
- Prevent duplicate seat restoration.
- Handle concurrent cancellation requests.

### T-052: Add Seats API
- Implement `POST /api/events/:id/add-seats`.
- Require `events:add_seats`.
- Validate positive integer seat count.
- Update available seats atomically.
- Return updated availability.

### T-053: Cancellation and Seat Tests
Test:
- Successful cancellation.
- Another user's booking cancellation denial.
- Already-cancelled booking.
- Cancellation after event start.
- Seat restoration.
- Double cancellation.
- Concurrent cancellation.
- Customer cannot add seats.
- Admin can add seats.

## Acceptance Criteria

- [ ] Eligible bookings can be cancelled.
- [ ] Ownership is enforced.
- [ ] Seats are restored exactly once.
- [ ] Admin seat additions work.
- [ ] Invalid seat additions are rejected.
- [ ] Transaction and concurrency tests pass.

**Completion gate:** Cancellation and seat management preserve correct booking and seat counts.

# 10. Phase 6 – Frontend Design System & Customer Website

## Objective

Build the customer-facing website and reusable frontend foundations.

## Tasks

### T-060: Frontend Design Foundation
- Configure fonts.
- Configure Tailwind theme.
- Establish design tokens.
- Set up shadcn/ui.
- Configure Lucide icons.
- Establish reusable component conventions.

### T-061: Shared Components
Implement:
- Buttons.
- Inputs.
- Selects.
- Dialogs.
- Toasts.
- Badges.
- Skeletons.
- Empty states.
- Error states.
- Page headers.

### T-062: Customer Layout
- Navigation.
- Responsive header.
- Footer.
- Account menu.
- Mobile navigation.

### T-063: Event Discovery
- Hero section.
- Search bar.
- Category filters.
- Event cards.
- Upcoming event grid.
- Loading and empty states.

### T-064: Event Search
- Search by name.
- Venue filter.
- Category filter.
- Date range.
- Price range.
- Pagination.

### T-065: Event Details
- Event information.
- Quantity selector.
- Total calculation.
- Availability state.
- Booking action.

### T-066: Authentication Screens
- Login.
- Registration.
- Form validation.
- Error feedback.
- Authentication state.

### T-067: My Bookings
- Booking list.
- Booking details.
- Status badges.
- Cancellation confirmation dialog.

### T-068: Frontend Component Tests
Test:
- Form validation.
- Event cards.
- Search and filters.
- Quantity selection.
- Login and registration.
- Loading and error states.
- My Bookings.
- Cancellation dialog.

## Acceptance Criteria

- [ ] Customer pages are implemented.
- [ ] Design system is consistent.
- [ ] API data is displayed correctly.
- [ ] Forms are validated.
- [ ] Customer interactions work.
- [ ] Responsive layouts work.
- [ ] Accessibility basics are implemented.
- [ ] Component tests pass.

**Completion gate:** Customer workflows are functional against API contracts, using API integration or controlled test mocks as appropriate.

# 11. Phase 7 – Admin Dashboard

## Objective

Implement Admin event-management screens and permission-aware navigation.

## Tasks

### T-070: Admin Layout
- Admin sidebar.
- Header.
- Profile menu.
- Responsive layout.
- Permission-aware navigation.

### T-071: Admin Dashboard
- Display available summary information.
- Use real backend data.
- Provide loading, error and empty states.

If summary statistics are required, first define a dashboard API. Do not fabricate statistics from incomplete lists.

### T-072: Event Management Table
- List events.
- Search and filter.
- Pagination.
- View event details.
- Edit event.
- Delete eligible event.

### T-073: Create and Edit Event
- Event form.
- Validation.
- API integration.
- Success and error feedback.

### T-074: Add Seats
- Add-seat dialog.
- Positive integer validation.
- Updated availability.

### T-075: Admin UI Tests
Test:
- Admin navigation.
- Event management.
- Event creation.
- Event editing.
- Event deletion.
- Add seats.
- Forbidden navigation for Customers.

## Acceptance Criteria

- [ ] Admin dashboard works.
- [ ] Event CRUD screens work.
- [ ] Add Seats works.
- [ ] Admin-only navigation is enforced in the UI.
- [ ] API independently enforces permissions.
- [ ] Admin tests pass.

**Completion gate:** All required Admin event-management operations work through the UI.

# 12. Phase 8 – Frontend–Backend Integration & Quality Assurance

## Objective

Verify that all frontend and backend workflows work together.

## Tasks

### T-080: API Integration
- Configure Axios.
- Configure base URL.
- Configure authentication transport.
- Configure centralized error handling.
- Integrate authentication.
- Integrate event APIs.
- Integrate booking APIs.
- Integrate cancellation APIs.

### T-081: Authentication Integration
- Login.
- Registration.
- Session restoration.
- Logout.
- Invalid-session handling.

### T-082: Customer End-to-End Workflows
Verify:

```text
Register
   ↓
Login
   ↓
Discover Events
   ↓
Search and Filter
   ↓
View Event
   ↓
Select Tickets
   ↓
Book Tickets
   ↓
View My Bookings
   ↓
Cancel Eligible Booking
```

### T-083: Admin End-to-End Workflows
Verify:

```text
Admin Login
    ↓
Admin Dashboard
    ↓
Create Event
    ↓
View Event
    ↓
Update Event
    ↓
Add Seats
    ↓
Delete Eligible Event
```

### T-084: Security Verification
- Test Customer/Admin permissions.
- Test booking ownership.
- Test invalid tokens.
- Test 403 behaviour.
- Test frontend route protection.
- Test backend protection independently.

### T-085: Full Regression
- Run all backend tests.
- Run all frontend tests.
- Run integration tests.
- Run concurrency tests.
- Run linting.
- Run TypeScript checks.
- Run production builds.

### T-086: Defect Resolution
- Record defects.
- Prioritize critical issues.
- Fix issues.
- Add regression tests.
- Repeat verification.

## Acceptance Criteria

- [ ] Customer workflow works end to end.
- [ ] Admin workflow works end to end.
- [ ] Authentication works across frontend and backend.
- [ ] Permissions are correctly enforced.
- [ ] Booking and cancellation remain correct.
- [ ] Regression tests pass.
- [ ] Production builds succeed.

**Completion gate:** All required workflows pass integration and regression verification.

# 13. Phase 9 – Final Verification & Delivery

## Objective

Prepare the application and repository for assessment submission.

## Tasks

### T-090: Code Quality Review
- Review architecture.
- Remove unused code.
- Remove unnecessary dependencies.
- Check error handling.
- Check validation.
- Review naming conventions.
- Check TypeScript strictness.

### T-091: Security Review
- Verify secrets are not committed.
- Verify admin provisioning.
- Verify password handling.
- Verify JWT configuration.
- Verify permission enforcement.
- Verify booking ownership.
- Verify concurrency protection.

### T-092: Documentation
Prepare:
- Project README.
- Installation instructions.
- Environment setup.
- Database setup.
- Migration instructions.
- Seed instructions.
- Backend test commands.
- Frontend test commands.
- API documentation.
- Architecture overview.
- Screenshots.
- Test report.
- My AI Usage section.

### T-093: AI Usage Evidence
- Preserve the exact original AI conversation exports.
- Place them inside `prompts/`.
- Do not summarize or rewrite the required original conversation exports.
- Redact credentials, personal information and sensitive local paths where necessary.
- Identify the AI tools used.
- Add the required AI co-author trailer to AI-assisted commits, after two empty lines.

### T-094: Git Repository Review
- Verify commit history.
- Verify descriptive commit messages.
- Verify AI co-author trailers where applicable.
- Verify no credentials or unwanted generated files are committed.
- Verify the repository is ready for public access or the requested Git bundle delivery.

### T-095: Final Submission
Prepare:
- Public repository or Git bundle.
- Comprehensive README.
- Screenshots.
- Test report.
- Exact AI conversation exports.
- Optional deployment link.

## Acceptance Criteria

- [ ] Application starts using documented instructions.
- [ ] Database can be initialized from migrations.
- [ ] Required tests pass.
- [ ] Production builds pass.
- [ ] No secrets are exposed.
- [ ] README is complete.
- [ ] Screenshots are included.
- [ ] Test report is included.
- [ ] AI usage is documented.
- [ ] Required conversation exports are included.
- [ ] Git history is reviewed.
- [ ] Final submission is ready.

**Completion gate:** The project is reproducible, documented, tested and ready for assessment.

# 14. TDD Execution Rules for Every Phase

Every implementation task must follow this workflow:

## Step 1 – Understand
- Read the relevant requirements.
- Identify expected behaviour.
- Identify edge cases.
- Identify dependencies.

## Step 2 – Plan
- Identify affected files.
- Identify required tests.
- Define acceptance criteria.
- Avoid unrelated modifications.

## Step 3 – RED
- Write the failing test first.
- Run the test.
- Confirm it fails for the expected reason.

## Step 4 – GREEN
- Implement the minimum code.
- Run the test.
- Confirm it passes.

## Step 5 – REFACTOR
- Improve code structure.
- Remove duplication.
- Preserve behaviour.
- Rerun affected tests.

## Step 6 – Verify
- Run related tests.
- Run TypeScript checks.
- Run linting where configured.
- Inspect the diff.

## Step 7 – Report
Provide:
- Files created or changed.
- What was implemented.
- Tests executed.
- Actual test results.
- Remaining issues.
- Acceptance criteria status.

## Step 8 – Commit
Commit only verified work using a descriptive message.

# 15. Git Commit Convention

Use clear conventional commit messages.

Examples:

```text
chore: initialize monorepo structure

test(auth): add customer registration tests

feat(auth): implement customer registration

feat(rbac): add database-driven permission middleware

test(events): add event search integration tests

feat(events): implement event search endpoint

test(bookings): cover concurrent ticket reservations

feat(bookings): implement atomic ticket booking

feat(ui): build responsive event discovery page

fix(bookings): prevent duplicate seat restoration

docs: complete project setup and API documentation
```

## AI-assisted commit trailer

For every AI-assisted commit, include two empty lines before the trailer:

```text
feat(events): implement event creation

AI Co-authored-by: [AI Tool Name]
```

Use the exact trailer format specified in the assessment if it differs from this example. Do not falsely attribute AI assistance to work that was not AI-assisted.

# 16. Phase Completion Report Template

At the end of every phase, the AI coding assistant must provide:

```text
PHASE COMPLETION REPORT

Phase:
Status: COMPLETED / BLOCKED / PARTIALLY COMPLETED

1. Implementation Summary
2. Files Created
3. Files Modified
4. Database Changes
5. Tests Added
6. Tests Executed
7. Actual Test Results
8. TypeScript / Lint Results
9. Security Considerations
10. Acceptance Criteria
11. Known Issues
12. Recommended Next Phase
```

Do not report tests as passing if they were not executed.

# 17. Scope Control

## Required assessment scope

- Authentication and registration.
- ADMIN and CUSTOMER roles.
- Event creation, listing, searching, updating and deletion.
- Booking tickets.
- Adding seats.
- Viewing own bookings.
- Cancelling own bookings.
- Correct seat availability.
- Persistent database.
- Backend and frontend tests.
- Responsive React application.
- Documentation and AI usage evidence.

## Agreed engineering requirements

- Dynamic database-driven permissions.
- Controlled Admin provisioning.
- Secure authentication.
- Booking ownership enforcement.
- Transaction-safe booking and cancellation.
- Reusable 403 experience.
- Automated test coverage.
- Clear architecture and maintainable code.

## Optional extensions requiring approval

- System-wide Admin booking management.
- Advanced dashboard analytics.
- Dedicated audit-log database module.
- Email notifications.
- Payment gateway.
- QR-code tickets.
- Seat selection maps.
- Event reviews and ratings.

Do not implement optional extensions before the required assessment scope is complete unless they are explicitly approved.

# 18. Final Project Completion Criteria

The project is considered complete only when:

1. All required API endpoints work.
2. Authentication and RBAC work securely.
3. Admin and Customer operations work correctly.
4. Booking and cancellation preserve data integrity.
5. Concurrent booking does not oversell events.
6. The React application supports all required workflows.
7. Responsive UI works.
8. Automated tests pass.
9. Production builds succeed.
10. README and setup instructions are complete.
11. Test report is included.
12. Screenshots are included.
13. Exact required AI conversation exports are included.
14. AI usage is documented.
15. Git history and final submission are reviewed.

**Document status:** Draft – Roadmap prepared. No implementation tasks have been executed.