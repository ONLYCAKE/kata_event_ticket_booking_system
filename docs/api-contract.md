# Event Ticket Booking System
## Document 05 – API Contract & Endpoint Specification

**Version:** 1.0  
**Status:** Draft – For Review  
**Backend:** Node.js, Express.js, TypeScript  
**Database:** PostgreSQL with Prisma ORM  
**Authentication:** JWT  
**Validation:** Zod  
**API Base Path:** `/api`

---

# 1. Purpose

This document defines the REST API contract for the Event Ticket Booking System.

It establishes:
- API endpoints and HTTP methods.
- Request parameters and body structures.
- Response structures.
- Authentication requirements.
- Dynamic permission requirements.
- Validation rules.
- HTTP status codes.
- Standard error response format.
- Booking and cancellation behaviour.

The frontend and backend must follow the same contract.

# 2. API Design Standards

## 2.1 Base URL

Development:

`http://localhost:5000/api`

Production:

`https://your-domain.com/api`

## 2.2 General conventions

- Use RESTful HTTP methods.
- Use JSON for request and response bodies.
- Use UUIDs for database entity identifiers.
- Use ISO 8601 UTC timestamps.
- Use camelCase for JSON properties.
- Use pagination for list endpoints where appropriate.
- Never expose password hashes or sensitive authentication data.
- Validate every incoming request on the backend.

## 2.3 HTTP methods

| Method | Purpose |
|---|---|
| GET | Retrieve data |
| POST | Create a resource or perform an action |
| PUT | Update an existing resource |
| DELETE | Delete a resource |

# 3. Authentication and Authorization

## 3.1 Authentication

The system supports:
- Customer registration.
- Admin and Customer login.
- JWT-based authentication.
- Password hashing using bcrypt.

A successful login establishes an authenticated session.

**Recommended token handling:** Use a secure HttpOnly cookie with appropriate SameSite and Secure settings. If cookie-based authentication is selected, configure CSRF protection for state-changing requests.

The exact transport configuration must be finalized during implementation.

## 3.2 Roles

The system initially supports two roles:

| Role | Access |
|---|---|
| ADMIN | Event management, event discovery, booking and own bookings |
| CUSTOMER | Event discovery, booking and own bookings |

Roles and permissions are stored in the database.

The backend must check the current permissions from the database for protected requests. It must not trust role or permission values supplied by the frontend.

## 3.3 Permission keys

| Permission | ADMIN | CUSTOMER |
|---|---:|---:|
| events:read | Yes | Yes |
| events:search | Yes | Yes |
| events:create | Yes | No |
| events:update | Yes | No |
| events:delete | Yes | No |
| events:add_seats | Yes | No |
| bookings:create | Yes | Yes |
| bookings:read_own | Yes | Yes |
| bookings:cancel_own | Yes | Yes |

A permission middleware checks the required permission before allowing access.

Booking ownership must also be checked separately. Having `bookings:read_own` does not allow a user to read another user's booking.

# 4. Standard API Response Format

## 4.1 Successful response

Example:

```json
{
  "success": true,
  "message": "Events retrieved successfully",
  "data": []
}
```

## 4.2 Error response

Example:

```json
{
  "success": false,
  "message": "You do not have permission to perform this action",
  "error": {
    "code": "FORBIDDEN",
    "details": null
  }
}
```

## 4.3 Validation error

```json
{
  "success": false,
  "message": "Validation failed",
  "error": {
    "code": "VALIDATION_ERROR",
    "details": [
      {
        "field": "tickets",
        "message": "Tickets must be at least 1"
      }
    ]
  }
}
```

## 4.4 Pagination response

List endpoints that use pagination should follow this structure:

```json
{
  "success": true,
  "message": "Bookings retrieved successfully",
  "data": [],
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 35,
    "totalPages": 4
  }
}
```

# 5. Authentication APIs

## 5.1 Register Customer

**Endpoint:** `POST /api/auth/register`

**Access:** Public

**Purpose:** Register a new Customer account.

Request:

```json
{
  "name": "Divy",
  "email": "divy@example.com",
  "password": "StrongPassword123"
}
```

Validation:
- Name is required.
- Email must be valid.
- Email must be unique.
- Password must meet the configured password policy.
- The role must be assigned as CUSTOMER by the backend.
- The client must not be allowed to select ADMIN.

Success response – `201 Created`:

```json
{
  "success": true,
  "message": "Account created successfully",
  "data": {
    "user": {
      "id": "user-uuid",
      "name": "Divy",
      "email": "divy@example.com",
      "role": "CUSTOMER"
    }
  }
}
```

Possible errors:
- `400` – Invalid request.
- `409` – Email already registered.
- `422` – Validation failed.

## 5.2 Login

**Endpoint:** `POST /api/auth/login`

**Access:** Public

Request:

```json
{
  "email": "divy@example.com",
  "password": "StrongPassword123"
}
```

Success response – `200 OK`:

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "id": "user-uuid",
      "name": "Divy",
      "email": "divy@example.com",
      "role": "CUSTOMER",
      "permissions": [
        "events:read",
        "events:search",
        "bookings:create",
        "bookings:read_own",
        "bookings:cancel_own"
      ]
    }
  }
}
```

The authentication token is delivered using the selected secure transport mechanism. It must not be returned in an insecure URL or exposed in frontend logs.

Possible errors:
- `400` – Missing or invalid input.
- `401` – Invalid email or password.
- `403` – Account is disabled or access is blocked.

## 5.3 Current User

**Endpoint:** `GET /api/auth/me`

**Access:** Authenticated users.

**Purpose:** Retrieve the current user's profile and effective permissions.

Success response – `200 OK`:

```json
{
  "success": true,
  "message": "User profile retrieved successfully",
  "data": {
    "user": {
      "id": "user-uuid",
      "name": "Divy",
      "email": "divy@example.com",
      "role": "CUSTOMER",
      "permissions": [
        "events:read",
        "events:search",
        "bookings:create",
        "bookings:read_own",
        "bookings:cancel_own"
      ]
    }
  }
}
```

This endpoint supports frontend authentication state and permission-aware navigation.

The backend must still check current permissions on every protected operation.

# 6. Event Management APIs

## 6.1 Create Event

**Endpoint:** `POST /api/events`

**Access:** ADMIN only.

**Permission:** `events:create`

Request:

```json
{
  "eventCode": "EVT-2027-001",
  "name": "Music Festival 2027",
  "venue": "Ahmedabad Arena",
  "category": "CONCERT",
  "startsAt": "2027-03-15T18:00:00.000Z",
  "ticketPrice": 1500,
  "availableSeats": 500
}
```

Validation:
- Event code must be unique.
- Name and venue are required.
- Category must be CONCERT, CONFERENCE, SPORTS or THEATRE.
- Event date must be in the future when creating an event.
- Ticket price must be non-negative.
- Available seats must be a non-negative integer.

Success response – `201 Created`:

```json
{
  "success": true,
  "message": "Event created successfully",
  "data": {
    "event": {
      "id": "event-uuid",
      "eventCode": "EVT-2027-001",
      "name": "Music Festival 2027",
      "venue": "Ahmedabad Arena",
      "category": "CONCERT",
      "startsAt": "2027-03-15T18:00:00.000Z",
      "ticketPrice": "1500.00",
      "availableSeats": 500
    }
  }
}
```

Possible errors:
- `400` – Invalid request.
- `401` – Authentication required.
- `403` – Missing permission.
- `409` – Duplicate event code.
- `422` – Validation failed.

## 6.2 Get Upcoming Events

**Endpoint:** `GET /api/events`

**Access:** Public.

**Permission:** `events:read` is required for authenticated permission-aware access; public discovery is permitted by the agreed product scope.

**Purpose:** Retrieve upcoming events.

Optional query parameters:

`GET /api/events?page=1&limit=10&sortBy=startsAt&sortOrder=asc`

Success response – `200 OK`:

```json
{
  "success": true,
  "message": "Events retrieved successfully",
  "data": [
    {
      "id": "event-uuid",
      "eventCode": "EVT-2027-001",
      "name": "Music Festival 2027",
      "venue": "Ahmedabad Arena",
      "category": "CONCERT",
      "startsAt": "2027-03-15T18:00:00.000Z",
      "ticketPrice": "1500.00",
      "availableSeats": 500
    }
  ],
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 1,
    "totalPages": 1
  }
}
```

Rules:
- Return only upcoming events.
- Do not return deleted events.
- Use consistent sorting.
- Support pagination.

## 6.3 Search Events

**Endpoint:** `GET /api/events/search`

**Access:** Public.

**Permission:** `events:search` for authenticated permission-aware access.

Example:

`GET /api/events/search?name=music&venue=ahmedabad&category=CONCERT&minPrice=500&maxPrice=2000&startDate=2027-03-01T00:00:00.000Z&endDate=2027-03-31T23:59:59.999Z`

Supported filters:
- `name`
- `venue`
- `category`
- `startDate`
- `endDate`
- `minPrice`
- `maxPrice`
- `page`
- `limit`

All filters are optional. When multiple filters are provided, combine them using AND logic.

Success response – `200 OK`:

```json
{
  "success": true,
  "message": "Search results retrieved successfully",
  "data": [],
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 0,
    "totalPages": 0
  }
}
```

Validation:
- Category must be supported.
- Minimum price cannot exceed maximum price.
- Start date cannot be later than end date.
- Pagination values must be valid integers.

## 6.4 Update Event

**Endpoint:** `PUT /api/events/:id`

**Access:** ADMIN only.

**Permission:** `events:update`

Request:

```json
{
  "name": "Updated Music Festival",
  "venue": "New Ahmedabad Arena",
  "ticketPrice": 1800
}
```

The request may include supported editable fields such as event name, venue, category, date and ticket price.

Business rules:
- Event must exist.
- Event code remains unique if changed.
- Invalid updates must not partially modify the event.
- Event date and pricing rules must be validated.
- Existing bookings must retain their historical booking price.

Success response – `200 OK`:

```json
{
  "success": true,
  "message": "Event updated successfully",
  "data": {
    "event": {
      "id": "event-uuid",
      "name": "Updated Music Festival",
      "venue": "New Ahmedabad Arena",
      "ticketPrice": "1800.00"
    }
  }
}
```

## 6.5 Delete Event

**Endpoint:** `DELETE /api/events/:id`

**Access:** ADMIN only.

**Permission:** `events:delete`

Business rules:
- Event must exist.
- An event with booking history must not be physically deleted.
- Events with no bookings may be deleted.
- Deletion must not break historical booking records.

Success response – `200 OK`:

```json
{
  "success": true,
  "message": "Event deleted successfully",
  "data": null
}
```

Possible errors:
- `404` – Event not found.
- `409` – Event cannot be deleted because booking history exists.
- `403` – Missing permission.

## 6.6 Add Seats to Event

**Endpoint:** `POST /api/events/:id/add-seats`

**Access:** ADMIN only.

**Permission:** `events:add_seats`

Request:

```json
{
  "seats": 50
}
```

Validation:
- Seats must be a positive integer.
- Event must exist.
- Event must be eligible for seat updates.

Success response – `200 OK`:

```json
{
  "success": true,
  "message": "Seats added successfully",
  "data": {
    "eventId": "event-uuid",
    "previousSeats": 100,
    "addedSeats": 50,
    "availableSeats": 150
  }
}
```

The database update must be atomic to prevent lost updates.

# 7. Booking APIs

## 7.1 Book Event Tickets

**Endpoint:** `POST /api/events/:id/book`

**Access:** Authenticated ADMIN or CUSTOMER.

**Permission:** `bookings:create`

Request:

```json
{
  "tickets": 2
}
```

Business rules:
1. Event must exist.
2. Event must not have started.
3. Tickets must be an integer greater than or equal to one.
4. Requested tickets must not exceed available seats.
5. Seat deduction and booking creation must happen in one database transaction.
6. The booking must store the ticket price at the time of booking.
7. Failed booking attempts must not reduce available seats.

Success response – `201 Created`:

```json
{
  "success": true,
  "message": "Tickets booked successfully",
  "data": {
    "booking": {
      "id": "booking-uuid",
      "eventId": "event-uuid",
      "eventName": "Music Festival 2027",
      "tickets": 2,
      "ticketPrice": "1500.00",
      "totalPrice": "3000.00",
      "status": "CONFIRMED",
      "bookedAt": "2027-01-10T10:30:00.000Z"
    }
  }
}
```

Possible errors:
- `400` – Invalid ticket quantity.
- `401` – Authentication required.
- `403` – Missing permission.
- `404` – Event not found.
- `409` – Insufficient seats or event has already started.

## 7.2 Get My Bookings

**Endpoint:** `GET /api/bookings/me`

**Access:** Authenticated ADMIN or CUSTOMER.

**Permission:** `bookings:read_own`

Optional query parameters:

`GET /api/bookings/me?page=1&limit=10&status=CONFIRMED`

Success response – `200 OK`:

```json
{
  "success": true,
  "message": "Your bookings retrieved successfully",
  "data": [
    {
      "id": "booking-uuid",
      "event": {
        "id": "event-uuid",
        "name": "Music Festival 2027",
        "venue": "Ahmedabad Arena",
        "startsAt": "2027-03-15T18:00:00.000Z"
      },
      "tickets": 2,
      "totalPrice": "3000.00",
      "status": "CONFIRMED",
      "bookedAt": "2027-01-10T10:30:00.000Z",
      "cancelledAt": null
    }
  ],
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 1,
    "totalPages": 1
  }
}
```

Rules:
- Return only the authenticated user's bookings.
- Never accept a user ID from the client to decide whose bookings to return.
- Include confirmed and cancelled bookings.
- Preserve historical booking information.

## 7.3 Cancel Booking

**Endpoint:** `POST /api/bookings/:id/cancel`

**Access:** Authenticated ADMIN or CUSTOMER.

**Permission:** `bookings:cancel_own`

Request:

No request body is required.

Business rules:
1. Booking must exist.
2. Booking must belong to the authenticated user.
3. Booking must have CONFIRMED status.
4. Event must not have started.
5. Booking status must change to CANCELLED.
6. Cancelled tickets must be returned to available seats.
7. Status update and seat restoration must happen in one transaction.
8. Repeated cancellation must never restore seats twice.

Success response – `200 OK`:

```json
{
  "success": true,
  "message": "Booking cancelled successfully",
  "data": {
    "booking": {
      "id": "booking-uuid",
      "status": "CANCELLED",
      "cancelledAt": "2027-01-11T10:00:00.000Z"
    }
  }
}
```

Possible errors:
- `401` – Authentication required.
- `403` – Booking belongs to another user or permission is missing.
- `404` – Booking not found.
- `409` – Booking already cancelled or event has started.

# 8. API Endpoint Summary

| No. | Method | Endpoint | Access |
|---:|---|---|---|
| 1 | POST | `/api/auth/register` | Public |
| 2 | POST | `/api/auth/login` | Public |
| 3 | GET | `/api/auth/me` | Authenticated |
| 4 | POST | `/api/events` | ADMIN |
| 5 | GET | `/api/events` | Public |
| 6 | GET | `/api/events/search` | Public |
| 7 | PUT | `/api/events/:id` | ADMIN |
| 8 | DELETE | `/api/events/:id` | ADMIN |
| 9 | POST | `/api/events/:id/book` | ADMIN/CUSTOMER |
| 10 | POST | `/api/events/:id/add-seats` | ADMIN |
| 11 | GET | `/api/bookings/me` | ADMIN/CUSTOMER |
| 12 | POST | `/api/bookings/:id/cancel` | ADMIN/CUSTOMER |

**Note:** The assessment lists 11 required endpoints. `GET /api/auth/me` is an additional supporting endpoint proposed for frontend session restoration and dynamic permission loading. <FileCite ref_id="turn0file0" />

# 9. HTTP Status Code Standards

| Status | Meaning | Example |
|---|---|---|
| 200 | OK | Successful retrieval or update |
| 201 | Created | Account, event or booking created |
| 400 | Bad Request | Invalid request structure |
| 401 | Unauthorized | Missing or invalid authentication |
| 403 | Forbidden | Permission or ownership denied |
| 404 | Not Found | Event or booking does not exist |
| 409 | Conflict | Duplicate event code, insufficient seats, invalid state transition |
| 422 | Unprocessable Entity | Field validation failed |
| 500 | Internal Server Error | Unexpected backend error |

# 10. Dynamic Forbidden Response

The system must provide one reusable Forbidden (403) experience.

Example API response:

```json
{
  "success": false,
  "message": "You do not have permission to manage events",
  "error": {
    "code": "FORBIDDEN",
    "requiredPermission": "events:create"
  }
}
```

The frontend can use the error metadata to display:
- A clear access-denied message.
- The requested action.
- A safe navigation option.
- A link back to an accessible page.

The frontend must not rely on its own permission checks as the actual security boundary. The backend must enforce all permissions.

# 11. API Validation and Security Requirements

- Validate request bodies, route parameters and query parameters using Zod.
- Hash passwords using bcrypt.
- Use parameterized database operations through Prisma.
- Never expose password hashes.
- Protect all private routes using authentication middleware.
- Protect admin operations using database-backed permission checks.
- Verify booking ownership using the authenticated user's ID.
- Use database transactions for booking and cancellation.
- Avoid exposing internal database errors or stack traces.
- Apply sensible request-size limits and rate limits to authentication endpoints.
- Use secure cookie settings if cookie-based authentication is implemented.
- Configure CORS for approved frontend origins.
- Store secrets in environment variables.
- Use UTC consistently for event dates and booking timestamps.

# 12. API Testing Requirements

Every endpoint must have tests covering:

- Successful requests.
- Invalid input.
- Missing authentication.
- Insufficient permissions.
- Missing resources.
- Invalid business states.
- Database failure and transaction rollback where relevant.

Additional booking tests:
- Two users compete for the final available seats.
- A booking larger than available capacity is rejected.
- A past event cannot be booked.
- Failed bookings do not change available seats.
- Two concurrent cancellation requests do not restore seats twice.
- A user cannot cancel another user's booking.

Use Jest and Supertest for backend API tests.

# 13. Definition of Done

The API contract is ready for implementation when:

- All required endpoints are implemented.
- Request and response formats are consistent.
- Authentication is enforced correctly.
- Permissions are dynamically checked.
- Ownership checks are enforced.
- Input validation is complete.
- Booking and cancellation transactions are safe.
- API tests pass against the test database.
- API documentation matches actual implementation.
- No production endpoint depends on hardcoded application data.

# 14. Open Decisions Before Implementation

The following details should be finalized before or during the relevant implementation phase:

1. Whether public event discovery should remain available without authentication. This draft allows it.
2. Whether event deletion should be restricted to events without any booking history. This draft requires that restriction.
3. Exact cookie and CSRF configuration for JWT authentication.
4. Pagination defaults and maximum page size.
5. Whether event updates are allowed after bookings exist, and which fields may change.

**Document status:** Draft – API contract prepared. No endpoints have been implemented or tested yet.# Event Ticket Booking System
## Document 05 – API Contract & Endpoint Specification

**Version:** 1.0  
**Status:** Draft – For Review  
**Backend:** Node.js, Express.js, TypeScript  
**Database:** PostgreSQL with Prisma ORM  
**Authentication:** JWT  
**Validation:** Zod  
**API Base Path:** `/api`

---

# 1. Purpose

This document defines the REST API contract for the Event Ticket Booking System.

It establishes:
- API endpoints and HTTP methods.
- Request parameters and body structures.
- Response structures.
- Authentication requirements.
- Dynamic permission requirements.
- Validation rules.
- HTTP status codes.
- Standard error response format.
- Booking and cancellation behaviour.

The frontend and backend must follow the same contract.

# 2. API Design Standards

## 2.1 Base URL

Development:

`http://localhost:5000/api`

Production:

`https://your-domain.com/api`

## 2.2 General conventions

- Use RESTful HTTP methods.
- Use JSON for request and response bodies.
- Use UUIDs for database entity identifiers.
- Use ISO 8601 UTC timestamps.
- Use camelCase for JSON properties.
- Use pagination for list endpoints where appropriate.
- Never expose password hashes or sensitive authentication data.
- Validate every incoming request on the backend.

## 2.3 HTTP methods

| Method | Purpose |
|---|---|
| GET | Retrieve data |
| POST | Create a resource or perform an action |
| PUT | Update an existing resource |
| DELETE | Delete a resource |

# 3. Authentication and Authorization

## 3.1 Authentication

The system supports:
- Customer registration.
- Admin and Customer login.
- JWT-based authentication.
- Password hashing using bcrypt.

A successful login establishes an authenticated session.

**Recommended token handling:** Use a secure HttpOnly cookie with appropriate SameSite and Secure settings. If cookie-based authentication is selected, configure CSRF protection for state-changing requests.

The exact transport configuration must be finalized during implementation.

## 3.2 Roles

The system initially supports two roles:

| Role | Access |
|---|---|
| ADMIN | Event management, event discovery, booking and own bookings |
| CUSTOMER | Event discovery, booking and own bookings |

Roles and permissions are stored in the database.

The backend must check the current permissions from the database for protected requests. It must not trust role or permission values supplied by the frontend.

## 3.3 Permission keys

| Permission | ADMIN | CUSTOMER |
|---|---:|---:|
| events:read | Yes | Yes |
| events:search | Yes | Yes |
| events:create | Yes | No |
| events:update | Yes | No |
| events:delete | Yes | No |
| events:add_seats | Yes | No |
| bookings:create | Yes | Yes |
| bookings:read_own | Yes | Yes |
| bookings:cancel_own | Yes | Yes |

A permission middleware checks the required permission before allowing access.

Booking ownership must also be checked separately. Having `bookings:read_own` does not allow a user to read another user's booking.

# 4. Standard API Response Format

## 4.1 Successful response

Example:

```json
{
  "success": true,
  "message": "Events retrieved successfully",
  "data": []
}
```

## 4.2 Error response

Example:

```json
{
  "success": false,
  "message": "You do not have permission to perform this action",
  "error": {
    "code": "FORBIDDEN",
    "details": null
  }
}
```

## 4.3 Validation error

```json
{
  "success": false,
  "message": "Validation failed",
  "error": {
    "code": "VALIDATION_ERROR",
    "details": [
      {
        "field": "tickets",
        "message": "Tickets must be at least 1"
      }
    ]
  }
}
```

## 4.4 Pagination response

List endpoints that use pagination should follow this structure:

```json
{
  "success": true,
  "message": "Bookings retrieved successfully",
  "data": [],
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 35,
    "totalPages": 4
  }
}
```

# 5. Authentication APIs

## 5.1 Register Customer

**Endpoint:** `POST /api/auth/register`

**Access:** Public

**Purpose:** Register a new Customer account.

Request:

```json
{
  "name": "Divy",
  "email": "divy@example.com",
  "password": "StrongPassword123"
}
```

Validation:
- Name is required.
- Email must be valid.
- Email must be unique.
- Password must meet the configured password policy.
- The role must be assigned as CUSTOMER by the backend.
- The client must not be allowed to select ADMIN.

Success response – `201 Created`:

```json
{
  "success": true,
  "message": "Account created successfully",
  "data": {
    "user": {
      "id": "user-uuid",
      "name": "Divy",
      "email": "divy@example.com",
      "role": "CUSTOMER"
    }
  }
}
```

Possible errors:
- `400` – Invalid request.
- `409` – Email already registered.
- `422` – Validation failed.

## 5.2 Login

**Endpoint:** `POST /api/auth/login`

**Access:** Public

Request:

```json
{
  "email": "divy@example.com",
  "password": "StrongPassword123"
}
```

Success response – `200 OK`:

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "id": "user-uuid",
      "name": "Divy",
      "email": "divy@example.com",
      "role": "CUSTOMER",
      "permissions": [
        "events:read",
        "events:search",
        "bookings:create",
        "bookings:read_own",
        "bookings:cancel_own"
      ]
    }
  }
}
```

The authentication token is delivered using the selected secure transport mechanism. It must not be returned in an insecure URL or exposed in frontend logs.

Possible errors:
- `400` – Missing or invalid input.
- `401` – Invalid email or password.
- `403` – Account is disabled or access is blocked.

## 5.3 Current User

**Endpoint:** `GET /api/auth/me`

**Access:** Authenticated users.

**Purpose:** Retrieve the current user's profile and effective permissions.

Success response – `200 OK`:

```json
{
  "success": true,
  "message": "User profile retrieved successfully",
  "data": {
    "user": {
      "id": "user-uuid",
      "name": "Divy",
      "email": "divy@example.com",
      "role": "CUSTOMER",
      "permissions": [
        "events:read",
        "events:search",
        "bookings:create",
        "bookings:read_own",
        "bookings:cancel_own"
      ]
    }
  }
}
```

This endpoint supports frontend authentication state and permission-aware navigation.

The backend must still check current permissions on every protected operation.

# 6. Event Management APIs

## 6.1 Create Event

**Endpoint:** `POST /api/events`

**Access:** ADMIN only.

**Permission:** `events:create`

Request:

```json
{
  "eventCode": "EVT-2027-001",
  "name": "Music Festival 2027",
  "venue": "Ahmedabad Arena",
  "category": "CONCERT",
  "startsAt": "2027-03-15T18:00:00.000Z",
  "ticketPrice": 1500,
  "availableSeats": 500
}
```

Validation:
- Event code must be unique.
- Name and venue are required.
- Category must be CONCERT, CONFERENCE, SPORTS or THEATRE.
- Event date must be in the future when creating an event.
- Ticket price must be non-negative.
- Available seats must be a non-negative integer.

Success response – `201 Created`:

```json
{
  "success": true,
  "message": "Event created successfully",
  "data": {
    "event": {
      "id": "event-uuid",
      "eventCode": "EVT-2027-001",
      "name": "Music Festival 2027",
      "venue": "Ahmedabad Arena",
      "category": "CONCERT",
      "startsAt": "2027-03-15T18:00:00.000Z",
      "ticketPrice": "1500.00",
      "availableSeats": 500
    }
  }
}
```

Possible errors:
- `400` – Invalid request.
- `401` – Authentication required.
- `403` – Missing permission.
- `409` – Duplicate event code.
- `422` – Validation failed.

## 6.2 Get Upcoming Events

**Endpoint:** `GET /api/events`

**Access:** Public.

**Permission:** `events:read` is required for authenticated permission-aware access; public discovery is permitted by the agreed product scope.

**Purpose:** Retrieve upcoming events.

Optional query parameters:

`GET /api/events?page=1&limit=10&sortBy=startsAt&sortOrder=asc`

Success response – `200 OK`:

```json
{
  "success": true,
  "message": "Events retrieved successfully",
  "data": [
    {
      "id": "event-uuid",
      "eventCode": "EVT-2027-001",
      "name": "Music Festival 2027",
      "venue": "Ahmedabad Arena",
      "category": "CONCERT",
      "startsAt": "2027-03-15T18:00:00.000Z",
      "ticketPrice": "1500.00",
      "availableSeats": 500
    }
  ],
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 1,
    "totalPages": 1
  }
}
```

Rules:
- Return only upcoming events.
- Do not return deleted events.
- Use consistent sorting.
- Support pagination.

## 6.3 Search Events

**Endpoint:** `GET /api/events/search`

**Access:** Public.

**Permission:** `events:search` for authenticated permission-aware access.

Example:

`GET /api/events/search?name=music&venue=ahmedabad&category=CONCERT&minPrice=500&maxPrice=2000&startDate=2027-03-01T00:00:00.000Z&endDate=2027-03-31T23:59:59.999Z`

Supported filters:
- `name`
- `venue`
- `category`
- `startDate`
- `endDate`
- `minPrice`
- `maxPrice`
- `page`
- `limit`

All filters are optional. When multiple filters are provided, combine them using AND logic.

Success response – `200 OK`:

```json
{
  "success": true,
  "message": "Search results retrieved successfully",
  "data": [],
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 0,
    "totalPages": 0
  }
}
```

Validation:
- Category must be supported.
- Minimum price cannot exceed maximum price.
- Start date cannot be later than end date.
- Pagination values must be valid integers.

## 6.4 Update Event

**Endpoint:** `PUT /api/events/:id`

**Access:** ADMIN only.

**Permission:** `events:update`

Request:

```json
{
  "name": "Updated Music Festival",
  "venue": "New Ahmedabad Arena",
  "ticketPrice": 1800
}
```

The request may include supported editable fields such as event name, venue, category, date and ticket price.

Business rules:
- Event must exist.
- Event code remains unique if changed.
- Invalid updates must not partially modify the event.
- Event date and pricing rules must be validated.
- Existing bookings must retain their historical booking price.

Success response – `200 OK`:

```json
{
  "success": true,
  "message": "Event updated successfully",
  "data": {
    "event": {
      "id": "event-uuid",
      "name": "Updated Music Festival",
      "venue": "New Ahmedabad Arena",
      "ticketPrice": "1800.00"
    }
  }
}
```

## 6.5 Delete Event

**Endpoint:** `DELETE /api/events/:id`

**Access:** ADMIN only.

**Permission:** `events:delete`

Business rules:
- Event must exist.
- An event with booking history must not be physically deleted.
- Events with no bookings may be deleted.
- Deletion must not break historical booking records.

Success response – `200 OK`:

```json
{
  "success": true,
  "message": "Event deleted successfully",
  "data": null
}
```

Possible errors:
- `404` – Event not found.
- `409` – Event cannot be deleted because booking history exists.
- `403` – Missing permission.

## 6.6 Add Seats to Event

**Endpoint:** `POST /api/events/:id/add-seats`

**Access:** ADMIN only.

**Permission:** `events:add_seats`

Request:

```json
{
  "seats": 50
}
```

Validation:
- Seats must be a positive integer.
- Event must exist.
- Event must be eligible for seat updates.

Success response – `200 OK`:

```json
{
  "success": true,
  "message": "Seats added successfully",
  "data": {
    "eventId": "event-uuid",
    "previousSeats": 100,
    "addedSeats": 50,
    "availableSeats": 150
  }
}
```

The database update must be atomic to prevent lost updates.

# 7. Booking APIs

## 7.1 Book Event Tickets

**Endpoint:** `POST /api/events/:id/book`

**Access:** Authenticated ADMIN or CUSTOMER.

**Permission:** `bookings:create`

Request:

```json
{
  "tickets": 2
}
```

Business rules:
1. Event must exist.
2. Event must not have started.
3. Tickets must be an integer greater than or equal to one.
4. Requested tickets must not exceed available seats.
5. Seat deduction and booking creation must happen in one database transaction.
6. The booking must store the ticket price at the time of booking.
7. Failed booking attempts must not reduce available seats.

Success response – `201 Created`:

```json
{
  "success": true,
  "message": "Tickets booked successfully",
  "data": {
    "booking": {
      "id": "booking-uuid",
      "eventId": "event-uuid",
      "eventName": "Music Festival 2027",
      "tickets": 2,
      "ticketPrice": "1500.00",
      "totalPrice": "3000.00",
      "status": "CONFIRMED",
      "bookedAt": "2027-01-10T10:30:00.000Z"
    }
  }
}
```

Possible errors:
- `400` – Invalid ticket quantity.
- `401` – Authentication required.
- `403` – Missing permission.
- `404` – Event not found.
- `409` – Insufficient seats or event has already started.

## 7.2 Get My Bookings

**Endpoint:** `GET /api/bookings/me`

**Access:** Authenticated ADMIN or CUSTOMER.

**Permission:** `bookings:read_own`

Optional query parameters:

`GET /api/bookings/me?page=1&limit=10&status=CONFIRMED`

Success response – `200 OK`:

```json
{
  "success": true,
  "message": "Your bookings retrieved successfully",
  "data": [
    {
      "id": "booking-uuid",
      "event": {
        "id": "event-uuid",
        "name": "Music Festival 2027",
        "venue": "Ahmedabad Arena",
        "startsAt": "2027-03-15T18:00:00.000Z"
      },
      "tickets": 2,
      "totalPrice": "3000.00",
      "status": "CONFIRMED",
      "bookedAt": "2027-01-10T10:30:00.000Z",
      "cancelledAt": null
    }
  ],
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 1,
    "totalPages": 1
  }
}
```

Rules:
- Return only the authenticated user's bookings.
- Never accept a user ID from the client to decide whose bookings to return.
- Include confirmed and cancelled bookings.
- Preserve historical booking information.

## 7.3 Cancel Booking

**Endpoint:** `POST /api/bookings/:id/cancel`

**Access:** Authenticated ADMIN or CUSTOMER.

**Permission:** `bookings:cancel_own`

Request:

No request body is required.

Business rules:
1. Booking must exist.
2. Booking must belong to the authenticated user.
3. Booking must have CONFIRMED status.
4. Event must not have started.
5. Booking status must change to CANCELLED.
6. Cancelled tickets must be returned to available seats.
7. Status update and seat restoration must happen in one transaction.
8. Repeated cancellation must never restore seats twice.

Success response – `200 OK`:

```json
{
  "success": true,
  "message": "Booking cancelled successfully",
  "data": {
    "booking": {
      "id": "booking-uuid",
      "status": "CANCELLED",
      "cancelledAt": "2027-01-11T10:00:00.000Z"
    }
  }
}
```

Possible errors:
- `401` – Authentication required.
- `403` – Booking belongs to another user or permission is missing.
- `404` – Booking not found.
- `409` – Booking already cancelled or event has started.

# 8. API Endpoint Summary

| No. | Method | Endpoint | Access |
|---:|---|---|---|
| 1 | POST | `/api/auth/register` | Public |
| 2 | POST | `/api/auth/login` | Public |
| 3 | GET | `/api/auth/me` | Authenticated |
| 4 | POST | `/api/events` | ADMIN |
| 5 | GET | `/api/events` | Public |
| 6 | GET | `/api/events/search` | Public |
| 7 | PUT | `/api/events/:id` | ADMIN |
| 8 | DELETE | `/api/events/:id` | ADMIN |
| 9 | POST | `/api/events/:id/book` | ADMIN/CUSTOMER |
| 10 | POST | `/api/events/:id/add-seats` | ADMIN |
| 11 | GET | `/api/bookings/me` | ADMIN/CUSTOMER |
| 12 | POST | `/api/bookings/:id/cancel` | ADMIN/CUSTOMER |

**Note:** The assessment lists 11 required endpoints. `GET /api/auth/me` is an additional supporting endpoint proposed for frontend session restoration and dynamic permission loading. <FileCite ref_id="turn0file0" />

# 9. HTTP Status Code Standards

| Status | Meaning | Example |
|---|---|---|
| 200 | OK | Successful retrieval or update |
| 201 | Created | Account, event or booking created |
| 400 | Bad Request | Invalid request structure |
| 401 | Unauthorized | Missing or invalid authentication |
| 403 | Forbidden | Permission or ownership denied |
| 404 | Not Found | Event or booking does not exist |
| 409 | Conflict | Duplicate event code, insufficient seats, invalid state transition |
| 422 | Unprocessable Entity | Field validation failed |
| 500 | Internal Server Error | Unexpected backend error |

# 10. Dynamic Forbidden Response

The system must provide one reusable Forbidden (403) experience.

Example API response:

```json
{
  "success": false,
  "message": "You do not have permission to manage events",
  "error": {
    "code": "FORBIDDEN",
    "requiredPermission": "events:create"
  }
}
```

The frontend can use the error metadata to display:
- A clear access-denied message.
- The requested action.
- A safe navigation option.
- A link back to an accessible page.

The frontend must not rely on its own permission checks as the actual security boundary. The backend must enforce all permissions.

# 11. API Validation and Security Requirements

- Validate request bodies, route parameters and query parameters using Zod.
- Hash passwords using bcrypt.
- Use parameterized database operations through Prisma.
- Never expose password hashes.
- Protect all private routes using authentication middleware.
- Protect admin operations using database-backed permission checks.
- Verify booking ownership using the authenticated user's ID.
- Use database transactions for booking and cancellation.
- Avoid exposing internal database errors or stack traces.
- Apply sensible request-size limits and rate limits to authentication endpoints.
- Use secure cookie settings if cookie-based authentication is implemented.
- Configure CORS for approved frontend origins.
- Store secrets in environment variables.
- Use UTC consistently for event dates and booking timestamps.

# 12. API Testing Requirements

Every endpoint must have tests covering:

- Successful requests.
- Invalid input.
- Missing authentication.
- Insufficient permissions.
- Missing resources.
- Invalid business states.
- Database failure and transaction rollback where relevant.

Additional booking tests:
- Two users compete for the final available seats.
- A booking larger than available capacity is rejected.
- A past event cannot be booked.
- Failed bookings do not change available seats.
- Two concurrent cancellation requests do not restore seats twice.
- A user cannot cancel another user's booking.

Use Jest and Supertest for backend API tests.

# 13. Definition of Done

The API contract is ready for implementation when:

- All required endpoints are implemented.
- Request and response formats are consistent.
- Authentication is enforced correctly.
- Permissions are dynamically checked.
- Ownership checks are enforced.
- Input validation is complete.
- Booking and cancellation transactions are safe.
- API tests pass against the test database.
- API documentation matches actual implementation.
- No production endpoint depends on hardcoded application data.

# 14. Open Decisions Before Implementation

The following details should be finalized before or during the relevant implementation phase:

1. Whether public event discovery should remain available without authentication. This draft allows it.
2. Whether event deletion should be restricted to events without any booking history. This draft requires that restriction.
3. Exact cookie and CSRF configuration for JWT authentication.
4. Pagination defaults and maximum page size.
5. Whether event updates are allowed after bookings exist, and which fields may change.

**Document status:** Draft – API contract prepared. No endpoints have been implemented or tested yet.