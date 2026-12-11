# Event Ticket Booking System
## Document 07 – UI/UX Design System & Screen Specifications

**Version:** 1.0  
**Status:** Draft – For Review  
**Frontend:** React + Vite + TypeScript  
**Styling:** Tailwind CSS  
**UI Components:** shadcn/ui  
**Animations:** React Bits + CSS transitions  
**Icons:** Lucide React  
**Typography:** Plus Jakarta Sans + Inter

---

# 1. Design Vision

## 1.1 Product experience

The application should feel like a modern, premium event-discovery and ticket-booking platform.

The design should communicate:

- Excitement around discovering events.
- Trust during ticket booking.
- Simplicity when managing bookings.
- Clarity when managing events as an Admin.
- Consistency across all screens.

The interface should be visually engaging without becoming distracting.

## 1.2 Design principles

| Principle | Design direction |
|---|---|
| Visual hierarchy | Important information should stand out immediately |
| Simplicity | Avoid unnecessary controls and clutter |
| Consistency | Reuse components, spacing and interaction patterns |
| Responsiveness | Support mobile, tablet and desktop |
| Accessibility | Keyboard navigation, readable contrast and focus states |
| Feedback | Every important action should provide visible feedback |
| Performance | Animations must not delay booking operations |

# 2. Visual Design System

## 2.1 Colour palette

Primary colours:

| Name | Hex | Usage |
|---|---|---|
| Midnight Navy | `#17172B` | Main text, navigation and dark sections |
| Electric Violet | `#6C5CE7` | Primary buttons and highlights |
| Warm White | `#F8F8FC` | Main page background |
| Coral Accent | `#FF8A5B` | Secondary highlights and promotional details |

Semantic colours:

| Colour | Usage |
|---|---|
| Green | Success and confirmed bookings |
| Orange | Warning and pending states |
| Red | Errors, destructive actions and cancellation |
| Blue | Informational messages |

Use neutral backgrounds and borders to maintain readability.

## 2.2 Typography

Use Google Fonts:

- **Plus Jakarta Sans:** Headings, page titles and prominent numbers.
- **Inter:** Body text, forms, labels, tables and general UI.

Typography hierarchy:

| Element | Suggested size |
|---|---|
| Hero heading | 48–64px desktop |
| Page heading | 30–36px |
| Section heading | 22–28px |
| Card heading | 18–22px |
| Body | 14–16px |
| Labels | 12–14px |

On smaller screens, reduce heading sizes responsively.

## 2.3 Spacing and layout

Use a consistent spacing scale based on Tailwind spacing utilities.

Recommended:
- Main content maximum width: approximately 1280px.
- Desktop page padding: 32px.
- Tablet page padding: 24px.
- Mobile page padding: 16px.
- Card radius: 12–20px.
- Button radius: 8–12px.
- Consistent vertical spacing between sections.

## 2.4 Shadows and borders

Use subtle shadows for:
- Event cards.
- Dialogs.
- Dropdowns.
- Floating navigation elements.

Use light borders for:
- Input fields.
- Tables.
- Cards.
- Section separation.

Avoid excessive glow effects and heavy shadows.

# 3. Application Layouts

The application has two main layouts.

## 3.1 Customer Layout

The Customer website uses a modern event-discovery layout.

```text
+------------------------------------------------------+
| LOGO       Discover   My Bookings       Account      |
+------------------------------------------------------+
|                                                      |
|                 HERO / BANNER                        |
|            Discover your next event                  |
|                                                      |
|               Search Events                          |
|                                                      |
+------------------------------------------------------+
| Categories                                           |
+------------------------------------------------------+
| Featured Events                                      |
|                                                      |
| [ Event Card ] [ Event Card ] [ Event Card ]         |
|                                                      |
+------------------------------------------------------+
| Upcoming Events                                      |
|                                                      |
| [ Event Card ] [ Event Card ] [ Event Card ]         |
|                                                      |
+------------------------------------------------------+
| Footer                                               |
+------------------------------------------------------+
```

Navigation should adapt to mobile using a compact menu.

## 3.2 Admin Layout

The Admin dashboard uses a sidebar-based SaaS layout.

```text
+----------------+-------------------------------------+
| LOGO           | Header / Profile                    |
+----------------+-------------------------------------+
| Dashboard      |                                     |
| Events         | Page Content                        |
| Bookings       |                                     |
|                |                                     |
|                |                                     |
|                |                                     |
|                |                                     |
|                |                                     |
|                |                                     |
+----------------+-------------------------------------+
```

Sidebar navigation:
- Dashboard
- Events
- Bookings
- Logout

Only show navigation items the current user is permitted to access.

The backend remains the authority for access control.

# 4. Customer Screens

## 4.1 Home / Event Discovery

**Route:** `/`

Purpose: Help visitors discover upcoming events.

Sections:

### A. Navigation bar
- Application logo.
- Discover.
- My Bookings for authenticated users.
- Login/Register for guests.
- Account menu for authenticated users.

### B. Hero section
Suggested headline:

"Discover Experiences Worth Remembering."

Supporting text:

"Find your next concert, conference, sports event or theatre experience."

Include:
- Large visual banner or cinematic event image.
- Search input.
- Search button.
- Clear visual call to action.

### C. Category filters

Categories:
- All Events
- Concerts
- Conferences
- Sports
- Theatre

Selecting a category filters the displayed events.

### D. Featured/upcoming event cards

Each card displays:
- Event image or category-based visual.
- Event name.
- Category.
- Venue.
- Date and time.
- Ticket price.
- Available seats or sold-out status.
- View Details action.

### E. Empty and loading states

- Skeleton cards while loading.
- Friendly message when no events exist.
- Clear message when filters return no results.
- Retry action when loading fails.

**Data source:** Events API. Do not hardcode production event records.

## 4.2 Search and Filters

**Route:** `/events`

Features:
- Search by event name.
- Filter by venue.
- Filter by category.
- Date range selection.
- Minimum ticket price.
- Maximum ticket price.
- Clear filters.
- Pagination.

Interaction:
- Search should have a deliberate debounce for text entry.
- Filter changes should update the event list.
- Selected filters should remain visible.
- Query parameters should reflect the current search state where practical.

Example:

`/events?category=CONCERT&minPrice=500&maxPrice=2000`

## 4.3 Event Details

**Route:** `/events/:id`

Display:
- Event banner or category visual.
- Event name.
- Event category.
- Venue.
- Date and time.
- Ticket price.
- Available seats.
- Booking quantity selector.
- Total price calculation.
- Book Tickets button.

Quantity selector:
- Minimum: 1.
- Maximum: currently available seats.
- Must not allow invalid quantities.
- Total updates when quantity changes.

Example:

```text
Music Festival 2027

Ahmedabad Arena
15 March 2027

Ticket Price: ₹1,500
Available Seats: 120

Tickets: [-] 2 [+]

Total: ₹3,000

[Book Tickets]
```

Booking states:
- Available.
- Sold out.
- Event started.
- Not authenticated.
- Booking in progress.
- Booking successful.
- Booking failed.

After successful booking:
- Show confirmation feedback.
- Display booking details.
- Offer navigation to My Bookings.

The displayed total is an estimate based on the current event price. The backend must calculate and persist the authoritative booking total.

## 4.4 Login

**Route:** `/login`

Fields:
- Email.
- Password.
- Show/hide password.
- Login button.
- Register link.

States:
- Empty form.
- Validation errors.
- Submitting.
- Invalid credentials.
- Successful authentication.

After login, route the user to an appropriate page based on the application navigation policy.

## 4.5 Registration

**Route:** `/register`

Fields:
- Full name.
- Email.
- Password.
- Confirm password.

Rules:
- All required fields must be validated.
- Password confirmation must match.
- The frontend must not provide an ADMIN role selector.
- Backend always assigns CUSTOMER during public registration.

After successful registration, show confirmation and provide the next authentication step.

## 4.6 My Bookings

**Route:** `/my-bookings`

Purpose: Allow users to manage their own bookings.

Display:
- Event name.
- Venue.
- Event date.
- Number of tickets.
- Total price.
- Booking date.
- Booking status.
- Cancel action where eligible.

Booking statuses:
- CONFIRMED.
- CANCELLED.

Cancellation eligibility:
- Booking must be confirmed.
- Event must not have started.
- Booking must belong to the authenticated user.

Cancellation interaction:
1. User selects Cancel.
2. Confirmation dialog appears.
3. User confirms.
4. API processes cancellation.
5. The booking list refreshes.
6. Success or error feedback is shown.

Never update the UI as though cancellation succeeded before the API confirms it.

## 4.7 Account and Session

Provide:
- Current user's name and email.
- Logout action.

Do not expose sensitive account information unnecessarily.

# 5. Admin Screens

## 5.1 Admin Dashboard

**Route:** `/admin`

Purpose: Provide an overview of event management.

Suggested sections:
- Total events.
- Upcoming events.
- Total bookings.
- Recent events.
- Recent booking activity, if included in the backend scope.

Important: Any dashboard statistics must come from real backend data.

The current API contract does not define a dashboard analytics endpoint. If accurate summary cards or recent activity are required, define and test a dedicated Admin dashboard API before implementing them. Do not calculate misleading totals from only the currently loaded page.

## 5.2 Event Management

**Route:** `/admin/events`

Features:
- View events.
- Search events.
- Filter by category.
- View event details.
- Create event.
- Edit event.
- Delete eligible event.
- Add seats.

Table columns:
- Event name.
- Event code.
- Category.
- Venue.
- Date.
- Ticket price.
- Available seats.
- Actions.

Actions:
- View.
- Edit.
- Add Seats.
- Delete.

The UI must handle API permission errors and business-rule conflicts.

## 5.3 Create Event

**Route:** `/admin/events/create`

Fields:
- Event code.
- Event name.
- Venue.
- Category.
- Date and time.
- Ticket price.
- Available seats.

Validation:
- Required fields.
- Valid category.
- Valid future date according to backend rules.
- Non-negative price.
- Non-negative integer seat count.
- Unique event code.

Show inline validation messages.

After success, redirect to the event list or event detail page.

## 5.4 Edit Event

**Route:** `/admin/events/:id/edit`

Features:
- Load existing event information.
- Edit permitted fields.
- Validate form.
- Save changes.
- Display API errors.

The UI must preserve booking history and must not imply that changing the current ticket price changes previous booking totals.

## 5.5 Add Seats

**Interaction:** Available from an Admin event action.

Use a dialog containing:
- Current available seats.
- Number of seats to add.
- New available-seat total.
- Confirm button.

Rules:
- Seats added must be a positive integer.
- Show the updated value only after the backend confirms success.

## 5.6 Admin Bookings

**Route:** `/admin/bookings`

The initial required booking API is `/api/bookings/me`, which returns only the authenticated user's bookings.

Therefore, a complete system-wide Admin booking management screen requires an additional API, such as:

`GET /api/admin/bookings`

This endpoint is a proposed scope extension and must be specified, permission-protected, and tested before the screen is implemented.

Until that API is approved, the Admin can use the existing My Bookings functionality for their own bookings.

# 6. Reusable Component Library

Use reusable components instead of repeating UI code.

## 6.1 Common components

| Component | Responsibility |
|---|---|
| Button | Consistent button styles |
| Input | Standard form input |
| Select | Dropdown selection |
| Dialog | Confirmation and modal interactions |
| Toast | Success and error feedback |
| Badge | Status and category labels |
| Skeleton | Loading placeholders |
| EmptyState | No-data presentation |
| ErrorState | Error and retry presentation |
| PageHeader | Consistent page titles |
| Pagination | Reusable pagination controls |
| ForbiddenPage | Dynamic 403 experience |
| NotFoundPage | Reusable 404 experience |

## 6.2 Event components

| Component | Responsibility |
|---|---|
| EventCard | Event summary card |
| EventGrid | Responsive event grid |
| EventSearch | Event search input |
| CategoryFilter | Category selection |
| EventFilters | Combined filtering controls |
| EventDetails | Full event information |
| TicketQuantitySelector | Ticket quantity control |
| BookingSummary | Quantity and price summary |

## 6.3 Admin components

| Component | Responsibility |
|---|---|
| AdminSidebar | Dashboard navigation |
| AdminHeader | Header and profile menu |
| StatCard | Dashboard statistics |
| EventsTable | Event management table |
| EventForm | Create/edit event form |
| AddSeatsDialog | Add available seats |
| BookingTable | Booking information |

Use shadcn/ui primitives where appropriate instead of rebuilding common controls.

# 7. Animation and Interaction Guidelines

The application should feel responsive and polished.

## 7.1 Event cards

- Slight upward lift on hover.
- Image zoom around 1.03–1.06.
- Smooth shadow transition.
- Clear keyboard focus state.

## 7.2 Buttons

- Small hover transition.
- Subtle press scale.
- Visible disabled state.
- Loading indicator during API requests.

## 7.3 Dialogs

- Short fade and scale transition.
- Clear close and confirm actions.
- Keyboard focus management.
- Escape-key handling where appropriate.

## 7.4 Toast notifications

- Slide-in animation.
- Clear success, error and informational states.
- Avoid excessive duration or stacking.

## 7.5 Page transitions

Use subtle transitions only where they improve navigation.

Recommended interaction duration: approximately 150–300ms.

Respect `prefers-reduced-motion`.

React Bits should be used selectively for visually distinctive elements. Avoid adding animations to every component.

# 8. Responsive Design

## Desktop

- Full navigation.
- Multi-column event grid.
- Sidebar Admin dashboard.
- Wide event imagery.
- Full data tables.

## Tablet

- Reduced grid columns.
- Collapsible Admin sidebar.
- Adjusted page padding.
- Responsive filter layout.

## Mobile

- Compact navigation.
- Single-column event cards.
- Full-width primary actions.
- Stacked filters.
- Scroll-friendly booking lists.
- Admin tables adapted with horizontal scrolling or mobile card layouts.

Suggested breakpoints follow Tailwind defaults:
- Small: 640px.
- Medium: 768px.
- Large: 1024px.
- Extra large: 1280px.

# 9. Accessibility Requirements

- Semantic HTML elements.
- Proper form labels.
- Keyboard-accessible navigation.
- Visible focus indicators.
- Accessible dialog behaviour.
- Sufficient text/background contrast.
- Meaningful image alternative text.
- Accessible error messages.
- Do not communicate status using colour alone.
- Respect reduced-motion preferences.
- Buttons must have meaningful accessible names.

# 10. Frontend Technology Responsibilities

| Technology | Responsibility |
|---|---|
| React | Component-based UI |
| Vite | Development server and build |
| TypeScript | Type safety |
| Tailwind CSS | Styling and responsive layout |
| shadcn/ui | Reusable UI primitives |
| React Bits | Selected animations |
| Lucide React | Icons |
| React Router | Page navigation |
| Axios | API communication |
| React Hook Form | Form state management |
| Zod | Frontend form validation |
| Vitest | Frontend tests |
| React Testing Library | Component behaviour tests |

Frontend validation improves the user experience, but the backend remains responsible for authoritative validation.

# 11. Frontend State and API Behaviour

## Authentication state

Store:
- Current user.
- Effective permissions.
- Authentication/loading state.

Restore session through `/api/auth/me`.

## Event state

Store or fetch:
- Event list.
- Search and filter parameters.
- Pagination state.
- Loading and error state.

## Booking state

Handle:
- Selected ticket quantity.
- Calculated display total.
- Booking request state.
- Confirmation feedback.
- Updated booking information.

The server is the source of truth for price, availability and booking status.

## Error handling

Use a centralized Axios response-handling strategy for:
- 401 Unauthorized.
- 403 Forbidden.
- 404 Not Found.
- 409 Conflict.
- 422 Validation errors.
- 500 Server errors.

Do not show raw internal server errors to users.

# 12. Frontend Folder Structure Proposal

```text
frontend/
├── public/
│   └── images/
│
├── src/
│   ├── app/
│   │   ├── App.tsx
│   │   ├── router.tsx
│   │   └── providers.tsx
│   │
│   ├── components/
│   │   ├── ui/
│   │   ├── common/
│   │   ├── events/
│   │   └── bookings/
│   │
│   ├── features/
│   │   ├── auth/
│   │   ├── events/
│   │   ├── bookings/
│   │   └── admin/
│   │
│   ├── layouts/
│   │   ├── CustomerLayout.tsx
│   │   └── AdminLayout.tsx
│   │
│   ├── pages/
│   │   ├── customer/
│   │   ├── admin/
│   │   └── errors/
│   │
│   ├── context/
│   │   └── AuthContext.tsx
│   │
│   ├── routes/
│   │   ├── ProtectedRoute.tsx
│   │   └── PermissionRoute.tsx
│   │
│   ├── services/
│   │   ├── api.ts
│   │   ├── auth.service.ts
│   │   ├── events.service.ts
│   │   └── bookings.service.ts
│   │
│   ├── hooks/
│   ├── lib/
│   ├── types/
│   ├── utils/
│   ├── styles/
│   └── main.tsx
│
└── package.json
```

Keep business logic out of presentational components. Reuse feature-level hooks and services where appropriate.

# 13. Screen and Route Inventory

| Route | Screen | Access |
|---|---|---|
| `/` | Event Discovery | Public |
| `/events` | Event Search | Public |
| `/events/:id` | Event Details | Public |
| `/login` | Login | Public |
| `/register` | Registration | Public |
| `/my-bookings` | My Bookings | Authenticated |
| `/admin` | Admin Dashboard | ADMIN |
| `/admin/events` | Event Management | ADMIN |
| `/admin/events/create` | Create Event | ADMIN |
| `/admin/events/:id/edit` | Edit Event | ADMIN |
| `/admin/bookings` | System Booking Management | Proposed extension |
| `/403` | Forbidden | Public error route |
| `*` | Not Found | Public error route |

The backend must still validate access independently of frontend routes.

# 14. Frontend Testing Requirements

Use Vitest and React Testing Library.

Test:
- Navigation and routing.
- Authentication forms.
- Validation messages.
- Event card rendering.
- Search and category filters.
- Event details.
- Quantity selection.
- Booking request behaviour.
- Booking confirmation.
- My Bookings.
- Cancellation confirmation.
- Admin event forms.
- Permission-aware navigation.
- Reusable 403 page.
- Loading, empty and error states.
- Responsive layout behaviour where practical.

Focus on user-visible behaviour rather than testing internal implementation details.

# 15. UI Definition of Done

- [ ] Customer discovery page is complete.
- [ ] Event search and filters work.
- [ ] Event details page is complete.
- [ ] Registration and login work.
- [ ] Booking interaction is complete.
- [ ] My Bookings is complete.
- [ ] Eligible cancellation works.
- [ ] Admin dashboard uses real API data.
- [ ] Admin event CRUD works.
- [ ] Admin seat addition works.
- [ ] Permission-aware navigation works.
- [ ] Reusable 403 and 404 pages work.
- [ ] Loading, empty, success and error states exist.
- [ ] Mobile and tablet layouts work.
- [ ] Keyboard accessibility is supported.
- [ ] Frontend tests pass.

# 16. Design References

Use these official resources:

- shadcn/ui: https://ui.shadcn.com/
- React Bits: https://reactbits.dev/
- Lucide: https://lucide.dev/
- Google Fonts: https://fonts.google.com/

Use these resources as implementation references, not as a reason to copy an entire existing website.

# 17. Final Design Decisions

The initial design direction is:

- Premium event-discovery experience.
- Midnight Navy and Electric Violet visual identity.
- Plus Jakarta Sans and Inter typography.
- Customer-focused event cards and discovery hero.
- Sidebar-based Admin interface.
- shadcn/ui for reusable interface primitives.
- React Bits for selective motion.
- Lucide icons.
- Responsive and accessible components.
- Real API-driven application data.
- Consistent loading, empty, error and success states.

**Document status:** Draft – UI/UX blueprint prepared. No frontend pages, components or styles have been implemented yet.