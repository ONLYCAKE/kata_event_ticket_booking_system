import dotenv from 'dotenv';

dotenv.config();

export interface EnvConfig {
  nodeEnv: string;
  port: number;
  frontendUrl: string;
}

const rawPort = process.env.PORT ?? '5000';
const parsedPort = Number(rawPort);

if (!Number.isInteger(parsedPort) || parsedPort <= 0 || parsedPort > 65535) {
  throw new Error(`Invalid PORT configuration: "${rawPort}"`);
}

export const env: EnvConfig = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: parsedPort,
  frontendUrl: process.env.FRONTEND_URL ?? 'http://localhost:5173',
};
