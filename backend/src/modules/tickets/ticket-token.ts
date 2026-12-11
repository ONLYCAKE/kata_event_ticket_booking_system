import { createHash, randomBytes } from 'crypto';

export interface GeneratedQrToken {
  rawToken: string;
  tokenHash: string;
}

export function hashQrToken(rawToken: string): string {
  return createHash('sha256').update(rawToken).digest('hex');
}

export function generateSecureQrToken(): GeneratedQrToken {
  const rawToken = randomBytes(32).toString('base64url');
  return {
    rawToken,
    tokenHash: hashQrToken(rawToken),
  };
}

export function generateTicketNumber(): string {
  const suffix = randomBytes(4).toString('hex').toUpperCase();
  return `TKT-${suffix}`;
}

