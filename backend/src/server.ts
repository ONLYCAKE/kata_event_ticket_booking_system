import app from './app';
import { env } from './config/env';
import { startEmailWorker, stopEmailWorker } from './modules/email/email.worker';
import { attachAuthWebSocketServer } from './shared/realtime/auth-ws';

const server = app.listen(env.port, () => {
  console.log(`Server running in ${env.nodeEnv} mode on port ${env.port}`);
  startEmailWorker();
});

attachAuthWebSocketServer(server);

process.on('SIGTERM', () => stopEmailWorker());
process.on('SIGINT', () => stopEmailWorker());

server.on('error', (error: Error) => {
  console.error('Failed to start HTTP server:', error.message);
  process.exit(1);
});
