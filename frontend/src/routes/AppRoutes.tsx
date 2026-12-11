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
const MyBookingsPage = lazy(() =>
  import('../features/bookings/pages/MyBookingsPage').then((m) => ({ default: m.MyBookingsPage }))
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
const CreateEventPage = lazy(() =>
  import('../features/admin/pages/CreateEventPage').then((m) => ({ default: m.CreateEventPage }))
);
const EditEventPage = lazy(() =>
  import('../features/admin/pages/EditEventPage').then((m) => ({ default: m.EditEventPage }))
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
          <Route
            path="events/create"
            element={
              <PermissionGuard permission="events:create">
                <CreateEventPage />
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
