import { Route, Routes } from 'react-router-dom';
import { ForbiddenPage } from '../components/common/ForbiddenPage';
import { NotFoundPage } from '../components/common/NotFoundPage';
import { LoginPage } from '../features/auth/pages/LoginPage';
import { RegisterPage } from '../features/auth/pages/RegisterPage';
import { MyBookingsPage } from '../features/bookings/pages/MyBookingsPage';
import { EventDetailsPage } from '../features/events/pages/EventDetailsPage';
import { EventsSearchPage } from '../features/events/pages/EventsSearchPage';
import { HomePage } from '../features/events/pages/HomePage';
import { PublicLayout } from '../layouts/PublicLayout';
import { PermissionGuard } from './PermissionGuard';
import { ProtectedRoute } from './ProtectedRoute';

export function AppRoutes() {
  return (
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
    </Routes>
  );
}
