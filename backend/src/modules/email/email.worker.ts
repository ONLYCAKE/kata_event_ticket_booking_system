import { env } from '../../config/env';
import { emailService } from './email.service';

let timer: NodeJS.Timeout | null = null;
let isRunning = false;

export function startEmailWorker(): void {
  if (timer || env.nodeEnv === 'test') {
    return;
  }

  timer = setInterval(() => {
    if (isRunning) return;
    isRunning = true;
    emailService
      .processPendingEmails(10)
      .catch((err) => {
        console.error('[email-worker] Failed to process outbox batch:', err instanceof Error ? err.message : err);
      })
      .finally(() => {
        isRunning = false;
      });
  }, env.emailWorkerPollMs);
}

export function stopEmailWorker(): void {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
}
