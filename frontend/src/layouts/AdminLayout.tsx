import { useState } from 'react';
import {
  CalendarDays,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  QrCode,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Breadcrumb, BreadcrumbItem } from '../components/common/Breadcrumb';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { ProfileMenu } from '../components/common/ProfileMenu';
import { Button } from '../components/ui/Button';
import { useAuth } from '../context/auth-context';
import { useToast } from '../context/toast-context';
import { cn } from '../lib/utils';

function getAdminRouteMeta(pathname: string): { title: string; breadcrumbs: BreadcrumbItem[] } {
  if (pathname === '/admin/ticket-scanner') {
    return {
      title: 'Ticket Scanner',
      breadcrumbs: [{ label: 'Admin', to: '/admin' }, { label: 'Ticket Scanner' }],
    };
  }
  if (pathname === '/admin/profile') {
    return {
      title: 'My Profile',
      breadcrumbs: [{ label: 'Admin', to: '/admin' }, { label: 'Profile' }],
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
  const { user, logout, hasPermission } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [confirmLogoutOpen, setConfirmLogoutOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const routeMeta = getAdminRouteMeta(location.pathname);

  const handleConfirmLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
      setConfirmLogoutOpen(false);
      showToast({
        title: 'Logged out',
        description: 'Signed out of Admin Console.',
        variant: 'info',
      });
      navigate('/login');
    } finally {
      setIsLoggingOut(false);
    }
  };

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      'flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors duration-150',
      isCollapsed && 'lg:justify-center lg:px-2',
      isActive
        ? 'bg-primary-light text-primary-dark font-semibold shadow-xs'
        : 'text-white/80 hover:bg-white/10 hover:text-white'
    );

  const renderSidebarContent = (mobile = false) => {
    const collapsed = !mobile && isCollapsed;
    return (
      <div className="flex h-full flex-col justify-between p-4 text-white">
        <div className="space-y-6">
          <div
            className={cn(
              'flex items-center justify-between px-2',
              collapsed && 'justify-center px-0'
            )}
          >
            <Link to="/admin" className="flex items-center gap-2.5 font-bold text-white">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent text-primary-dark">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </span>
              {!collapsed && <span className="truncate">Admin Console</span>}
            </Link>
            {mobile && (
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close admin sidebar"
                className="rounded-lg p-1.5 text-white/75 hover:bg-white/10 lg:hidden"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            )}
          </div>

          <nav aria-label="Admin navigation" className="space-y-1.5">
            <NavLink
              to="/admin"
              end
              title="Dashboard"
              className={linkClass}
              onClick={() => setSidebarOpen(false)}
            >
              <LayoutDashboard className="h-4 w-4 shrink-0" aria-hidden="true" />
              {!collapsed && <span>Dashboard</span>}
            </NavLink>
            <NavLink
              to="/admin/events"
              end
              title="Events"
              className={linkClass}
              onClick={() => setSidebarOpen(false)}
            >
              <CalendarDays className="h-4 w-4 shrink-0" aria-hidden="true" />
              {!collapsed && <span>Events</span>}
            </NavLink>
            {(hasPermission('tickets:verify') || hasPermission('tickets:check_in')) && (
              <NavLink
                to="/admin/ticket-scanner"
                end
                title="Ticket Scanner"
                className={linkClass}
                onClick={() => setSidebarOpen(false)}
              >
                <QrCode className="h-4 w-4 shrink-0" aria-hidden="true" />
                {!collapsed && <span>Ticket Scanner</span>}
              </NavLink>
            )}
            {hasPermission('customers:read') && (
              <NavLink
                to="/admin/customers"
                title="Customers"
                className={linkClass}
                onClick={() => setSidebarOpen(false)}
              >
                <Users className="h-4 w-4 shrink-0" aria-hidden="true" />
                {!collapsed && <span>Customers</span>}
              </NavLink>
            )}
          </nav>
        </div>

        <div className="border-t border-white/15 pt-4">
          <Button
            variant="ghost"
            title="Logout"
            className={cn(
              'w-full justify-start px-3.5 text-[#f2b8b5] hover:bg-white/10 hover:text-white',
              collapsed && 'justify-center px-2'
            )}
            onClick={() => setConfirmLogoutOpen(true)}
          >
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            {!collapsed && <span>Logout</span>}
          </Button>
        </div>
      </div>
    );
  };

  return (
    <div className="flex min-h-screen bg-bg text-text-primary">
      <aside
        className={cn(
          'sticky top-0 hidden h-screen shrink-0 bg-primary-dark transition-all duration-200 lg:block',
          isCollapsed ? 'w-20' : 'w-64'
        )}
      >
        {renderSidebarContent(false)}
      </aside>

      {sidebarOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-primary-dark/50 backdrop-blur-[2px] lg:hidden"
          onClick={() => setSidebarOpen(false)}
        >
          <aside className="h-full w-64 bg-primary-dark shadow-xl" onClick={(e) => e.stopPropagation()}>
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-surface/95 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open admin sidebar"
              className="rounded-lg p-2 text-primary-dark hover:bg-bg lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setIsCollapsed((prev) => !prev)}
              aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="hidden rounded-lg p-2 text-primary-dark transition-colors hover:bg-bg lg:inline-flex"
            >
              {isCollapsed ? (
                <PanelLeftOpen className="h-5 w-5" aria-hidden="true" />
              ) : (
                <PanelLeftClose className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
            <div>
              <span className="block text-sm font-bold text-primary-dark">{routeMeta.title}</span>
              <Breadcrumb items={routeMeta.breadcrumbs} />
            </div>
          </div>

          {user && (
            <ProfileMenu
              user={user}
              profilePath="/admin/profile"
              onLogout={() => setConfirmLogoutOpen(true)}
            />
          )}
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
      <ConfirmDialog
        open={confirmLogoutOpen}
        onClose={() => {
          if (!isLoggingOut) setConfirmLogoutOpen(false);
        }}
        onConfirm={() => void handleConfirmLogout()}
        isLoading={isLoggingOut}
        title="Are you sure you want to log out?"
        description="You will be signed out of the Admin Console."
        confirmLabel="Confirm Logout"
        cancelLabel="Stay Signed In"
      />
    </div>
  );
}
