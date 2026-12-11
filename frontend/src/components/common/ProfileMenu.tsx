import { useEffect, useRef, useState } from 'react';
import { ChevronDown, LogOut, ShieldCheck, UserCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AuthUser } from '../../types/api.types';
import { cn } from '../../lib/utils';
import { Badge } from '../ui/Badge';

export interface ProfileMenuProps {
  user: AuthUser;
  profilePath: string;
  onLogout: () => void;
}

export function ProfileMenu({ user, profilePath, onLogout }: ProfileMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-label="Open profile menu"
        className="flex items-center gap-2 rounded-full border border-border bg-bg px-3 py-1.5 text-xs font-medium text-primary-dark transition-colors hover:border-primary/40 hover:bg-primary-light/40"
      >
        <UserCircle2 className="h-4 w-4 text-primary" aria-hidden="true" />
        <span>{user.name}</span>
        <ChevronDown
          className={cn(
            'h-3.5 w-3.5 text-text-secondary transition-transform duration-150',
            isOpen && 'rotate-180'
          )}
          aria-hidden="true"
        />
      </button>

      {isOpen && (
        <div
          role="menu"
          aria-label="Profile menu"
          className="absolute right-0 z-50 mt-2 w-60 overflow-hidden rounded-xl border border-border bg-surface shadow-lg"
        >
          <div className="border-b border-border bg-bg/60 px-4 py-3">
            <div className="flex items-center justify-between gap-2">
              <p className="truncate text-sm font-semibold text-primary-dark">{user.name}</p>
              <Badge variant="emerald" className="shrink-0 gap-1 px-2 py-0.5 text-[11px]">
                <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                {user.role}
              </Badge>
            </div>
            <p className="mt-0.5 truncate text-xs text-text-secondary">{user.email}</p>
          </div>

          <div className="p-1.5">
            <Link
              to={profilePath}
              role="menuitem"
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-text-primary transition-colors hover:bg-bg hover:text-primary-dark"
            >
              <UserCircle2 className="h-4 w-4 text-primary" aria-hidden="true" />
              My Profile
            </Link>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setIsOpen(false);
                onLogout();
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-error transition-colors hover:bg-error/10"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Logout
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

