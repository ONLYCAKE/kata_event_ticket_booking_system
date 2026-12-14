import { Resend } from 'resend';
import { env } from '../../config/env';
import { EmailProvider, SendEmailInput } from './email.types';

export class ResendEmailProvider implements EmailProvider {
  private client: Resend;

  constructor(apiKey: string = env.resendApiKey, client?: Resend) {
    if (!client && !apiKey) {
      throw new Error('RESEND_API_KEY is required when using ResendEmailProvider.');
    }
    this.client = client ?? new Resend(apiKey);
  }

  async send(input: SendEmailInput): Promise<void> {
    try {
      const { error } = await this.client.emails.send({
        from: `${env.smtp.fromName} <${env.smtp.fromAddress}>`,
        to: input.to,
        subject: input.subject,
        html: input.html,
        text: input.text,
      });

      if (error) {
        const errName = error.name || 'ResendError';
        const errMsg = error.message || 'Unknown Resend API error';
        if (errName === 'validation_error' || /domain|sender|from/i.test(errMsg)) {
          throw new Error(`RESEND_INVALID_SENDER: ${errMsg}`);
        }
        if (/api[_ ]?key|unauthorized|forbidden/i.test(errMsg)) {
          throw new Error(`RESEND_AUTH_ERROR: ${errMsg}`);
        }
        if (/rate[_ ]?limit|too many/i.test(errMsg)) {
          throw new Error(`RESEND_RATE_LIMIT: ${errMsg}`);
        }
        throw new Error(`RESEND_API_ERROR (${errName}): ${errMsg}`);
      }
    } catch (err) {
      if (err instanceof Error && err.message.startsWith('RESEND_')) {
        throw err;
      }
      const message = err instanceof Error ? err.message : 'Network error';
      throw new Error(`RESEND_NETWORK_ERROR: ${message}`);
    }
  }
}
