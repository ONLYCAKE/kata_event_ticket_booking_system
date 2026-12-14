import { Prisma, PrismaClient } from '@prisma/client';
import { env } from '../../config/env';
import { EmailOutboxRepository } from './email-outbox.repository';
import { SmtpEmailProvider } from './email.provider';
import { ResendEmailProvider } from './resend.provider';
import { renderEmailTemplate } from './email.templates';
import {
  EmailOutboxRecord,
  EmailProvider,
  EmailTemplateName,
  QueueEmailInput,
  SendEmailInput,
} from './email.types';

type DbClient = PrismaClient | Prisma.TransactionClient;

function createDefaultProvider(): EmailProvider {
  if (env.emailProvider === 'resend') {
    return new ResendEmailProvider(env.resendApiKey);
  }
  return new SmtpEmailProvider();
}

export class EmailService {
  constructor(
    private readonly provider: EmailProvider = createDefaultProvider(),
    private readonly outboxRepo: EmailOutboxRepository = new EmailOutboxRepository(),
    private readonly maxAttempts: number = env.emailMaxAttempts
  ) {}

  async sendEmail(input: SendEmailInput): Promise<void> {
    await this.provider.send(input);
  }

  async queueEmail<T extends EmailTemplateName>(
    input: QueueEmailInput<T>,
    db?: DbClient
  ): Promise<EmailOutboxRecord> {
    return this.outboxRepo.enqueue(input, db);
  }

  async processPendingEmails(limit = 10): Promise<{ processed: number; sent: number; failed: number }> {
    const batch = await this.outboxRepo.claimPendingBatch(limit);
    let sent = 0;
    let failed = 0;

    for (const job of batch) {
      try {
        const rendered = renderEmailTemplate(job.template as EmailTemplateName, job.payload);
        await this.provider.send({
          to: job.recipient,
          subject: job.subject,
          html: rendered.html,
          text: rendered.text,
        });
        await this.outboxRepo.markSent(job.id);
        sent += 1;
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown email provider error';
        console.error(`[email-service] Delivery failed for job ${job.id}: ${message}`);
        await this.outboxRepo.markRetryOrFailed(job.id, job.attempts, this.maxAttempts, message);
        failed += 1;
      }
    }

    return { processed: batch.length, sent, failed };
  }

  async retryFailedEmails(limit = 20): Promise<number> {
    return this.outboxRepo.resetFailedForRetry(limit);
  }
}

export const emailService = new EmailService();
