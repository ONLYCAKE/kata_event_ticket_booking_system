import { useState } from 'react';
import {
  Calendar,
  Home,
  LogIn,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  QrCode,
  Ticket,
  X,
} from 'lucide-react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Footer } from '../components/common/Footer';
import { ProfileMenu } from '../components/common/ProfileMenu';
import { Button } from '../components/ui/Button';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { useAuth } from '../context/auth-context';
import { useToast } from '../context/toast-context';

export function PublicLayout() {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const navItems = [
    { to: '/', label: 'Home', icon: Home, end: true },
    { to: '/events', label: 'Explore Events', icon: Calendar, end: false },
    ...(user
      ? [
          { to: '/my-bookings', label: 'My Bookings', icon: Ticket, end: false },
          { to: '/my-tickets', label: 'My Tickets', icon: QrCode, end: false },
        ]
      : []),
  ];

  const handleConfirmLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
      showToast({ title: 'Signed out', variant: 'info' });
      navigate('/login');
    } finally {
      setIsLoggingOut(false);
      setLogoutConfirmOpen(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-bg text-text-primary">
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col bg-primary-dark text-white transition-all duration-200 lg:sticky lg:top-0 lg:h-screen ${
          collapsed ? 'lg:w-20' : 'lg:w-64'
        } ${mobileOpen ? 'w-64 translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
          <Link
            to="/"
            onClick={() => setMobileOpen(false)}
            className={`flex items-center gap-2.5 font-bold tracking-tight text-white ${
              collapsed ? 'lg:mx-auto' : ''
            }`}
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent text-primary-dark">
              <Ticket className="h-4 w-4" aria-hidden="true" />
            </span>
            {!collapsed && <span className="text-lg">EventPulse</span>}
          </Link>

          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            className="hidden rounded-lg p-1.5 text-white/75 hover:bg-white/10 hover:text-white lg:inline-flex"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
            ) : (
              <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-1.5 text-white/75 hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Main navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-primary-light text-primary-dark'
                      : 'text-white/80 hover:bg-white/10 hover:text-white'
                  } ${collapsed ? 'lg:justify-center lg:px-2' : ''}`
                }
                title={collapsed ? item.label : undefined}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {!collapsed && <span>{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-3">
          {user ? (
            <button
              type="button"
              onClick={() => setLogoutConfirmOpen(true)}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-white/85 transition-colors hover:bg-white/10 hover:text-white ${
                collapsed ? 'lg:justify-center lg:px-2' : ''
              }`}
              title={collapsed ? 'Logout' : undefined}
            >
              <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
              {!collapsed && <span>Logout</span>}
            </button>
          ) : (
            <Link
              to="/login"
              onClick={() => setMobileOpen(false)}
              className={`flex w-full items-center gap-3 rounded-lg bg-primary px-3 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-hover ${
                collapsed ? 'lg:justify-center lg:px-2' : ''
              }`}
              title={collapsed ? 'Login' : undefined}
            >
              <LogIn className="h-4 w-4 shrink-0" aria-hidden="true" />
              {!collapsed && <span>Login</span>}
            </Link>
          )}
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-surface/95 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Toggle navigation"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </Button>
            <span className="text-sm font-semibold text-primary-dark lg:hidden">EventPulse</span>
          </div>

          <div className="flex items-center gap-3">
            {user ? (
              <ProfileMenu
                user={user}
                profilePath="/profile"
                onLogout={() => setLogoutConfirmOpen(true)}
              />
            ) : (
              <div className="flex items-center gap-2">
                <Link to="/login">
                  <Button variant="ghost" size="sm">
                    Login
                  </Button>
                </Link>
                <Link to="/register">
                  <Button size="sm">Register</Button>
                </Link>
              </div>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
          <Outlet />
        </main>
        <Footer />
      </div>

      <ConfirmDialog
        open={logoutConfirmOpen}
        title="Confirm Logout"
        description="Are you sure you want to sign out of your EventPulse account?"
        confirmLabel="Confirm Logout"
        cancelLabel="Stay Signed In"
        isLoading={isLoggingOut}
        onConfirm={handleConfirmLogout}
        onClose={() => setLogoutConfirmOpen(false)}
      />
    </div>
  );
}
