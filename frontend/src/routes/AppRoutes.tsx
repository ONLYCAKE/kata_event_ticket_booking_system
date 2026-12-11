import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import { LoadingState } from '../components/common/LoadingState';
import { PublicLayout } from '../layouts/PublicLayout';
import { PermissionGuard } from './PermissionGuard';
import { ProtectedRoute } from './ProtectedRoute';

const HomePage = lazy(() =>
  import('../features/events/pages/HomePage').then((m) => ({ default: m.HomePage }))
);
const EventsSearchPage = lazy(() =>
  import('../features/events/pages/EventsSearchPage').then((m) => ({
    default: m.EventsSearchPage,
  }))
);
const EventDetailsPage = lazy(() =>
  import('../features/events/pages/EventDetailsPage').then((m) => ({
    default: m.EventDetailsPage,
  }))
);
const LoginPage = lazy(() =>
  import('../features/auth/pages/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const RegisterPage = lazy(() =>
  import('../features/auth/pages/RegisterPage').then((m) => ({ default: m.RegisterPage }))
);
const VerifyEmailPage = lazy(() =>
  import('../features/auth/pages/VerifyEmailPage').then((m) => ({ default: m.VerifyEmailPage }))
);
const ProfilePage = lazy(() =>
  import('../features/auth/pages/ProfilePage').then((m) => ({ default: m.ProfilePage }))
);
const MyBookingsPage = lazy(() =>
  import('../features/bookings/pages/MyBookingsPage').then((m) => ({ default: m.MyBookingsPage }))
);
const MyTicketsPage = lazy(() =>
  import('../features/tickets/pages/MyTicketsPage').then((m) => ({ default: m.MyTicketsPage }))
);
const TicketDetailsPage = lazy(() =>
  import('../features/tickets/pages/TicketDetailsPage').then((m) => ({
    default: m.TicketDetailsPage,
  }))
);
const ForbiddenPage = lazy(() =>
  import('../components/common/ForbiddenPage').then((m) => ({ default: m.ForbiddenPage }))
);
const NotFoundPage = lazy(() =>
  import('../components/common/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);

const AdminLayout = lazy(() =>
  import('../layouts/AdminLayout').then((m) => ({ default: m.AdminLayout }))
);
const AdminDashboardPage = lazy(() =>
  import('../features/admin/pages/AdminDashboardPage').then((m) => ({
    default: m.AdminDashboardPage,
  }))
);
const AdminEventsPage = lazy(() =>
  import('../features/admin/pages/AdminEventsPage').then((m) => ({ default: m.AdminEventsPage }))
);
const EditEventPage = lazy(() =>
  import('../features/admin/pages/EditEventPage').then((m) => ({ default: m.EditEventPage }))
);
const TicketScannerPage = lazy(() =>
  import('../features/admin/pages/TicketScannerPage').then((m) => ({
    default: m.TicketScannerPage,
  }))
);
const AdminCustomersPage = lazy(() =>
  import('../features/admin/pages/AdminCustomersPage').then((m) => ({
    default: m.AdminCustomersPage,
  }))
);
const AdminCustomerDetailsPage = lazy(() =>
  import('../features/admin/pages/AdminCustomerDetailsPage').then((m) => ({
    default: m.AdminCustomerDetailsPage,
  }))
);

const ADMIN_PERMISSIONS = ['events:create', 'events:update', 'events:delete', 'events:add_seats'];

export function AppRoutes() {
  return (
    <Suspense fallback={<LoadingState count={3} />}>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/events" element={<EventsSearchPage />} />
          <Route path="/events/:id" element={<EventDetailsPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/verify-email" element={<VerifyEmailPage />} />
          <Route
            path="/my-bookings"
            element={
              <ProtectedRoute>
                <PermissionGuard permission="bookings:read_own">
                  <MyBookingsPage />
                </PermissionGuard>
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-tickets"
            element={
              <ProtectedRoute>
                <PermissionGuard permission="tickets:read_own">
                  <MyTicketsPage />
                </PermissionGuard>
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-tickets/:id"
            element={
              <ProtectedRoute>
                <PermissionGuard permission="tickets:read_own">
                  <TicketDetailsPage />
                </PermissionGuard>
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />
          <Route path="/403" element={<ForbiddenPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>

        <Route
          path="/admin"
          element={
            <ProtectedRoute>
              <PermissionGuard permission="events:read" anyOf={ADMIN_PERMISSIONS}>
                <AdminLayout />
              </PermissionGuard>
            </ProtectedRoute>
          }
        >
          <Route index element={<AdminDashboardPage />} />
          <Route path="events" element={<AdminEventsPage />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route
            path="ticket-scanner"
            element={
              <PermissionGuard
                permission="tickets:verify"
                anyOf={['tickets:verify', 'tickets:check_in']}
              >
                <TicketScannerPage />
              </PermissionGuard>
            }
          />
          <Route
            path="customers"
            element={
              <PermissionGuard permission="customers:read">
                <AdminCustomersPage />
              </PermissionGuard>
            }
          />
          <Route
            path="customers/:id"
            element={
              <PermissionGuard permission="customers:view">
                <AdminCustomerDetailsPage />
              </PermissionGuard>
            }
          />
          <Route
            path="events/:id/edit"
            element={
              <PermissionGuard permission="events:update">
                <EditEventPage />
              </PermissionGuard>
            }
          />
        </Route>
      </Routes>
    </Suspense>
  );
}
