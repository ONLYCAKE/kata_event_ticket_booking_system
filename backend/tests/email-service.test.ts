import { EmailService } from '../src/modules/email/email.service';
import { renderEmailTemplate } from '../src/modules/email/email.templates';
import { EmailOutboxRecord, EmailProvider } from '../src/modules/email/email.types';
import { EmailOutboxRepository } from '../src/modules/email/email-outbox.repository';

describe('Phase 15A — EmailService & Templates', () => {
  it('renders EMAIL_VERIFICATION template with HTML escaping and plain-text fallback', () => {
    const rendered = renderEmailTemplate('EMAIL_VERIFICATION', {
      recipientName: '<script>alert("xss")</script>',
      verificationUrl: 'http://localhost:5173/verify-email?token=abc123',
      expiresInHours: 24,
    });

    expect(rendered.html).toContain('&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;');
    expect(rendered.html).not.toContain('<script>');
    expect(rendered.html).toContain('http://localhost:5173/verify-email?token=abc123');
    expect(rendered.text).toContain('Verify Email: http://localhost:5173/verify-email?token=abc123');
    expect(rendered.text).toContain('24 hours');
  });

  it('renders BOOKING_CONFIRMATION template with ticket links and escaped venue', () => {
    const rendered = renderEmailTemplate('BOOKING_CONFIRMATION', {
      recipientName: 'Divy',
      bookingReference: 'BKG-001',
      eventName: 'Emerald & Ivory Gala',
      eventDateTime: '2026-12-20 19:00 UTC',
      venue: 'Grand Hall <VIP>',
      quantity: 1,
      totalPrice: '₹100.00',
      supportEmail: 'support@eventpulse.local',
      tickets: [
        {
          ticketId: 'tkt-1',
          ticketNumber: 'TKT-2026-0001',
          ticketUrl: 'http://localhost:5173/my-tickets/tkt-1',
        },
      ],
    });

    expect(rendered.html).toContain('Grand Hall &lt;VIP&gt;');
    expect(rendered.html).toContain('TKT-2026-0001');
    expect(rendered.html).toContain('http://localhost:5173/my-tickets/tkt-1');
    expect(rendered.text).toContain('- TKT-2026-0001: http://localhost:5173/my-tickets/tkt-1');
  });

  it('processes pending outbox emails and marks them SENT on success', async () => {
    const sentEmails: Array<{ to: string; subject: string }> = [];
    const mockProvider: EmailProvider = {
      send: jest.fn(async (input) => {
        sentEmails.push({ to: input.to, subject: input.subject });
      }),
    };

    const job: EmailOutboxRecord = {
      id: 'outbox-1',
      recipient: 'user@example.com',
      subject: 'Verify your email',
      template: 'EMAIL_VERIFICATION',
      payload: {
        recipientName: 'User',
        verificationUrl: 'http://localhost:5173/verify-email?token=tok',
        expiresInHours: 24,
      },
      status: 'PROCESSING',
      attempts: 0,
      nextAttemptAt: new Date(),
      sentAt: null,
      lastError: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const mockRepo = {
      enqueue: jest.fn(),
      claimPendingBatch: jest.fn(async () => [job]),
      markSent: jest.fn(async () => undefined),
      markRetryOrFailed: jest.fn(async () => undefined),
      resetFailedForRetry: jest.fn(async () => 0),
    } as unknown as EmailOutboxRepository;

    const service = new EmailService(mockProvider, mockRepo, 3);
    const result = await service.processPendingEmails(10);

    expect(result).toEqual({ processed: 1, sent: 1, failed: 0 });
    expect(sentEmails).toEqual([{ to: 'user@example.com', subject: 'Verify your email' }]);
    expect(mockRepo.markSent).toHaveBeenCalledWith('outbox-1');
    expect(mockRepo.markRetryOrFailed).not.toHaveBeenCalled();
  });

  it('schedules retry or marks FAILED when SMTP provider throws', async () => {
    const mockProvider: EmailProvider = {
      send: jest.fn(async () => {
        throw new Error('SMTP connection refused');
      }),
    };

    const job: EmailOutboxRecord = {
      id: 'outbox-2',
      recipient: 'user@example.com',
      subject: 'Verify your email',
      template: 'EMAIL_VERIFICATION',
      payload: {
        recipientName: 'User',
        verificationUrl: 'http://localhost:5173/verify-email?token=tok',
        expiresInHours: 24,
      },
      status: 'PROCESSING',
      attempts: 1,
      nextAttemptAt: new Date(),
      sentAt: null,
      lastError: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const mockRepo = {
      enqueue: jest.fn(),
      claimPendingBatch: jest.fn(async () => [job]),
      markSent: jest.fn(async () => undefined),
      markRetryOrFailed: jest.fn(async () => undefined),
      resetFailedForRetry: jest.fn(async () => 0),
    } as unknown as EmailOutboxRepository;

    const service = new EmailService(mockProvider, mockRepo, 3);
    const result = await service.processPendingEmails(10);

    expect(result).toEqual({ processed: 1, sent: 0, failed: 1 });
    expect(mockRepo.markSent).not.toHaveBeenCalled();
    expect(mockRepo.markRetryOrFailed).toHaveBeenCalledWith(
      'outbox-2',
      1,
      3,
      'SMTP connection refused'
    );
  });
});

import { ResendEmailProvider } from '../src/modules/email/resend.provider';

describe('ResendEmailProvider', () => {
  it('sends email via Resend client successfully', async () => {
    const sendMock = jest.fn(async () => ({ data: { id: 're_123' }, error: null }));
    const provider = new ResendEmailProvider('re_test_key', {
      emails: { send: sendMock },
    } as never);

    await provider.send({
      to: 'customer@example.com',
      subject: 'Verify your email',
      html: '<p>Verify</p>',
      text: 'Verify',
    });

    expect(sendMock).toHaveBeenCalledTimes(1);
  });

  it('classifies invalid API key errors as RESEND_AUTH_ERROR', async () => {
    const sendMock = jest.fn(async () => ({
      data: null,
      error: { name: 'missing_api_key', message: 'Invalid API key provided' },
    }));
    const provider = new ResendEmailProvider('re_bad_key', {
      emails: { send: sendMock },
    } as never);

    await expect(
      provider.send({ to: 'a@b.com', subject: 's', html: 'h', text: 't' })
    ).rejects.toThrow(/RESEND_AUTH_ERROR/);
  });

  it('classifies invalid sender/domain errors as RESEND_INVALID_SENDER', async () => {
    const sendMock = jest.fn(async () => ({
      data: null,
      error: { name: 'validation_error', message: 'The domain is not verified' },
    }));
    const provider = new ResendEmailProvider('re_test_key', {
      emails: { send: sendMock },
    } as never);

    await expect(
      provider.send({ to: 'a@b.com', subject: 's', html: 'h', text: 't' })
    ).rejects.toThrow(/RESEND_INVALID_SENDER/);
  });

  it('classifies thrown network errors as RESEND_NETWORK_ERROR', async () => {
    const sendMock = jest.fn(async () => {
      throw new Error('fetch failed');
    });
    const provider = new ResendEmailProvider('re_test_key', {
      emails: { send: sendMock },
    } as never);

    await expect(
      provider.send({ to: 'a@b.com', subject: 's', html: 'h', text: 't' })
    ).rejects.toThrow(/RESEND_NETWORK_ERROR: fetch failed/);
  });
});
