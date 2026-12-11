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
      <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FF8A5B]/20 text-[#FF8A5B]">
        <ShieldAlert className="h-7 w-7" aria-hidden="true" />
      </div>
      <p className="text-sm font-semibold uppercase tracking-wider text-[#FF8A5B]">403 Forbidden</p>
      <h1 className="mt-2 text-3xl font-bold text-[#F8F8FC]">Access Denied</h1>
      <p className="mt-3 text-sm leading-relaxed text-[#F8F8FC]/75">
        {state?.message ?? 'You do not have permission to perform this action.'}
      </p>
      {state?.requiredPermission && (
        <p className="mt-2 text-xs text-[#F8F8FC]/55">
          Required permission: <code>{state.requiredPermission}</code>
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
