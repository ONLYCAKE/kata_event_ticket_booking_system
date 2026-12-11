import { AppError } from '../../shared/errors/AppError';
import { AuthenticatedUser } from '../../shared/types/auth.types';

export function assertResourceOwnership(
  resourceOwnerId: string,
  user: AuthenticatedUser | undefined
): void {
  if (!user) {
    throw new AppError({
      statusCode: 401,
      code: 'UNAUTHORIZED',
      message: 'Authentication is required.',
    });
  }

  if (resourceOwnerId !== user.id) {
    throw new AppError({
      statusCode: 403,
      code: 'FORBIDDEN',
      message: 'You do not have access to this resource.',
    });
  }
}

