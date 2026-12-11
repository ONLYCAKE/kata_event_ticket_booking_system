import { useState } from 'react';
import { LogOut, Menu, Ticket, User, X } from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/auth-context';
import { useToast } from '../../context/toast-context';
import { Button } from '../ui/Button';
import { ConfirmDialog } from './ConfirmDialog';
import { ProfileMenu } from './ProfileMenu';

export function Navbar() {
  const { user, logout, hasPermission } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [confirmLogoutOpen, setConfirmLogoutOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleConfirmLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
      setConfirmLogoutOpen(false);
      setMobileOpen(false);
      showToast({ title: 'Logged out', description: 'You have been signed out.', variant: 'info' });
      navigate('/');
    } finally {
      setIsLoggingOut(false);
    }
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-1.5 text-sm font-medium transition-colors duration-150 ${
      isActive
        ? 'bg-primary-light/70 text-primary-dark font-semibold'
        : 'text-text-secondary hover:bg-bg hover:text-primary-dark'
    }`;

  const canAccessAdmin =
    Boolean(user) &&
    (hasPermission('events:create') ||
      hasPermission('events:update') ||
      hasPermission('events:delete') ||
      hasPermission('events:add_seats'));

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link
          to="/"
          className="flex items-center gap-2.5 text-base font-bold tracking-tight text-primary-dark"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-dark text-white">
            <Ticket className="h-5 w-5 text-accent" aria-hidden="true" />
          </span>
          <span>EventPulse</span>
        </Link>

        <nav aria-label="Primary navigation" className="hidden items-center gap-2 md:flex">
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>
          <NavLink to="/events" className={navLinkClass}>
            Explore Events
          </NavLink>
          {user && hasPermission('bookings:read_own') && (
            <NavLink to="/my-bookings" className={navLinkClass}>
              My Bookings
            </NavLink>
          )}
          {user && hasPermission('tickets:read_own') && (
            <NavLink to="/my-tickets" className={navLinkClass}>
              My Tickets
            </NavLink>
          )}
          {canAccessAdmin && (
            <NavLink to="/admin" className={navLinkClass}>
              Admin Dashboard
            </NavLink>
          )}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <ProfileMenu
              user={user}
              profilePath="/profile"
              onLogout={() => setConfirmLogoutOpen(true)}
            />
          ) : (
            <>
              <Link to="/login">
                <Button variant="ghost" size="sm">
                  Login
                </Button>
              </Link>
              <Link to="/register">
                <Button variant="primary" size="sm">
                  Register
                </Button>
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="rounded-lg p-2 text-primary-dark transition-colors hover:bg-bg md:hidden"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-border bg-surface px-4 py-4 md:hidden"
        >
          <div className="flex flex-col gap-2">
            <NavLink to="/" end className={navLinkClass} onClick={() => setMobileOpen(false)}>
              Home
            </NavLink>
            <NavLink to="/events" className={navLinkClass} onClick={() => setMobileOpen(false)}>
              Explore Events
            </NavLink>
            {user && hasPermission('bookings:read_own') && (
              <NavLink
                to="/my-bookings"
                className={navLinkClass}
                onClick={() => setMobileOpen(false)}
              >
                My Bookings
              </NavLink>
            )}
            {user && hasPermission('tickets:read_own') && (
              <NavLink
                to="/my-tickets"
                className={navLinkClass}
                onClick={() => setMobileOpen(false)}
              >
                My Tickets
              </NavLink>
            )}
            {canAccessAdmin && (
              <NavLink to="/admin" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                Admin Dashboard
              </NavLink>
            )}
            <div className="mt-2 border-t border-border pt-3">
              {user ? (
                <div className="flex items-center justify-between">
                  <Link
                    to="/profile"
                    onClick={() => setMobileOpen(false)}
                    className="inline-flex items-center gap-2 text-sm font-medium text-primary-dark hover:text-primary"
                  >
                    <User className="h-4 w-4 text-primary" aria-hidden="true" />
                    <span>{user.name}</span>
                  </Link>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setMobileOpen(false);
                      setConfirmLogoutOpen(true);
                    }}
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    Logout
                  </Button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <Link to="/login" className="flex-1" onClick={() => setMobileOpen(false)}>
                    <Button variant="outline" size="sm" className="w-full">
                      Login
                    </Button>
                  </Link>
                  <Link to="/register" className="flex-1" onClick={() => setMobileOpen(false)}>
                    <Button variant="primary" size="sm" className="w-full">
                      Register
                    </Button>
                  </Link>
                </div>
              )}
            </div>
          </div>
        </nav>
      )}
      <ConfirmDialog
        open={confirmLogoutOpen}
        onClose={() => {
          if (!isLoggingOut) setConfirmLogoutOpen(false);
        }}
        onConfirm={() => void handleConfirmLogout()}
        isLoading={isLoggingOut}
        title="Are you sure you want to log out?"
        description="You will need to sign in again to book tickets or manage your reservations."
        confirmLabel="Confirm Logout"
        cancelLabel="Stay Signed In"
      />
    </header>
  );
}
