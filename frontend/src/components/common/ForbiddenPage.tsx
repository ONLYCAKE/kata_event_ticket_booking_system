import { ShieldAlert } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { Button } from '../ui/Button';

export interface ForbiddenLocationState {
  message?: string;
  requiredPermission?: string;
}

export function ForbiddenPage() {
  const location = useLocation();
  const state = (location.state as ForbiddenLocationState | null) ?? null;

  return (
    <section className="mx-auto max-w-lg py-16 text-center">
      <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-xl bg-warning/15 text-warning">
        <ShieldAlert className="h-7 w-7" aria-hidden="true" />
      </div>
      <p className="text-sm font-semibold uppercase tracking-wider text-accent">403 Forbidden</p>
      <h1 className="mt-2 text-3xl font-bold text-primary-dark">Access Denied</h1>
      <p className="mt-3 text-sm leading-relaxed text-text-secondary">
        {state?.message ?? 'You do not have permission to perform this action.'}
      </p>
      {state?.requiredPermission && (
        <p className="mt-2 text-xs text-text-secondary">
          Required permission:{' '}
          <code className="rounded bg-primary-light px-1.5 py-0.5 text-primary-dark">
            {state.requiredPermission}
          </code>
        </p>
      )}
      <div className="mt-7 flex justify-center gap-3">
        <Link to="/events">
          <Button variant="primary">Return to Events</Button>
        </Link>
        <Link to="/">
          <Button variant="outline">Go Home</Button>
        </Link>
      </div>
    </section>
  );
}
