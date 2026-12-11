# Event Ticket Booking System
## Document 06 – RBAC & Security Design

**Version:** 1.0  
**Status:** Draft – For Review  
**Backend:** Express.js + TypeScript  
**Database:** PostgreSQL + Prisma ORM  
**Authentication:** JWT  
**Password Hashing:** bcrypt  
**Validation:** Zod

---

# 1. Purpose

This document defines the security architecture and Role-Based Access Control (RBAC) system.

The primary objectives are:

- Secure authentication and session handling.
- Database-driven, dynamic permissions.
- Strict separation between ADMIN and CUSTOMER capabilities.
- Secure admin account provisioning.
- Booking ownership enforcement.
- Protection against unauthorized database operations.
- Reusable, dynamic Forbidden (403) experience.
- Safe handling of booking and cancellation transactions.

Security must be enforced by the backend. Frontend restrictions are only for user experience.

# 2. Security Principles

The application follows these principles:

| Principle | Implementation |
|---|---|
| Least privilege | Users receive only necessary permissions |
| Deny by default | Unapproved actions are rejected |
| Backend enforcement | API validates every protected action |
| Database-driven RBAC | Roles and permissions are stored in PostgreSQL |
| Ownership validation | Users can access only their own bookings |
| Secure authentication | JWT with secure session handling |
| Input validation | Zod validation at API boundaries |
| Data integrity | Database constraints and transactions |
| No sensitive exposure | Password hashes and secrets are never returned |
| Auditability | Important security and administrative actions can be recorded |

# 3. Role Architecture

The initial application supports exactly two roles.

## 3.1 ADMIN

Admin responsibilities:

- Create events.
- Update events.
- Delete eligible events.
- Add seats to existing events.
- View and search events.
- Book tickets.
- View their own bookings.
- Cancel their own eligible bookings.

## 3.2 CUSTOMER

Customer responsibilities:

- Register an account.
- Log in.
- View upcoming events.
- Search and filter events.
- Book tickets.
- View their own bookings.
- Cancel their own eligible bookings.

## 3.3 Role restrictions

- Public registration always creates a CUSTOMER.
- Users cannot choose their role during registration.
- ADMIN cannot be created through public registration.
- Existing users cannot update their own role.
- Role assignment is controlled by trusted administrative processes.
- The initial product scope does not include creating additional roles.

# 4. Database-Driven RBAC Design

The permission system uses three database tables.

## 4.1 Roles

Stores the available application roles.

| Field | Description |
|---|---|
| id | UUID primary key |
| name | ADMIN or CUSTOMER |
| description | Role description |
| createdAt | Creation timestamp |
| updatedAt | Last update timestamp |

Constraints:
- Role name must be unique.
- Only the two approved roles are seeded initially.
- Public users cannot create or modify roles.

## 4.2 Permissions

Stores individual application capabilities.

| Field | Description |
|---|---|
| id | UUID primary key |
| key | Unique permission identifier |
| description | Human-readable explanation |
| createdAt | Creation timestamp |

Initial permission keys:

```text
events:read
events:search
events:create
events:update
events:delete
events:add_seats

bookings:create
bookings:read_own
bookings:cancel_own
```

Permissions must not be scattered as independent hardcoded role checks throughout the application.

## 4.3 RolePermissions

Connects roles with permissions.

| Field | Description |
|---|---|
| roleId | Foreign key to Roles |
| permissionId | Foreign key to Permissions |

Use a composite unique key:

`(roleId, permissionId)`

This prevents duplicate permission assignments.

## 4.4 Entity relationship

```text
User
  |
  | roleId
  v
Role
  |
  | many-to-many
  v
RolePermission
  |
  | permissionId
  v
Permission
```

The user's role determines the permissions assigned to that role.

# 5. Initial Permission Matrix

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

The permission assignments are stored in the database.

**Important:** Event discovery endpoints are public in the current API design. Their public-access policy is separate from the authenticated permission matrix. If discovery is later changed to require authentication, the relevant permissions must be enforced on those endpoints too.

# 6. Authentication Architecture

## 6.1 Registration flow

```text
Customer
   |
   v
Submit Registration Form
   |
   v
Validate Input
   |
   v
Check Email Uniqueness
   |
   v
Hash Password using bcrypt
   |
   v
Assign CUSTOMER Role on Backend
   |
   v
Create User in PostgreSQL
   |
   v
Return Safe User Response
```

Security rules:

- Never accept roleId or role name from public registration input.
- Never store plaintext passwords.
- Never return passwordHash.
- Enforce unique email at the database level.
- Validate all registration fields.

## 6.2 Login flow

```text
User
  |
  v
Submit Email and Password
  |
  v
Find User by Email
  |
  v
Verify Password using bcrypt
  |
  v
Check Account Status
  |
  v
Generate JWT
  |
  v
Set Secure Authentication Cookie
  |
  v
Return User and Effective Permissions
```

Login failures should use a generic message such as:

`Invalid email or password`

This avoids unnecessarily revealing whether an email address exists.

## 6.3 JWT payload

The token should contain only the minimum identity and session information required.

Example:

```json
{
  "sub": "user-uuid",
  "jti": "session-uuid",
  "iat": 1799990000,
  "exp": 1800018800
}
```

Do not treat role or permission claims inside an existing JWT as the permanent source of authorization.

The backend obtains current role and permissions from the database.

## 6.4 Token security

Recommended configuration:

- HttpOnly cookie.
- Secure cookie in production.
- SameSite configured according to deployment requirements.
- Short, defined token expiration.
- Strong signing secret stored in environment variables.
- No token in localStorage.
- No token in URLs or application logs.
- CSRF protection for cookie-authenticated state-changing requests.

The implementation must define how logout invalidates or expires the session. If immediate revocation is required, use a server-validated session identifier or token revocation mechanism.

# 7. Secure Admin Provisioning

Admin registration must never be publicly available.

## 7.1 Initial admin creation

Use a controlled bootstrap or seed process.

Example:

```text
Trusted Operator
      |
      v
Run Admin Bootstrap Command
      |
      v
Read Credentials from Secure Environment
      |
      v
Validate Existing Admin
      |
      v
Hash Password
      |
      v
Create ADMIN Account
      |
      v
Admin Can Log In
```

## 7.2 Admin provisioning requirements

- No public admin registration endpoint.
- No admin role selection in registration forms.
- No hardcoded production admin password.
- Admin credentials must come from a secure secret source.
- The bootstrap process must be idempotent.
- Re-running the bootstrap must not unexpectedly reset an existing admin password.
- Admin creation must be restricted to trusted operators.
- Production seed processes must not create sample customers or sample events.

## 7.3 Admin role changes

Changing a user's role is a privileged operation.

For the initial scope:
- Role changes are not exposed through the customer-facing API.
- Role changes are performed through a controlled administrative process.
- Every change should record who performed it, what changed, and when.

# 8. Backend Authorization Architecture

Authorization is implemented through reusable Express middleware.

## 8.1 Middleware responsibilities

Recommended middleware:

| Middleware | Responsibility |
|---|---|
| authenticate | Verify JWT and identify user |
| loadUserContext | Load current user and role |
| requirePermission | Check required permission |
| validateRequest | Validate input using Zod |
| enforceBookingOwnership | Ensure booking belongs to current user |
| errorHandler | Return consistent safe API errors |

## 8.2 Request authorization flow

```text
Incoming API Request
        |
        v
Is Authentication Required?
        |
        +---- No ----> Continue Public Route
        |
        +---- Yes ---> Verify JWT
                           |
                           v
                     Load Current User
                           |
                           v
                    Load Role and Permissions
                           |
                           v
                     Permission Check
                           |
                +----------+----------+
                |                     |
              Denied               Allowed
                |                     |
                v                     v
             Return 403          Continue Request
                                      |
                                      v
                               Ownership Check
                                      |
                                      v
                               Business Logic
                                      |
                                      v
                               Database Operation
```

## 8.3 Permission middleware concept

Example:

```typescript
requirePermission("events:create")
```

The middleware should:

1. Read the authenticated user ID from the verified authentication context.
2. Load the user's current role.
3. Load permissions assigned to that role.
4. Check whether the required permission exists.
5. Reject the request if it does not.
6. Continue to the controller if authorized.

The middleware must fail closed if the permission lookup fails. A database error must never be interpreted as permission granted.

## 8.4 No scattered role checks

Avoid patterns such as:

```typescript
if (user.role === "ADMIN") {
  // Allow action
}
```

Instead, use a reusable permission check.

Role names may be used for presentation or specific business rules, but authorization should primarily be based on assigned permissions.

# 9. Booking Ownership Security

Ownership validation is mandatory.

A user must not access or cancel another user's booking by changing a UUID in the URL.

## 9.1 Secure ownership rule

The authenticated user ID must come from the verified token and server-side authentication context.

Never trust:
- userId from request body.
- userId from query parameters.
- userId supplied in URL parameters for an own-bookings operation.
- frontend role or ownership claims.

## 9.2 Booking access example

A safe booking lookup must scope the record to both:

```text
booking.id = requested booking ID
booking.userId = authenticated user ID
```

If the booking belongs to another user, return a forbidden response or a consistent not-found response according to the chosen information-disclosure policy.

Use the same policy consistently across booking endpoints.

## 9.3 Ownership test scenarios

- Customer A can view their own bookings.
- Customer A cannot view Customer B's bookings.
- Customer A can cancel their own eligible booking.
- Customer A cannot cancel Customer B's booking.
- Changing the booking UUID must not bypass ownership validation.
- An ADMIN can only view or cancel their own bookings through the own-bookings endpoints.

# 10. Dynamic Forbidden (403) Experience

The frontend must have one reusable Forbidden page.

It should not require a separate hardcoded page for every protected route.

## 10.1 API error contract

Example:

```json
{
  "success": false,
  "message": "You do not have permission to create events",
  "error": {
    "code": "FORBIDDEN",
    "requiredPermission": "events:create"
  }
}
```

## 10.2 Frontend behaviour

When the API returns HTTP 403:

1. Axios response handling identifies the error.
2. The application reads the standardized error code.
3. The user is shown the reusable Forbidden experience.
4. The page displays the safe message from the API.
5. The page offers navigation to an accessible destination.

Suggested presentation:

```text
403 – Access Denied

You don't have permission to perform this action.

Your current account does not have the required access.

[Return to Events]
```

The UI may display the required permission for development or administrative diagnostics, but it should not expose internal security details unnecessarily to customers.

## 10.3 Important distinction

- `401 Unauthorized`: The user is not authenticated or the session is invalid.
- `403 Forbidden`: The user is authenticated but does not have the required permission.
- `404 Not Found`: The requested resource does not exist or is intentionally hidden by the access policy.

The frontend should handle these states consistently.

# 11. Frontend Route Protection

Frontend route protection improves navigation and user experience. It is not a security boundary.

Recommended structure:

```text
ProtectedRoute
    |
    v
Check Authentication
    |
    +---- Not Authenticated --> Login
    |
    v
PermissionRoute
    |
    v
Check Required Permission
    |
    +---- Missing Permission --> Forbidden Page
    |
    v
Render Requested Page
```

Example conceptual usage:

```tsx
<PermissionRoute permission="events:create">
  <CreateEventPage />
</PermissionRoute>
```

Requirements:

- Fetch the current user through `/api/auth/me` when restoring a session.
- Store the effective permission set in frontend authentication context.
- Refresh user context after login or permission changes.
- Do not assume frontend permissions are always current.
- The backend must independently authorize every protected request.

# 12. Booking and Cancellation Security

## 12.1 Booking transaction

The booking service must:

1. Verify authentication and permission.
2. Validate ticket quantity.
3. Confirm the event exists and has not started.
4. Atomically reserve the requested seats only if sufficient seats remain.
5. Read the applicable ticket price consistently with the reservation.
6. Calculate the total price.
7. Create the booking record.
8. Commit the transaction.

If any step fails, the transaction must roll back.

## 12.2 Cancellation transaction

The cancellation service must:

1. Verify authentication and permission.
2. Find the booking and verify ownership.
3. Confirm the booking is still CONFIRMED.
4. Verify the event has not started.
5. Mark the booking CANCELLED.
6. Restore the reserved seats.
7. Commit both changes together.

A repeated cancellation must not restore seats a second time.

## 12.3 Concurrency requirements

Test these cases against a real PostgreSQL test database:

- Two customers try to book the final available seats.
- Two cancellation requests target the same booking simultaneously.
- An admin adds seats while customers are booking.
- Booking and cancellation occur close together.
- An event reaches its start time during a booking attempt.

The database transaction and conditional update strategy must preserve the available-seat count.

# 13. Additional Application Security

## 13.1 Password protection

- Use bcrypt with a configured work factor.
- Never log passwords.
- Never return password hashes.
- Apply password length and strength validation.
- Use generic login error messages.
- Apply rate limiting to authentication endpoints.

## 13.2 API security

- Validate every request.
- Restrict CORS to approved origins.
- Set appropriate security headers.
- Limit request body size.
- Protect cookie-based authentication against CSRF.
- Prevent mass assignment by explicitly selecting accepted fields.
- Never trust client-provided user IDs or role assignments.
- Do not expose raw Prisma errors or stack traces.

## 13.3 Environment security

Example environment variables:

```env
DATABASE_URL=
JWT_SECRET=
JWT_EXPIRES_IN=
COOKIE_SECRET=
FRONTEND_URL=
NODE_ENV=
```

Rules:
- Keep `.env` out of Git.
- Commit only a safe `.env.example`.
- Use separate development, test and production configuration.
- Use deployment secret management for production credentials.
- Never place secrets in frontend environment variables.

# 14. Audit and Security Logging

Important security events should be recorded.

Suggested events:

- Admin bootstrap or provisioning.
- Role assignment changes.
- Permission assignment changes.
- Event creation, update and deletion.
- Seat additions.
- Repeated failed login attempts.
- Unauthorized access attempts.
- Important account-status changes.

Logs should include:
- Event type.
- Actor user ID where available.
- Timestamp.
- Relevant resource ID.
- Safe outcome information.

Never log passwords, JWT values, session secrets, or unnecessary personal data.

A dedicated audit-log table is a proposed enhancement and should be added only if its scope and implementation are approved.

# 15. Security Testing Checklist

## Authentication

- [ ] Customer can register.
- [ ] Public registration cannot create ADMIN.
- [ ] Duplicate email registration is rejected.
- [ ] Invalid login is rejected.
- [ ] Invalid or expired JWT is rejected.
- [ ] Password hash is never returned.
- [ ] Logout invalidates or expires the selected session mechanism.

## RBAC

- [ ] ADMIN can create events.
- [ ] CUSTOMER cannot create events.
- [ ] ADMIN can update events.
- [ ] CUSTOMER cannot update events.
- [ ] ADMIN can delete eligible events.
- [ ] CUSTOMER cannot delete events.
- [ ] ADMIN can add seats.
- [ ] CUSTOMER cannot add seats.
- [ ] Both roles can book tickets.
- [ ] Both roles can view their own bookings.
- [ ] Both roles can cancel their own eligible bookings.
- [ ] Permission changes take effect without relying on stale JWT claims.

## Ownership

- [ ] User can access their own booking.
- [ ] User cannot access another user's booking.
- [ ] User cannot cancel another user's booking.
- [ ] Changing request IDs cannot bypass ownership checks.

## Data integrity

- [ ] Failed bookings do not deduct seats.
- [ ] Double cancellation does not restore seats twice.
- [ ] Concurrent bookings cannot oversell an event.
- [ ] Cancelled booking history remains available.
- [ ] Historical booking price remains unchanged.

## Frontend

- [ ] Unauthenticated users are redirected to login for protected routes.
- [ ] Unauthorized users see the reusable 403 experience.
- [ ] Hidden buttons do not replace backend permission enforcement.
- [ ] Invalid sessions are handled consistently.

# 16. Definition of Done

The security implementation is complete when:

- Authentication is secure and tested.
- Only the two approved roles are available initially.
- Permissions are stored in the database.
- Admin provisioning is controlled.
- Backend authorization uses current database permissions.
- Ownership checks protect every own-booking operation.
- The reusable 403 experience handles API permission errors.
- Booking and cancellation are transaction-safe.
- Security tests pass.
- Secrets and sensitive data are not exposed.

# 17. Decisions and Open Questions

The following decisions should be confirmed during implementation:

1. Final JWT cookie configuration and CSRF protection approach.
2. Whether booking ownership failures return 403 or a privacy-preserving 404.
3. Whether audit logging requires a dedicated database table in the initial release.
4. Whether session revocation must be immediate or token expiry is sufficient.
5. Whether public event discovery remains accessible to unauthenticated users.

**Document status:** Draft – Security and RBAC design prepared. No security middleware, authentication flow, database permissions, or tests have been implemented yet.