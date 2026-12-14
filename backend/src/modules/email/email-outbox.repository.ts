import { Prisma, PrismaClient } from '@prisma/client';
import { env } from '../../config/env';
import { prisma } from '../../shared/prisma';
import { EmailOutboxRecord, QueueEmailInput } from './email.types';

type DbClient = PrismaClient | Prisma.TransactionClient;

export class EmailOutboxRepository {
  async enqueue(input: QueueEmailInput, db: DbClient = prisma): Promise<EmailOutboxRecord> {
    return db.emailOutbox.create({
      data: {
        recipient: input.recipient,
        subject: input.subject,
        template: input.template,
        payload: input.payload as unknown as Prisma.InputJsonValue,
        status: 'PENDING',
        attempts: 0,
        nextAttemptAt: new Date(),
      },
    });
  }

  /**
   * Atomically claims up to `limit` due PENDING outbox records using
   * PostgreSQL `FOR UPDATE SKIP LOCKED` so concurrent workers never claim the same row.
   */
  async claimPendingBatch(limit = 10): Promise<EmailOutboxRecord[]> {
    const staleBefore = new Date(Date.now() - env.emailProcessingTimeoutMs);
    return prisma.$transaction(async (tx) => {
      const rows = await tx.$queryRaw<EmailOutboxRecord[]>`
        UPDATE email_outbox
        SET status = 'PROCESSING',
            updated_at = NOW()
        WHERE id IN (
          SELECT id
          FROM email_outbox
          WHERE (status = 'PENDING' AND next_attempt_at <= NOW())
             OR (status = 'PROCESSING' AND updated_at <= ${staleBefore})
          ORDER BY next_attempt_at ASC, created_at ASC
          LIMIT ${limit}
          FOR UPDATE SKIP LOCKED
        )
        RETURNING
          id,
          recipient,
          subject,
          template,
          payload,
          status,
          attempts,
          next_attempt_at AS "nextAttemptAt",
          sent_at AS "sentAt",
          last_error AS "lastError",
          created_at AS "createdAt",
          updated_at AS "updatedAt"
      `;
      return rows;
    });
  }

  async markSent(id: string): Promise<void> {
    await prisma.emailOutbox.update({
      where: { id },
      data: {
        status: 'SENT',
        sentAt: new Date(),
        lastError: null,
      },
    });
  }

  async markRetryOrFailed(
    id: string,
    attempts: number,
    maxAttempts: number,
    errorMessage: string
  ): Promise<void> {
    const nextAttempts = attempts + 1;
    const isPermanentFailure = nextAttempts >= maxAttempts;
    const backoffMs = Math.min(60_000 * 60, Math.pow(2, nextAttempts) * 1000);
    const nextAttemptAt = new Date(Date.now() + backoffMs);

    await prisma.emailOutbox.update({
      where: { id },
      data: {
        status: isPermanentFailure ? 'FAILED' : 'PENDING',
        attempts: nextAttempts,
        nextAttemptAt: isPermanentFailure ? new Date() : nextAttemptAt,
        lastError: errorMessage.slice(0, 1000),
      },
    });
  }

  async resetFailedForRetry(limit = 20): Promise<number> {
    const result = await prisma.emailOutbox.updateMany({
      where: {
        status: 'FAILED',
      },
      data: {
        status: 'PENDING',
        nextAttemptAt: new Date(),
      },
    });
    return Math.min(result.count, limit);
  }
}
