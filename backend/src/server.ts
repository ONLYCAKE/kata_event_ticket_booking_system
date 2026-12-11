import app from './app';
import { env } from './config/env';

const server = app.listen(env.port, () => {
  console.log(`Server running in ${env.nodeEnv} mode on port ${env.port}`);
});

server.on('error', (error: Error) => {
  console.error('Failed to start HTTP server:', error.message);
  process.exit(1);
});
