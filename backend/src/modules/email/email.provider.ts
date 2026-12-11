import nodemailer, { Transporter } from 'nodemailer';
import { env } from '../../config/env';
import { EmailProvider, SendEmailInput } from './email.types';

export class SmtpEmailProvider implements EmailProvider {
  private transporter: Transporter;

  constructor(transporter?: Transporter) {
    this.transporter =
      transporter ??
      nodemailer.createTransport({
        host: env.smtp.host,
        port: env.smtp.port,
        secure: env.smtp.secure,
        auth:
          env.smtp.user && env.smtp.password
            ? {
                user: env.smtp.user,
                pass: env.smtp.password,
              }
            : undefined,
      });
  }

  async send(input: SendEmailInput): Promise<void> {
    await this.transporter.sendMail({
      from: `"${env.smtp.fromName}" <${env.smtp.fromAddress}>`,
      to: input.to,
      subject: input.subject,
      html: input.html,
      text: input.text,
    });
  }
}
