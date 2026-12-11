import { defineConfig, devices } from '@playwright/test';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function loadEnvFile(filePath: string): Record<string, string> {
  if (!fs.existsSync(filePath)) return {};
  const result: Record<string, string> = {};
  for (const line of fs.readFileSync(filePath, 'utf-8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const idx = trimmed.indexOf('=');
    if (idx === -1) continue;
    const key = trimmed.slice(0, idx).trim();
    const val = trimmed.slice(idx + 1).trim().replace(/^["']|["']$/g, '');
    result[key] = val;
  }
  return result;
}

const testEnv = loadEnvFile(path.resolve(__dirname, '../backend/.env.test'));
const testDbUrl = testEnv.TEST_DATABASE_URL ?? testEnv.DATABASE_URL ?? process.env.TEST_DATABASE_URL ?? '';
const testJwtSecret = testEnv.JWT_SECRET ?? process.env.JWT_SECRET ?? 'e2e-fallback-jwt-secret-key-32chars';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 30000,
  globalSetup: './e2e/global-setup.ts',
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: [
    {
      command: 'npx tsx src/server.ts',
      cwd: '../backend',
      port: 5001,
      reuseExistingServer: false,
      env: {
        NODE_ENV: 'test',
        PORT: '5001',
        FRONTEND_URL: 'http://localhost:5173',
        DATABASE_URL: testDbUrl,
        JWT_SECRET: testJwtSecret,
        JWT_EXPIRES_IN: '1d',
      },
    },
    {
      command: 'npx vite --port 5173',
      port: 5173,
      reuseExistingServer: false,
      env: {
        VITE_API_BASE_URL: 'http://localhost:5001/api',
      },
    },
  ],
});
