import { NextFunction, Request, Response } from 'express';
import {
  AUTH_COOKIE_NAME,
  CSRF_COOKIE_NAME,
  getAuthCookieOptions,
  getCsrfCookieOptions,
} from '../../config/jwt';
import { AppError } from '../../shared/errors/AppError';
import { loginUser, registerCustomer } from './auth.service';
import { LoginInput, RegisterInput } from './auth.validation';

export async function registerHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await registerCustomer(req.body as RegisterInput);
    res.status(201).json({
      success: true,
      message: 'Account created successfully',
      data: { user },
    });
  } catch (err) {
    next(err);
  }
}

export async function loginHandler(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { user, accessToken, csrfToken } = await loginUser(req.body as LoginInput);

    res.cookie(AUTH_COOKIE_NAME, accessToken, getAuthCookieOptions());
    res.cookie(CSRF_COOKIE_NAME, csrfToken, getCsrfCookieOptions());

    res.status(200).json({
      success: true,
      message: 'Login successful',
      data: { user },
    });
  } catch (err) {
    next(err);
  }
}

export function logoutHandler(_req: Request, res: Response): void {
  const authCookieOpts = getAuthCookieOptions();
  const csrfCookieOpts = getCsrfCookieOptions();

  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: authCookieOpts.httpOnly,
    secure: authCookieOpts.secure,
    sameSite: authCookieOpts.sameSite,
    path: authCookieOpts.path,
  });

  res.clearCookie(CSRF_COOKIE_NAME, {
    httpOnly: csrfCookieOpts.httpOnly,
    secure: csrfCookieOpts.secure,
    sameSite: csrfCookieOpts.sameSite,
    path: csrfCookieOpts.path,
  });

  res.status(200).json({
    success: true,
    message: 'Logged out successfully',
    data: {},
  });
}

export function getCurrentUserHandler(req: Request, res: Response, next: NextFunction): void {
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

  res.status(200).json({
    success: true,
    message: 'User profile retrieved successfully',
    data: { user: req.user },
  });
}
