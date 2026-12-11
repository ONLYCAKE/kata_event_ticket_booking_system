import { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/auth-context';

export interface PermissionGuardProps {
  permission?: string;
  anyOf?: string[];
  children: ReactNode;
}

export function PermissionGuard({ permission, anyOf, children }: PermissionGuardProps) {
  const { hasPermission } = useAuth();

  if (permission && !hasPermission(permission)) {
    return (
      <Navigate
        to="/403"
        replace
        state={{
          message: 'You do not have permission to view this page.',
          requiredPermission: permission,
        }}
      />
    );
  }

  if (anyOf && anyOf.length > 0 && !anyOf.some((perm) => hasPermission(perm))) {
    return (
      <Navigate
        to="/403"
        replace
        state={{
          message: 'You do not have permission to access administrative features.',
          requiredPermission: anyOf[0],
        }}
      />
    );
  }

  return <>{children}</>;
}
