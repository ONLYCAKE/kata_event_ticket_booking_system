import { randomUUID } from 'crypto';
import jwt, { SignOptions } from 'jsonwebtoken';
import { env } from './env';

export interface AccessTokenPayload {
  sub: string;
  jti: string;
  iat?: number;
  exp?: number;
}

export const AUTH_COOKIE_NAME = 'access_token';
export const CSRF_COOKIE_NAME = 'csrf_token';

export function signAccessToken(userId: string): string {
  const payload: AccessTokenPayload = {
    sub: userId,
    jti: randomUUID(),
  };

  return jwt.sign(payload, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn as SignOptions['expiresIn'],
  });
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  const decoded = jwt.verify(token, env.jwtSecret);

  if (
    typeof decoded !== 'object' ||
    decoded === null ||
    typeof decoded.sub !== 'string' ||
    decoded.sub.length === 0
  ) {
    throw new Error('Invalid token payload');
  }

  return decoded as AccessTokenPayload;
}

export function getAuthCookieOptions() {
  return {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: env.isProduction ? ('none' as const) : ('lax' as const),
    path: '/',
    maxAge: 24 * 60 * 60 * 1000,
  };
}

export function getCsrfCookieOptions() {
  return {
    httpOnly: false,
    secure: env.isProduction,
    sameSite: env.isProduction ? ('none' as const) : ('lax' as const),
    path: '/',
    maxAge: 24 * 60 * 60 * 1000,
  };
}
