import { timingSafeEqual } from 'crypto';
import { NextFunction, Request, Response } from 'express';
import { AUTH_COOKIE_NAME, CSRF_COOKIE_NAME } from '../config/jwt';
import { AppError } from '../shared/errors/AppError';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export function verifyCsrf(req: Request, _res: Response, next: NextFunction): void {
  if (SAFE_METHODS.has(req.method.toUpperCase())) {
    next();
    return;
  }

  const hasAuthCookie = Boolean(req.cookies?.[AUTH_COOKIE_NAME]);
  if (!hasAuthCookie) {
    next();
    return;
  }

  const csrfCookie = req.cookies?.[CSRF_COOKIE_NAME] as string | undefined;
  const csrfHeader = req.get('x-csrf-token');

  if (!csrfCookie || !csrfHeader) {
    next(
      new AppError({
        statusCode: 403,
        code: 'CSRF_TOKEN_INVALID',
        message: 'CSRF token missing or invalid.',
      })
    );
    return;
  }

  const cookieBuf = Buffer.from(csrfCookie);
  const headerBuf = Buffer.from(csrfHeader);

  if (cookieBuf.length !== headerBuf.length || !timingSafeEqual(cookieBuf, headerBuf)) {
    next(
      new AppError({
        statusCode: 403,
        code: 'CSRF_TOKEN_INVALID',
        message: 'CSRF token missing or invalid.',
      })
    );
    return;
  }

  next();
}

