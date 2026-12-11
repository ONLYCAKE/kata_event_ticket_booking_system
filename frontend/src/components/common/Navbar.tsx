import { useState } from 'react';
import { LogOut, Menu, Ticket, User, X } from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/auth-context';
import { useToast } from '../../context/toast-context';
import { Button } from '../ui/Button';

export function Navbar() {
  const { user, logout, hasPermission } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    showToast({ title: 'Logged out', description: 'You have been signed out.', variant: 'info' });
    navigate('/');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium transition-colors ${
      isActive ? 'text-[#FF8A5B]' : 'text-[#F8F8FC]/80 hover:text-[#F8F8FC]'
    }`;

  const canAccessAdmin =
    Boolean(user) &&
    (hasPermission('events:create') ||
      hasPermission('events:update') ||
      hasPermission('events:delete') ||
      hasPermission('events:add_seats'));

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#17172B]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link
          to="/"
          className="flex items-center gap-2.5 text-base font-bold tracking-tight text-[#F8F8FC]"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#6C5CE7] text-[#F8F8FC]">
            <Ticket className="h-5 w-5" aria-hidden="true" />
          </span>
          <span>EventPulse</span>
        </Link>

        <nav aria-label="Primary navigation" className="hidden items-center gap-6 md:flex">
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
          {canAccessAdmin && (
            <NavLink to="/admin" className={navLinkClass}>
              Admin Dashboard
            </NavLink>
          )}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <>
              <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-[#F8F8FC]/90">
                <User className="h-3.5 w-3.5 text-[#FF8A5B]" aria-hidden="true" />
                <span>{user.name}</span>
              </div>
              <Button variant="ghost" size="sm" onClick={handleLogout}>
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Logout
              </Button>
            </>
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
          className="rounded-lg p-2 text-[#F8F8FC]/80 hover:bg-white/10 md:hidden"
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
          className="border-t border-white/10 bg-[#17172B] px-4 py-4 md:hidden"
        >
          <div className="flex flex-col gap-3">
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
            {canAccessAdmin && (
              <NavLink to="/admin" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                Admin Dashboard
              </NavLink>
            )}
            <div className="mt-2 border-t border-white/10 pt-3">
              {user ? (
                <div className="flex items-center justify-between">
                  <span className="text-sm text-[#F8F8FC]/80">{user.name}</span>
                  <Button variant="ghost" size="sm" onClick={handleLogout}>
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
    </header>
  );
}
