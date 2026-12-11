# Document 04 – System Architecture & Folder Structure

**Project:** Event Ticket Booking System  
**Version:** 1.0  
**Status:** Draft for review  
**Frontend:** React + Vite + TypeScript  
**Backend:** Node.js + Express + TypeScript  
**Database:** PostgreSQL + Prisma  
**UI:** Tailwind CSS + shadcn/ui + React Bits

---

## 1. Document Purpose

This document defines the overall software architecture of the Event Ticket Booking System.

It explains:

- How the frontend and backend communicate.
- How backend modules are organized.
- How authentication and dynamic RBAC work.
- How database operations are separated from business logic.
- How booking and cancellation workflows operate.
- How frontend pages and reusable components are organized.
- How errors, validation and security are handled.
- How the application will be tested and maintained.

The objective is to build a modular, maintainable and testable full-stack application without unnecessary architectural complexity.

## 2. Architecture Overview

We will use a layered architecture with a modular backend and component-based frontend.

### High-level architecture

```mermaid
flowchart TB
    USER["Customer / Admin"]

    subgraph FRONTEND["React Frontend"]
        UI["Pages and Components"]
        ROUTER["React Router"]
        GUARD["Authentication and Permission Guards"]
        API["API Client"]
    end

    subgraph BACKEND["Express Backend"]
        ROUTES["API Routes"]
        AUTH["Authentication Middleware"]
        RBAC["Permission Middleware"]
        VALIDATION["Request Validation"]
        CONTROLLERS["Controllers"]
        SERVICES["Business Services"]
        REPOSITORIES["Data Access Layer"]
    end

    subgraph DATABASE["PostgreSQL"]
        USERS["Users and RBAC"]
        EVENTS["Events"]
        BOOKINGS["Bookings"]
    end

    USER --> UI
    UI --> ROUTER
    ROUTER --> GUARD
    GUARD --> API
    API --> ROUTES
    ROUTES --> AUTH
    AUTH --> RBAC
    RBAC --> VALIDATION
    VALIDATION --> CONTROLLERS
    CONTROLLERS --> SERVICES
    SERVICES --> REPOSITORIES
    REPOSITORIES --> USERS
    REPOSITORIES --> EVENTS
    REPOSITORIES --> BOOKINGS
```

### Architecture responsibilities

| Layer | Responsibility |
|---|---|
| Frontend | Display screens and handle user interactions |
| API client | Communicate with backend APIs |
| Routes | Define API endpoints |
| Middleware | Authentication, permissions and validation |
| Controllers | Handle HTTP requests and responses |
| Services | Implement business logic |
| Data access | Execute database queries through Prisma |
| PostgreSQL | Persist application data |

The backend is the authority for business rules and security. Frontend restrictions are only for user experience.

---

## 3. Technology Stack

| Layer | Technology |
|---|---|
| Frontend framework | React |
| Build tool | Vite |
| Language | TypeScript |
| Routing | React Router |
| Styling | Tailwind CSS |
| UI components | shadcn/ui |
| Animations | React Bits |
| Icons | Lucide |
| Form validation | React Hook Form + Zod |
| API communication | Axios |
| Backend runtime | Node.js |
| Backend framework | Express.js |
| Database | PostgreSQL |
| ORM | Prisma |
| Authentication | JWT |
| Password hashing | bcrypt |
| Backend testing | Jest + Supertest |
| Frontend testing | Vitest + React Testing Library |
| Version control | Git |

### Technology selection principles

- Use TypeScript across frontend and backend.
- Use shared, reusable validation and type definitions where practical.
- Keep UI components independent from backend implementation details.
- Keep database queries out of controllers.
- Avoid introducing unnecessary libraries when existing tools can solve the problem.

---

## 4. Repository Structure

We will maintain a monorepo with separate frontend and backend applications.

```text
event-ticket-booking-system/
│
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   ├── migrations/
│   │   └── seed.ts
│   │
│   ├── src/
│   │   ├── config/
│   │   │   ├── env.ts
│   │   │   ├── database.ts
│   │   │   └── jwt.ts
│   │   │
│   │   ├── middleware/
│   │   │   ├── authenticate.ts
│   │   │   ├── authorize.ts
│   │   │   ├── validate.ts
│   │   │   ├── not-found.ts
│   │   │   └── error-handler.ts
│   │   │
│   │   ├── modules/
│   │   │   ├── auth/
│   │   │   │   ├── auth.routes.ts
│   │   │   │   ├── auth.controller.ts
│   │   │   │   ├── auth.service.ts
│   │   │   │   ├── auth.validation.ts
│   │   │   │   └── auth.types.ts
│   │   │   │
│   │   │   ├── users/
│   │   │   │   ├── user.routes.ts
│   │   │   │   ├── user.controller.ts
│   │   │   │   ├── user.service.ts
│   │   │   │   └── user.validation.ts
│   │   │   │
│   │   │   ├── rbac/
│   │   │   │   ├── rbac.service.ts
│   │   │   │   ├── permission.repository.ts
│   │   │   │   └── rbac.types.ts
│   │   │   │
│   │   │   ├── events/
│   │   │   │   ├── event.routes.ts
│   │   │   │   ├── event.controller.ts
│   │   │   │   ├── event.service.ts
│   │   │   │   ├── event.repository.ts
│   │   │   │   ├── event.validation.ts
│   │   │   │   └── event.types.ts
│   │   │   │
│   │   │   └── bookings/
│   │   │       ├── booking.routes.ts
│   │   │       ├── booking.controller.ts
│   │   │       ├── booking.service.ts
│   │   │       ├── booking.repository.ts
│   │   │       ├── booking.validation.ts
│   │   │       └── booking.types.ts
│   │   │
│   │   ├── shared/
│   │   │   ├── errors/
│   │   │   │   ├── app-error.ts
│   │   │   │   └── error-codes.ts
│   │   │   ├── http/
│   │   │   │   └── api-response.ts
│   │   │   ├── utils/
│   │   │   └── types/
│   │   │
│   │   ├── app.ts
│   │   └── server.ts
│   │
│   ├── tests/
│   │   ├── unit/
│   │   ├── integration/
│   │   ├── fixtures/
│   │   └── helpers/
│   │
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
│
├── frontend/
│   ├── public/
│   │
│   ├── src/
│   │   ├── app/
│   │   │   ├── App.tsx
│   │   │   ├── router.tsx
│   │   │   └── providers.tsx
│   │   │
│   │   ├── assets/
│   │   │
│   │   ├── components/
│   │   │   ├── ui/
│   │   │   ├── common/
│   │   │   ├── layout/
│   │   │   ├── events/
│   │   │   ├── bookings/
│   │   │   └── feedback/
│   │   │
│   │   ├── features/
│   │   │   ├── auth/
│   │   │   │   ├── components/
│   │   │   │   ├── hooks/
│   │   │   │   ├── services/
│   │   │   │   └── types/
│   │   │   │
│   │   │   ├── events/
│   │   │   │   ├── components/
│   │   │   │   ├── hooks/
│   │   │   │   ├── services/
│   │   │   │   └── types/
│   │   │   │
│   │   │   └── bookings/
│   │   │       ├── components/
│   │   │       ├── hooks/
│   │   │       ├── services/
│   │   │       └── types/
│   │   │
│   │   ├── pages/
│   │   │   ├── customer/
│   │   │   ├── admin/
│   │   │   └── errors/
│   │   │
│   │   ├── layouts/
│   │   │   ├── public-layout.tsx
│   │   │   ├── customer-layout.tsx
│   │   │   └── admin-layout.tsx
│   │   │
│   │   ├── routes/
│   │   │   ├── protected-route.tsx
│   │   │   └── permission-route.tsx
│   │   │
│   │   ├── context/
│   │   │   └── auth-context.tsx
│   │   │
│   │   ├── services/
│   │   │   └── api-client.ts
│   │   │
│   │   ├── hooks/
│   │   ├── lib/
│   │   ├── types/
│   │   ├── utils/
│   │   ├── styles/
│   │   └── main.tsx
│   │
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
│
├── docs/
│   ├── PRD.md
│   ├── database-design.md
│   ├── system-architecture.md
│   ├── api-contract.md
│   ├── security-design.md
│   ├── testing-strategy.md
│   └── ui-ux-design-system.md
│
├── prompts/
│   └── [complete original AI conversation exports]
│
├── README.md
├── .gitignore
└── package.json
```

This is the proposed structure. We should create folders progressively when their corresponding phase begins, rather than creating empty folders for every future feature.

---

## 5. Backend Architecture

The backend will follow a modular layered architecture.

Each module owns its routes, controllers, services, validations and relevant data access.

### 5.1 Routes

Routes define the HTTP endpoint and middleware sequence.

Example:

```typescript
router.post(
  "/",
  authenticate,
  authorize("events:create"),
  validate(createEventSchema),
  eventController.create
);
```

Responsibilities:

- Define HTTP methods and paths.
- Apply authentication middleware.
- Apply permission middleware.
- Apply request validation.
- Delegate to controllers.

Routes must not contain business logic or database queries.

### 5.2 Controllers

Controllers receive HTTP requests and return HTTP responses.

Example:

```typescript
class EventController {
  async create(req: Request, res: Response) {
    const event = await eventService.create(
      req.body
    );

    return res.status(201).json({
      success: true,
      data: event
    });
  }
}
```

Responsibilities:

- Read validated request data.
- Obtain authenticated user context where needed.
- Call the relevant service.
- Return a consistent API response.

Controllers should remain thin.

### 5.3 Services

Services implement business rules.

Examples:

- AuthService
- EventService
- BookingService
- RbacService

BookingService will handle:

- Availability checks.
- Ticket price calculation.
- Transaction execution.
- Booking creation.
- Inventory updates.

CancellationService functionality may be kept inside BookingService initially, unless the module becomes large enough to justify separation.

### 5.4 Repositories

Repositories encapsulate database access.

Example:

```typescript
class EventRepository {
  findById(id: string) {
    return prisma.event.findUnique({
      where: { id }
    });
  }

  findByEventCode(eventCode: string) {
    return prisma.event.findUnique({
      where: { eventCode }
    });
  }
}
```

Responsibilities:

- Query PostgreSQL using Prisma.
- Encapsulate frequently reused data operations.
- Keep database access out of controllers.
- Support service-level unit and integration testing.

Use repositories where they add clear separation. Avoid creating unnecessary abstraction layers around every simple Prisma operation.

---

## 6. Authentication Architecture

Authentication will use JWT-based authentication and bcrypt password hashing.

### Registration flow

```mermaid
sequenceDiagram
    participant C as Customer
    participant F as React Frontend
    participant A as Express API
    participant S as Auth Service
    participant D as PostgreSQL

    C->>F: Submit registration
    F->>A: POST /api/auth/register
    A->>A: Validate request
    A->>S: Register customer
    S->>D: Find CUSTOMER role
    S->>S: Hash password
    S->>D: Create user
    D-->>S: User created
    S-->>A: Registration result
    A-->>F: 201 Created
    F-->>C: Registration successful
```

Rules:

- Public registration always creates a CUSTOMER.
- Role ID and role name must not be accepted as trusted public input.
- The CUSTOMER role must already exist.
- Email uniqueness must be enforced by PostgreSQL.
- Passwords must be hashed before persistence.

### Login flow

```mermaid
sequenceDiagram
    participant U as User
    participant API as Express API
    participant AUTH as Auth Service
    participant DB as PostgreSQL

    U->>API: Submit email and password
    API->>AUTH: Validate credentials
    AUTH->>DB: Find user and role
    DB-->>AUTH: User record
    AUTH->>AUTH: Compare password hash
    AUTH->>AUTH: Generate JWT
    AUTH-->>API: Authentication result
    API-->>U: Token and user response
```

### JWT design

The JWT should contain only the information required to identify the authenticated account, such as:

- User ID (`sub`)
- Issued-at timestamp
- Expiration timestamp
- Token identifier if required by the chosen token lifecycle

Mutable permissions should not be treated as permanently valid JWT claims.

The initial authentication implementation should define:

- Token expiration.
- Secure signing secret.
- Token transport.
- Logout behavior.
- Refresh strategy if refresh tokens are implemented.

For browser security, prefer secure, HttpOnly cookies with appropriate SameSite and CSRF protections where applicable. If the implementation uses Authorization headers instead, token storage and XSS risks must be explicitly addressed.

---

## 7. Dynamic RBAC Architecture

Authorization will be database-driven.

### Permission middleware flow

```mermaid
flowchart TD
    A["Incoming API request"] --> B["Authenticate JWT"]
    B --> C{"Authenticated?"}
    C -->|No| D["401 Unauthorized"]
    C -->|Yes| E["Load user and role"]
    E --> F["Load effective permissions"]
    F --> G{"Required permission exists?"}
    G -->|No| H["403 Forbidden"]
    G -->|Yes| I["Continue to controller"]
```

### Example

```typescript
router.post(
  "/",
  authenticate,
  authorize("events:create"),
  eventController.create
);
```

The `authorize` middleware must:

1. Receive the required permission key.
2. Identify the authenticated user.
3. Resolve the user's current role.
4. Resolve permissions assigned to that role.
5. Allow the request if the required permission exists.
6. Otherwise return a structured 403 response.

### Permission caching

Initial implementation:

- Read current permissions from the database for protected requests.
- Do not cache permissions across requests initially.
- Consider a short-lived cache only after measuring database query overhead.
- If caching is introduced, define invalidation so permission changes do not remain stale indefinitely.

### Ownership authorization

Permissions alone are not sufficient for customer-owned records.

For booking operations:

- A customer may view only their own bookings.
- A customer may cancel only their own bookings.
- Admins may use their own booking functionality.
- Admin access to other customers' bookings must be a separately authorized operation if implemented.

The backend must enforce ownership using the authenticated user's ID, not a user ID supplied by the frontend.

---

## 8. API Request Lifecycle

All protected API requests follow this general lifecycle:

1. Receive request.
2. Authenticate user.
3. Check required permission.
4. Validate parameters, query and body.
5. Execute controller.
6. Execute service logic.
7. Access database through Prisma.
8. Return response.
9. Handle errors through centralized middleware.

The exact middleware ordering may vary for public routes, but protected business operations must not execute before authentication and authorization.

---

## 9. Frontend Architecture

The frontend will use feature-based organization.

### Feature separation

| Feature | Responsibilities |
|---|---|
| Auth | Registration, login, logout, current user |
| Events | Event listing, search, filters and details |
| Bookings | Booking, history and cancellation |
| Admin | Event management and administration |
| Common UI | Reusable controls and feedback |

### Frontend page structure

#### Public pages

- Login
- Customer Registration
- Events Discovery
- Event Details
- 403 Forbidden
- 404 Not Found

#### Customer pages

- Events Dashboard
- My Bookings
- Booking Details, if required by the final UI design

#### Admin pages

- Admin Overview
- Event Management
- Create Event
- Edit Event
- Booking Management, if included in the approved scope
- Seat Management

### Layout separation

- PublicLayout
- CustomerLayout
- AdminLayout

Each layout may have its own navigation and visual style while sharing the global design system.

---

## 10. Frontend Authentication and Route Protection

The frontend will distinguish authentication from authorization.

### ProtectedRoute

Checks whether a user is authenticated.

### PermissionRoute

Checks whether the authenticated user's effective permissions include the required permission.

Example:

```tsx
<PermissionRoute permission="events:create">
  <CreateEventPage />
</PermissionRoute>
```

These frontend checks are for navigation and presentation only.

The backend must repeat all authorization checks independently.

### Authentication states

The frontend must handle:

- Initial authentication loading.
- Authenticated user.
- Unauthenticated user.
- Expired session.
- Failed authentication.
- Insufficient permission.

Avoid rendering protected pages before authentication state has been resolved.

---

## 11. API Client and Error Handling

All API requests should use a shared Axios client.

Suggested responsibilities:

- API base URL configuration.
- Request authentication handling.
- Response parsing.
- Centralized error handling.
- Consistent timeout configuration.

### Standard success response

```json
{
  "success": true,
  "message": "Event created successfully",
  "data": {
    "id": "event-uuid",
    "name": "Technology Conference"
  }
}
```

### Standard error response

```json
{
  "success": false,
  "error": {
    "code": "FORBIDDEN",
    "message": "You do not have permission to perform this action",
    "details": {
      "requiredPermission": "events:create"
    }
  }
}
```

The exact response contract will be finalized in Document 05 – API Contract.

### HTTP status handling

| Status | Meaning | Frontend behavior |
|---|---|---|
| 200 | Successful request | Display result |
| 201 | Resource created | Display confirmation |
| 400 | Invalid request | Display validation errors |
| 401 | Not authenticated | Handle login/session |
| 403 | Not authorized | Display reusable 403 page |
| 404 | Resource not found | Display appropriate not-found state |
| 409 | Business conflict | Display conflict message |
| 422 | Semantic validation failure | Display field or business errors |
| 500 | Unexpected server error | Display safe generic error |

Do not expose database stack traces, secrets or internal implementation details to the frontend.

---

## 12. Booking and Cancellation Service Architecture

Booking and cancellation are critical business operations.

### Booking workflow

```mermaid
flowchart TD
    A["Customer requests tickets"] --> B["Authenticate user"]
    B --> C["Validate quantity"]
    C --> D["Start database transaction"]
    D --> E["Atomically reserve available seats"]
    E --> F{"Seats available and event upcoming?"}
    F -->|No| G["Reject booking"]
    F -->|Yes| H["Read current ticket price"]
    H --> I["Calculate total"]
    I --> J["Create booking record"]
    J --> K["Commit transaction"]
    K --> L["Return booking confirmation"]
```

### Cancellation workflow

```mermaid
flowchart TD
    A["Customer requests cancellation"] --> B["Authenticate user"]
    B --> C["Find booking and event"]
    C --> D["Verify ownership"]
    D --> E["Start transaction and lock event"]
    E --> F{"Booking confirmed and event upcoming?"}
    F -->|No| G["Reject cancellation"]
    F -->|Yes| H["Mark booking cancelled"]
    H --> I["Restore available seats"]
    I --> J["Commit transaction"]
    J --> K["Return cancellation confirmation"]
```

### Transaction requirements

- Seat decrement and booking creation must be atomic.
- Booking cancellation and seat restoration must be atomic.
- Concurrent booking must not oversell seats.
- Concurrent cancellation must not restore seats twice.
- Booking prices must be captured at booking time.
- Lock acquisition should follow a consistent order.

Use PostgreSQL integration tests for these guarantees.

---

## 13. UI/UX Architecture

The application will have a shared design system.

### Customer visual direction

- Premium event-discovery experience.
- Cinematic event photography.
- Plus Jakarta Sans headings.
- Inter body typography.
- Midnight navy, electric violet and warm white palette.
- Interactive event cards.
- Smooth hover and press effects.
- Responsive layouts.

### Admin visual direction

- Professional dashboard layout.
- Sidebar navigation.
- Data tables.
- Search and filters.
- Event management forms.
- Booking overview.
- Consistent design tokens.

### UI library responsibilities

| Tool | Usage |
|---|---|
| shadcn/ui | Forms, dialogs, buttons, tables, dropdowns |
| Tailwind CSS | Layout, styling and responsive behavior |
| React Bits | Carefully selected animation effects |
| Lucide | Consistent icons |

### Interaction requirements

- Event-card hover elevation and image zoom.
- Button press feedback.
- Animated category filters.
- Smooth dialogs and dropdowns.
- Loading skeletons.
- Booking success feedback.
- Empty and error states.
- Accessible keyboard focus.
- Reduced-motion support.

The UI must not use animation in ways that delay or obscure important booking actions.

Detailed styling and page specifications will be maintained in Document 08 – UI/UX Design System.

---

## 14. Error Handling Architecture

The backend will use centralized error handling.

Proposed shared errors:

- ValidationError
- AuthenticationError
- ForbiddenError
- NotFoundError
- ConflictError
- BusinessRuleError
- InternalServerError

The error handler must:

1. Identify known application errors.
2. Return the correct HTTP status.
3. Return a consistent error structure.
4. Log unexpected errors safely.
5. Avoid exposing sensitive information.
6. Preserve useful error context for debugging.

Frontend error handling should provide clear feedback without exposing internal server details.

---

## 15. Configuration and Environment Management

Frontend and backend will have separate environment configurations.

### Backend variables

```env
NODE_ENV=development
PORT=5000
DATABASE_URL=
JWT_SECRET=
JWT_EXPIRES_IN=
BCRYPT_SALT_ROUNDS=10
CLIENT_ORIGIN=http://localhost:5173
ADMIN_EMAIL=
ADMIN_PASSWORD=
```

### Frontend variables

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

Rules:

- Never commit `.env` files containing secrets.
- Maintain `.env.example` files.
- Validate environment variables during application startup.
- Never expose backend secrets through frontend variables.
- Use different secrets and database URLs across environments.
- Never use production credentials for automated tests.

---

## 16. Testing Architecture

### Backend

| Test layer | Tool | Responsibility |
|---|---|---|
| Unit tests | Jest | Services and business rules |
| API integration | Jest + Supertest | Routes, middleware and controllers |
| Database integration | Jest + real PostgreSQL | Persistence and transactions |

### Frontend

| Test layer | Tool | Responsibility |
|---|---|---|
| Component tests | Vitest | React component behavior |
| User interaction tests | React Testing Library | Forms, buttons and navigation |
| Optional browser E2E | Playwright | Full user workflows |

### Critical test areas

- Customer cannot register as ADMIN.
- ADMIN-only event operations reject CUSTOMER.
- Permission assignments are read dynamically.
- Unauthorized requests return 403.
- Customers cannot access another customer's bookings.
- Ticket availability cannot become negative.
- Concurrent bookings cannot oversell inventory.
- Cancellation cannot restore tickets twice.
- Historical booking price remains unchanged.

The detailed test cases and commands belong to Document 02 – Testing Strategy.

---

## 17. Development and Deployment Separation

The project will use independent frontend and backend processes during development.

### Local development

```text
React + Vite
http://localhost:5173

Express API
http://localhost:5000

PostgreSQL
Local database service
```

The frontend communicates with the backend using the configured API base URL.

### Production deployment

Proposed deployment structure:

- Frontend: Vercel or Netlify.
- Backend: Node.js hosting platform.
- Database: Managed PostgreSQL.

Production deployment choices will be finalized after implementation and testing.

---

## 18. Architecture Rules

The following rules are mandatory:

1. Controllers must not contain complex business logic.
2. Database queries must not be written directly inside route definitions.
3. Services must enforce business rules.
4. Backend authorization must not depend on frontend visibility.
5. Public registration must never accept an ADMIN role.
6. Customer ownership checks must use authenticated user identity.
7. Booking and cancellation must use database transactions.
8. Production business data must come from PostgreSQL.
9. API errors must use a consistent response format.
10. UI components should be reusable and accessible.
11. Environment secrets must never be committed.
12. Tests must be written before new business functionality.
13. Existing functionality must not be rewritten without justification.
14. No implementation task should silently introduce unrelated features.

---

## 19. Acceptance Criteria

- [ ] High-level architecture reviewed.
- [ ] Frontend and backend responsibilities defined.
- [ ] Monorepo structure approved.
- [ ] Backend module structure approved.
- [ ] Frontend feature structure approved.
- [ ] Authentication flow documented.
- [ ] Dynamic RBAC flow documented.
- [ ] Booking transaction flow documented.
- [ ] Cancellation transaction flow documented.
- [ ] API error handling documented.
- [ ] Environment configuration defined.
- [ ] Testing architecture aligned with Testing Strategy.
- [ ] UI/UX architecture aligned with design direction.

---

## 20. Final Architecture Decision

The Event Ticket Booking System will use a React SPA connected to a modular Express REST API.

The backend will follow a layered architecture:

**Routes → Middleware → Controllers → Services → Repositories → Prisma → PostgreSQL**

The frontend will follow a feature-based component architecture with separate public, customer and admin layouts.

Authentication will use JWT. Authorization will use database-driven RBAC. Booking and cancellation will use transactional database operations.

The architecture will prioritize:

- Maintainability.
- Security.
- Testability.
- Data integrity.
- Clear module boundaries.
- Responsive and interactive user experience.

**Document status:** Draft for review. This architecture has not yet been implemented or verified in a repository.