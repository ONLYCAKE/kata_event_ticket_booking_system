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
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { useAuth } from '../context/auth-context';
import { useToast } from '../context/toast-context';

export function AdminLayout() {
  const { user, hasPermission, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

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
    `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-[#6C5CE7] text-[#F8F8FC] shadow-sm shadow-[#6C5CE7]/30'
        : 'text-[#F8F8FC]/75 hover:bg-white/10 hover:text-[#F8F8FC]'
    }`;

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="space-y-6">
        <div className="flex items-center justify-between px-2">
          <Link to="/admin" className="flex items-center gap-2.5 font-bold text-[#F8F8FC]">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FF8A5B] text-[#17172B]">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <span>Admin Console</span>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close admin sidebar"
            className="rounded-lg p-1.5 text-[#F8F8FC]/70 hover:bg-white/10 lg:hidden"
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

      <div className="space-y-2 border-t border-white/10 pt-4">
        <Link
          to="/"
          className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#F8F8FC]/75 hover:bg-white/10 hover:text-[#F8F8FC]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Customer Website
        </Link>
        <Button
          variant="ghost"
          className="w-full justify-start px-3.5 text-rose-300 hover:bg-rose-500/10 hover:text-rose-200"
          onClick={handleLogout}
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          Logout
        </Button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#17172B] text-[#F8F8FC]">
      <aside className="hidden w-64 shrink-0 border-r border-white/10 bg-[#20203A]/70 lg:block">
        {sidebarContent}
      </aside>

      {sidebarOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-black/60 backdrop-blur-xs lg:hidden"
          onClick={() => setSidebarOpen(false)}
        >
          <aside
            className="h-full w-64 border-r border-white/10 bg-[#20203A]"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-white/10 bg-[#17172B]/90 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open admin sidebar"
              className="rounded-lg p-2 text-[#F8F8FC]/80 hover:bg-white/10 lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <span className="text-sm font-semibold text-[#F8F8FC]/85">Event Management</span>
          </div>

          {user && (
            <div className="flex items-center gap-2 text-xs text-[#F8F8FC]/80">
              <span className="rounded-full border border-[#6C5CE7]/40 bg-[#6C5CE7]/20 px-2.5 py-0.5 font-medium text-[#b7afff]">
                {user.role}
              </span>
              <span className="hidden sm:inline">{user.name}</span>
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
