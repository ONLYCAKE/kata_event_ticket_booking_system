import { execSync } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export default async function globalSetup() {
  const backendDir = path.resolve(__dirname, '../../backend');
  execSync('npx tsx prisma/e2eReset.ts', {
    cwd: backendDir,
    stdio: 'inherit',
  });
}

