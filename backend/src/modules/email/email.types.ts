import type { Prisma } from '@prisma/client';

export type EmailTemplateName = 'EMAIL_VERIFICATION' | 'BOOKING_CONFIRMATION';

export interface EmailVerificationTemplatePayload {
  recipientName: string;
  verificationUrl: string;
  expiresInHours: number;
}

export interface BookingConfirmationTicketItem {
  ticketId: string;
  ticketNumber: string;
  ticketUrl: string;
}

export interface BookingConfirmationTemplatePayload {
  recipientName: string;
  bookingReference: string;
  eventName: string;
  eventDateTime: string;
  venue: string;
  quantity: number;
  totalPrice: string;
  supportEmail: string;
  tickets: BookingConfirmationTicketItem[];
}

export type EmailTemplatePayloadMap = {
  EMAIL_VERIFICATION: EmailVerificationTemplatePayload;
  BOOKING_CONFIRMATION: BookingConfirmationTemplatePayload;
};

export interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export interface QueueEmailInput<T extends EmailTemplateName = EmailTemplateName> {
  recipient: string;
  subject: string;
  template: T;
  payload: EmailTemplatePayloadMap[T];
}

export interface EmailOutboxRecord {
  id: string;
  recipient: string;
  subject: string;
  template: string;
  payload: Prisma.JsonValue;
  status: 'PENDING' | 'PROCESSING' | 'SENT' | 'FAILED';
  attempts: number;
  nextAttemptAt: Date;
  sentAt: Date | null;
  lastError: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface EmailProvider {
  send(input: SendEmailInput): Promise<void>;
}
