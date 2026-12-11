import dotenv from 'dotenv';

dotenv.config();

export interface EnvConfig {
  nodeEnv: string;
  port: number;
  frontendUrl: string;
  jwtSecret: string;
  jwtExpiresIn: string;
  isProduction: boolean;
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

export const env: EnvConfig = {
  nodeEnv,
  port: parsedPort,
  frontendUrl: process.env.FRONTEND_URL ?? 'http://localhost:5173',
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '1d',
  isProduction: nodeEnv === 'production',
};
