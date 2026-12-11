import { NextFunction, Request, Response } from 'express';
import { AUTH_COOKIE_NAME, verifyAccessToken } from '../config/jwt';
import { loadUserWithPermissions } from '../modules/rbac/permission.service';
import { AppError } from '../shared/errors/AppError';

function unauthorizedError(message = 'Authentication is required.'): AppError {
  return new AppError({
    statusCode: 401,
    code: 'UNAUTHORIZED',
    message,
  });
}

export async function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token = req.cookies?.[AUTH_COOKIE_NAME] as string | undefined;
    if (!token) {
      next(unauthorizedError());
      return;
    }

    let payload;
    try {
      payload = verifyAccessToken(token);
    } catch {
      next(unauthorizedError('Invalid or expired authentication token.'));
      return;
    }

    const authenticatedUser = await loadUserWithPermissions(payload.sub);
    if (!authenticatedUser) {
      next(unauthorizedError('Authenticated user account no longer exists.'));
      return;
    }

    req.user = authenticatedUser;
    next();
  } catch {
    next(unauthorizedError());
  }
}

