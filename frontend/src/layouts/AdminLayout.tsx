import { useState } from 'react';
import {
  ArrowLeft,
  CalendarDays,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  ShieldCheck,
  X,
} from 'lucide-react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Breadcrumb, BreadcrumbItem } from '../components/common/Breadcrumb';
import { Button } from '../components/ui/Button';
import { useAuth } from '../context/auth-context';
import { useToast } from '../context/toast-context';

function getAdminRouteMeta(pathname: string): { title: string; breadcrumbs: BreadcrumbItem[] } {
  if (pathname === '/admin/events/create') {
    return {
      title: 'Create Event',
      breadcrumbs: [
        { label: 'Admin', to: '/admin' },
        { label: 'Events', to: '/admin/events' },
        { label: 'Create Event' },
      ],
    };
  }
  if (pathname.startsWith('/admin/events/') && pathname.endsWith('/edit')) {
    return {
      title: 'Edit Event',
      breadcrumbs: [
        { label: 'Admin', to: '/admin' },
        { label: 'Events', to: '/admin/events' },
        { label: 'Edit Event' },
      ],
    };
  }
  if (pathname.startsWith('/admin/events')) {
    return {
      title: 'Event Management',
      breadcrumbs: [{ label: 'Admin', to: '/admin' }, { label: 'Events' }],
    };
  }
  return {
    title: 'Dashboard',
    breadcrumbs: [{ label: 'Admin' }, { label: 'Dashboard' }],
  };
}

export function AdminLayout() {
  const { user, hasPermission, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const routeMeta = getAdminRouteMeta(location.pathname);

  const handleLogout = async () => {
    await logout();
    showToast({
      title: 'Logged out',
      description: 'Signed out of Admin Console.',
      variant: 'info',
    });
    navigate('/login');
  };

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors duration-150 ${
      isActive
        ? 'bg-primary-light text-primary-dark font-semibold shadow-xs'
        : 'text-white/80 hover:bg-white/10 hover:text-white'
    }`;

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-4 text-white">
      <div className="space-y-6">
        <div className="flex items-center justify-between px-2">
          <Link to="/admin" className="flex items-center gap-2.5 font-bold text-white">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent text-primary-dark">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <span>Admin Console</span>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close admin sidebar"
            className="rounded-lg p-1.5 text-white/75 hover:bg-white/10 lg:hidden"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Admin navigation" className="space-y-1.5">
          <NavLink to="/admin" end className={linkClass} onClick={() => setSidebarOpen(false)}>
            <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
            Dashboard
          </NavLink>
          <NavLink to="/admin/events" className={linkClass} onClick={() => setSidebarOpen(false)}>
            <CalendarDays className="h-4 w-4" aria-hidden="true" />
            Events
          </NavLink>
          {hasPermission('events:create') && (
            <NavLink
              to="/admin/events/create"
              className={linkClass}
              onClick={() => setSidebarOpen(false)}
            >
              <PlusCircle className="h-4 w-4" aria-hidden="true" />
              Create Event
            </NavLink>
          )}
        </nav>
      </div>

      <div className="space-y-2 border-t border-white/15 pt-4">
        <Link
          to="/"
          className="flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium text-white/80 transition-colors hover:bg-white/10 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Customer Website
        </Link>
        <Button
          variant="ghost"
          className="w-full justify-start px-3.5 text-[#f2b8b5] hover:bg-white/10 hover:text-white"
          onClick={handleLogout}
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          Logout
        </Button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-bg text-text-primary">
      <aside className="hidden w-64 shrink-0 bg-primary-dark lg:block">{sidebarContent}</aside>

      {sidebarOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-primary-dark/50 backdrop-blur-[2px] lg:hidden"
          onClick={() => setSidebarOpen(false)}
        >
          <aside className="h-full w-64 bg-primary-dark shadow-xl" onClick={(e) => e.stopPropagation()}>
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-border bg-surface px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open admin sidebar"
              className="rounded-lg p-2 text-primary-dark hover:bg-bg lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <div>
              <span className="block text-sm font-bold text-primary-dark">{routeMeta.title}</span>
              <Breadcrumb items={routeMeta.breadcrumbs} />
            </div>
          </div>

          {user && (
            <div className="flex items-center gap-2 text-xs text-text-secondary">
              <span className="rounded-full border border-primary/25 bg-primary-light px-2.5 py-0.5 font-semibold text-primary-dark">
                {user.role}
              </span>
              <span className="hidden font-medium text-text-primary sm:inline">{user.name}</span>
            </div>
          )}
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
