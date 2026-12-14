import dotenv from 'dotenv';

dotenv.config();

export interface EnvConfig {
  nodeEnv: string;
  port: number;
  frontendUrl: string;
  jwtSecret: string;
  jwtExpiresIn: string;
  isProduction: boolean;
  smtp: {
    host: string;
    port: number;
    secure: boolean;
    user: string;
    password: string;
    fromName: string;
    fromAddress: string;
  };
  emailWorkerPollMs: number;
  emailMaxAttempts: number;
  emailProvider: 'resend' | 'smtp';
  resendApiKey: string;
  emailProcessingTimeoutMs: number;
}

const rawPort = process.env.PORT ?? '5000';
const parsedPort = Number(rawPort);

if (!Number.isInteger(parsedPort) || parsedPort <= 0 || parsedPort > 65535) {
  throw new Error(`Invalid PORT configuration: "${rawPort}"`);
}

const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret || jwtSecret.trim().length < 16) {
  throw new Error('JWT_SECRET must be configured and at least 16 characters long.');
}

const nodeEnv = process.env.NODE_ENV ?? 'development';

const smtpHost = process.env.SMTP_HOST ?? (nodeEnv === 'test' ? 'localhost' : '');
const rawSmtpPort = process.env.SMTP_PORT ?? '2525';
const smtpPort = Number(rawSmtpPort);
const smtpSecure = process.env.SMTP_SECURE === 'true';
const smtpUser = process.env.SMTP_USER ?? '';
const smtpPassword = process.env.SMTP_PASSWORD ?? '';
const emailFromName = process.env.EMAIL_FROM_NAME ?? 'EventPulse';
const emailFromAddress = process.env.EMAIL_FROM_ADDRESS ?? 'no-reply@eventpulse.local';
const resendApiKey = process.env.RESEND_API_KEY ?? '';
const rawEmailProvider = process.env.EMAIL_PROVIDER?.toLowerCase();
const emailProvider: 'resend' | 'smtp' =
  rawEmailProvider === 'resend' || (!rawEmailProvider && nodeEnv === 'production' && Boolean(resendApiKey))
    ? 'resend'
    : 'smtp';

if (nodeEnv === 'production') {
  if (emailProvider === 'resend') {
    if (!resendApiKey || !emailFromAddress) {
      throw new Error(
        'Missing required Resend configuration (RESEND_API_KEY, EMAIL_FROM_ADDRESS) in production.'
      );
    }
  } else if (!smtpHost || !smtpUser || !smtpPassword || !emailFromAddress) {
    throw new Error(
      'Missing required SMTP configuration (SMTP_HOST, SMTP_USER, SMTP_PASSWORD, EMAIL_FROM_ADDRESS) in production.'
    );
  }
}

if (!Number.isInteger(smtpPort) || smtpPort <= 0 || smtpPort > 65535) {
  throw new Error(`Invalid SMTP_PORT configuration: "${rawSmtpPort}"`);
}

export const env: EnvConfig = {
  nodeEnv,
  port: parsedPort,
  frontendUrl: process.env.FRONTEND_URL ?? 'http://localhost:5173',
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '1d',
  isProduction: nodeEnv === 'production',
  smtp: {
    host: smtpHost,
    port: smtpPort,
    secure: smtpSecure,
    user: smtpUser,
    password: smtpPassword,
    fromName: emailFromName,
    fromAddress: emailFromAddress,
  },
  emailWorkerPollMs: Number(process.env.EMAIL_WORKER_POLL_MS ?? '5000'),
  emailMaxAttempts: Number(process.env.EMAIL_MAX_ATTEMPTS ?? '5'),
  emailProvider,
  resendApiKey,
  emailProcessingTimeoutMs: Number(process.env.EMAIL_PROCESSING_TIMEOUT_MS ?? '300000'),
};
