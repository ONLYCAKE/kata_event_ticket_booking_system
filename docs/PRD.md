# Event Ticket Booking System
## Product Requirements Document (PRD)

**Project:** Event Ticket Booking System  
**Assessment:** Incubyte – TDD Kata  
**Document Version:** 1.0  
**Status:** Draft for review  
**Development Approach:** Test-Driven Development (TDD)

---

## 1. Product Overview

### 1.1 Introduction

The Event Ticket Booking System is a full-stack web application that allows users to discover upcoming events, search and filter events, book tickets, view their booking history, and cancel eligible bookings.

The system also provides administrative functionality for managing events, updating event details, deleting events, and adding available seats.

The application consists of:
- A React-based frontend.
- A RESTful backend API.
- A PostgreSQL relational database.
- JWT-based authentication and role-based authorization.

### 1.2 Problem Statement

Traditional event booking systems need to maintain accurate ticket availability while allowing multiple users to book tickets simultaneously.

The system must prevent:
- Booking more tickets than are available.
- Duplicate event codes.
- Unauthorized administrative operations.
- Unauthorized booking cancellations.
- Duplicate cancellations.
- Incorrect seat restoration.
- Booking events that have already started.

The primary engineering challenge is maintaining data consistency and enforcing business rules throughout the booking lifecycle.

### 1.3 Product Vision

Build a secure, reliable, maintainable and responsive event booking platform that demonstrates good software engineering practices, particularly TDD, REST API design, database transaction management and frontend development.

---

## 2. Project Objectives

1. Implement secure user registration and login.
2. Provide event discovery and search functionality.
3. Allow administrators to manage events and available seats.
4. Implement a reliable ticket booking engine.
5. Prevent overselling through database-level concurrency protection.
6. Allow customers to view and cancel eligible bookings.
7. Maintain consistent booking and seat records.
8. Demonstrate Red-Green-Refactor development.
9. Provide automated tests and comprehensive documentation.
10. Transparently document AI-assisted development.

---

## 3. User Personas

### 3.1 Customer

A customer is a registered user who wants to discover events and purchase tickets.

**Goals:**
- Register and log in.
- Browse upcoming events.
- Search events using different filters.
- Book one or more tickets.
- View booking history.
- Cancel eligible bookings.

### 3.2 Administrator

An administrator manages the event inventory and event information.

**Goals:**
- Log in securely.
- Create new events.
- Update event information.
- Delete eligible events.
- Add available seats.
- Manage event inventory.

---

## 4. Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React |
| Language | TypeScript |
| Build Tool | Vite |
| Styling | Tailwind CSS |
| Backend | Node.js |
| API Framework | Express.js |
| Language | TypeScript |
| Database | PostgreSQL |
| ORM | Prisma |
| Authentication | JWT |
| Password Hashing | bcrypt |
| Validation | Zod |
| Backend Testing | Jest + Supertest |
| Frontend Testing | Jest + React Testing Library |
| Version Control | Git + GitHub |

---

## 5. Functional Requirements

### FR-01: User Registration

The system must allow users to register.

**Input:**
- Name
- Email
- Password

**Business rules:**
- Email must be unique.
- Required fields must be validated.
- Password must be securely hashed.
- Public registration must assign the USER role.

**Acceptance criteria:**
- Valid registration creates a user.
- Duplicate email registration is rejected.
- Invalid registration data is rejected.
- Password is never stored as plain text.

### FR-02: User Login

The system must authenticate registered users.

**Input:**
- Email
- Password

**Acceptance criteria:**
- Valid credentials allow login.
- Invalid credentials are rejected.
- Successful login establishes authenticated access using a JWT.
- Protected APIs reject invalid or missing authentication.

### FR-03: Event Creation

Only administrators can create events.

**Required event fields:**
- Unique ID
- Unique event code
- Event name
- Venue
- Category
- Date and time
- Ticket price
- Available seats

**Supported categories initially include:**
- Concert
- Conference
- Sports
- Theatre

**Acceptance criteria:**
- Valid events are created.
- Duplicate event codes are rejected.
- Invalid fields are rejected.
- Non-administrators cannot create events.

### FR-04: View Upcoming Events

Authenticated users can view upcoming events.

**Acceptance criteria:**
- Upcoming events are returned.
- Past events are excluded from the upcoming list.
- Sold-out upcoming events may still be displayed.
- Each event displays its availability and ticket price.

### FR-05: Search and Filter Events

Users can search using:
- Event name.
- Venue.
- Category.
- Date range.
- Minimum price.
- Maximum price.

**Acceptance criteria:**
- Each filter works independently.
- Multiple filters can be combined.
- Invalid filter values are handled safely.
- Search results contain matching events.

### FR-06: Update Events

Only administrators can update event information.

**Acceptance criteria:**
- Existing events can be updated.
- Duplicate event codes are rejected.
- Invalid updates are rejected.
- Historical booking totals are not modified when ticket prices change.

### FR-07: Delete Events

Only administrators can delete eligible events.

**Proposed implementation policy:**
- Reject deletion when booking records exist, preserving booking history.
- Return an understandable error message.

This deletion policy is a design decision because the assessment does not specify behavior for events with existing bookings.

### FR-08: Add Seats

Only administrators can increase available seats.

**Input:**
- Number of additional seats.

**Acceptance criteria:**
- Seats must be a positive whole number.
- Available seats increase by the specified amount.
- Invalid values are rejected.
- Unauthorized requests are rejected.

### FR-09: Book Tickets

Authenticated users can book tickets for upcoming events.

**Input:**
- Event ID.
- Number of tickets.

**Business rules:**
- Ticket count must be a whole number.
- Minimum ticket count is one.
- Requested tickets cannot exceed available seats.
- Past or started events cannot be booked.
- Successful booking reduces available seats.
- Invalid booking requests must not change available seats.

**Booking record must include:**
- Booking ID.
- User ID.
- Event ID.
- Number of tickets.
- Total price.
- Booking timestamp.
- Booking status.

**Price calculation:**

Total Price = Ticket Price at Booking Time × Number of Tickets.

### FR-10: My Bookings

Authenticated users can view their booking history.

**Acceptance criteria:**
- Only the logged-in user's bookings are returned.
- Confirmed and cancelled bookings remain visible.
- Booking details include event, ticket count, total price and status.

### FR-11: Cancel Booking

A user can cancel their own booking before the event starts.

**Business rules:**
- Only the booking owner can cancel.
- Only confirmed bookings can be cancelled.
- Cancellation is not permitted after the event starts.
- Cancelled tickets are restored to event availability.
- Double cancellation is rejected.

---

## 6. Non-Functional Requirements

### 6.1 Security
- Secure password hashing.
- JWT verification.
- Role-based authorization.
- Input validation.
- Environment-based secret management.
- Database constraints.
- Protection against unauthorized data access.

### 6.2 Reliability
- Booking and cancellation must be transactional.
- Failed operations must not leave partial database changes.
- Concurrent bookings must not cause overselling.
- Booking history must remain consistent.

### 6.3 Maintainability
- Layered architecture.
- Modular feature organization.
- Separation of controllers and services.
- Reusable frontend components.
- Meaningful naming conventions.
- Clear error handling.

### 6.4 Performance
- Database indexes for frequently queried fields.
- Efficient event filtering.
- Avoid unnecessary database queries.
- Appropriate pagination as the event and booking datasets grow.

### 6.5 Usability
- Responsive user interface.
- Clear validation messages.
- Loading indicators.
- Error and empty states.
- Clear booking confirmation.
- Disabled booking controls for sold-out or started events.

---

## 7. Database Requirements

The initial database will contain three main entities.

### Users
- id
- name
- email
- password
- role
- createdAt
- updatedAt

### Events
- id
- eventCode
- name
- venue
- category
- dateTime
- ticketPrice
- availableSeats
- createdAt
- updatedAt

### Bookings
- id
- userId
- eventId
- tickets
- totalPrice
- status
- bookedAt

### Relationships

- One user can have multiple bookings.
- One event can have multiple bookings.
- Each booking belongs to one user.
- Each booking belongs to one event.

### Data Integrity

- Unique email.
- Unique event code.
- Valid foreign keys.
- Positive ticket counts.
- Non-negative available seats.
- Non-negative ticket prices.
- Valid booking status.

---

## 8. API Requirements

### Authentication

| Method | Endpoint |
|---|---|
| POST | /api/auth/register |
| POST | /api/auth/login |

### Events

| Method | Endpoint | Permission |
|---|---|---|
| POST | /api/events | ADMIN |
| GET | /api/events | Authenticated |
| GET | /api/events/search | Authenticated |
| PUT | /api/events/:id | ADMIN |
| DELETE | /api/events/:id | ADMIN |

### Bookings

| Method | Endpoint | Permission |
|---|---|---|
| POST | /api/events/:id/book | Authenticated |
| POST | /api/events/:id/add-seats | ADMIN |
| GET | /api/bookings/me | Authenticated |
| POST | /api/bookings/:id/cancel | Booking owner |

The API routes follow the assessment specification. Exact request schemas and response formats will be documented in the API contract.

---

## 9. Booking Lifecycle

1. Customer logs in.
2. Customer selects an upcoming event.
3. Customer chooses the ticket quantity.
4. Backend validates the request.
5. Database transaction reserves available seats.
6. Booking total is calculated.
7. Booking record is created.
8. Transaction commits.
9. Customer receives confirmation.

If any transactional operation fails, all database changes must roll back.

### Cancellation lifecycle

1. Customer opens My Bookings.
2. Customer selects an eligible confirmed booking.
3. Backend verifies ownership.
4. Backend verifies the event has not started.
5. Booking status changes to CANCELLED.
6. Available seats are restored.
7. Transaction commits.

---

## 10. Testing Requirements

The project follows Test-Driven Development.

### Backend
- Unit testing with Jest.
- HTTP integration testing with Supertest.
- Database integration testing using PostgreSQL.
- Authentication and authorization tests.
- Booking and cancellation tests.
- Concurrency tests.

### Frontend
- Component testing with React Testing Library.
- Form validation tests.
- Event search and filtering tests.
- Booking interaction tests.
- Cancellation interaction tests.
- Role-based UI tests.

### TDD Process

RED: Write a test that fails.

GREEN: Implement the minimum code required to pass.

REFACTOR: Improve the code while keeping all tests passing.

The Git history should demonstrate this progression.

---

## 11. User Interface Requirements

### Customer Screens
1. Registration.
2. Login.
3. Upcoming Events Dashboard.
4. Event Search and Filters.
5. Ticket Booking Interface.
6. Booking Confirmation.
7. My Bookings.

### Admin Screens
1. Admin Dashboard.
2. Event Creation Form.
3. Event Update Form.
4. Event Management List.
5. Event Seat Management.

### UI Requirements
- Responsive layouts.
- Reusable components.
- Accessible form controls.
- Clear feedback.
- Disabled booking button when sold out or started.

---

## 12. Scope

### In Scope
- Authentication.
- Event management.
- Event search.
- Ticket booking.
- Booking history.
- Cancellation.
- Seat management.
- Admin authorization.
- Automated tests.
- Documentation.

### Out of Scope
Unless explicitly added later, the initial assessment does not require:
- Online payment gateway.
- Refund processing.
- QR-code ticket generation.
- Seat selection.
- Email notifications.
- SMS notifications.
- Social login.
- Event recommendations.
- Third-party ticketing integrations.

---

## 13. Assumptions and Open Decisions

The assessment does not specify every implementation detail. The following decisions will be treated as documented project policies:

1. Public registration creates USER accounts only.
2. Initial ADMIN account is provisioned through a database seed.
3. Event listing and search require authentication, following the protected-event grouping in the PDF.
4. Administrators may book as authenticated users.
5. Administrators cannot cancel another user's booking.
6. Events with booking records cannot be deleted.
7. Cancelled booking records are retained.
8. Price changes do not alter existing booking totals.
9. UTC is used for timestamp storage.
10. No payment processing is included.

These assumptions can be revised if the assessment instructions or company clarification require it.

---

## 14. Deliverables

The final submission must include:

1. Fresh Git repository or Git bundle.
2. Fully functional backend.
3. Fully functional React frontend.
4. PostgreSQL database schema and migrations.
5. Automated test suite.
6. Test execution report.
7. Comprehensive README.
8. Application screenshots.
9. Mandatory My AI Usage section.
10. Complete AI conversation history in prompts/.
11. AI co-author attribution in applicable Git commits.

Optional: deployed live application.

---

## 15. Definition of Done

The project will be considered complete when:

- All mandatory API endpoints work.
- Authentication and authorization are verified.
- Event management works.
- Search and filtering work.
- Booking business rules are enforced.
- Concurrent bookings cannot oversell inventory.
- Cancellation rules are enforced.
- Seats are correctly restored.
- Frontend workflows work.
- Automated tests pass.
- Documentation is complete.
- AI usage is transparently documented.
- The repository satisfies the submission instructions.

---

**Document Status:** Draft for engineering review.

**Source of requirements:** Incubyte TDD Kata – Event Ticket Booking System assessment.

**Implementation note:** Proposed technical decisions and assumptions are distinguished from explicitly stated assessment requirements.