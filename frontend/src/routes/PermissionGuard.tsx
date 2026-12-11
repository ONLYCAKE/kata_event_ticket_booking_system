import { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function PermissionGuard({
  permission,
  children,
}: {
  permission: string;
  children: ReactNode;
}) {
  const { hasPermission } = useAuth();

  if (!hasPermission(permission)) {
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

  return <>{children}</>;
}
