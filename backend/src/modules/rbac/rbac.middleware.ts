import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../shared/errors/AppError';

export function requirePermission(required: string | string[]) {
  const requiredPermissions = Array.isArray(required) ? required : [required];

  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(
        new AppError({
          statusCode: 401,
          code: 'UNAUTHORIZED',
          message: 'Authentication is required.',
        })
      );
      return;
    }

    const userPermissions = new Set(req.user.permissions);
    const missingPermission = requiredPermissions.find((perm) => !userPermissions.has(perm));

    if (missingPermission) {
      next(
        new AppError({
          statusCode: 403,
          code: 'FORBIDDEN',
          message: 'You do not have permission to perform this action.',
          requiredPermission: missingPermission,
        })
      );
      return;
    }

    next();
  };
}

