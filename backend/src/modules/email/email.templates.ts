import {
  BookingConfirmationTemplatePayload,
  EmailTemplateName,
  EmailVerificationTemplatePayload,
} from './email.types';

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export interface RenderedEmail {
  html: string;
  text: string;
}

function wrapEmeraldLayout(title: string, bodyHtml: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background-color:#F7F5ED;font-family:Inter,Arial,sans-serif;color:#202B26;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F7F5ED;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background-color:#FFFFFF;border:1px solid #E5E8E1;border-radius:12px;overflow:hidden;">
          <tr>
            <td style="background-color:#123C32;padding:24px 32px;">
              <span style="font-size:20px;font-weight:700;color:#F7F5ED;letter-spacing:0.3px;">EventPulse</span>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              ${bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="background-color:#F7F5ED;padding:16px 32px;border-top:1px solid #E5E8E1;font-size:12px;color:#68766F;text-align:center;">
              &copy; ${new Date().getUTCFullYear()} EventPulse. All rights reserved.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function renderEmailVerificationTemplate(
  payload: EmailVerificationTemplatePayload
): RenderedEmail {
  const safeName = escapeHtml(payload.recipientName);
  const safeUrl = escapeHtml(payload.verificationUrl);
  const hours = payload.expiresInHours;

  const html = wrapEmeraldLayout(
    'Verify your EventPulse email',
    `<h1 style="margin:0 0 16px;font-size:22px;color:#123C32;">Verify your email address</h1>
     <p style="margin:0 0 16px;font-size:15px;line-height:1.6;">Hi ${safeName},</p>
     <p style="margin:0 0 24px;font-size:15px;line-height:1.6;">
       Welcome to EventPulse! Please verify your email address to activate your account and start booking live events.
     </p>
     <p style="margin:0 0 24px;">
       <a href="${safeUrl}" style="display:inline-block;background-color:#167D63;color:#FFFFFF;text-decoration:none;font-weight:600;font-size:15px;padding:12px 24px;border-radius:8px;">
         Verify Email
       </a>
     </p>
     <p style="margin:0 0 12px;font-size:13px;color:#68766F;">
       This link expires in ${hours} hours. If the button does not work, copy and paste this URL into your browser:<br />
       <a href="${safeUrl}" style="color:#167D63;word-break:break-all;">${safeUrl}</a>
     </p>
     <p style="margin:0;font-size:13px;color:#68766F;">
       If you did not create an EventPulse account, you can safely ignore this email.
     </p>`
  );

  const text = [
    `Hi ${payload.recipientName},`,
    '',
    'Welcome to EventPulse! Please verify your email address to activate your account.',
    `Verify Email: ${payload.verificationUrl}`,
    '',
    `This link expires in ${hours} hours.`,
    'If you did not create an EventPulse account, you can safely ignore this email.',
  ].join('\n');

  return { html, text };
}

export function renderBookingConfirmationTemplate(
  payload: BookingConfirmationTemplatePayload
): RenderedEmail {
  const safeName = escapeHtml(payload.recipientName);
  const safeRef = escapeHtml(payload.bookingReference);
  const safeEvent = escapeHtml(payload.eventName);
  const safeDate = escapeHtml(payload.eventDateTime);
  const safeVenue = escapeHtml(payload.venue);
  const safeTotal = escapeHtml(payload.totalPrice);
  const safeSupport = escapeHtml(payload.supportEmail);

  const ticketRowsHtml = payload.tickets
    .map(
      (t) => `<tr>
        <td style="padding:10px 12px;border-bottom:1px solid #E5E8E1;font-family:monospace;font-size:13px;">${escapeHtml(t.ticketNumber)}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #E5E8E1;text-align:right;">
          <a href="${escapeHtml(t.ticketUrl)}" style="color:#167D63;font-weight:600;text-decoration:none;font-size:13px;">View Ticket &rarr;</a>
        </td>
      </tr>`
    )
    .join('');

  const html = wrapEmeraldLayout(
    `Booking Confirmed: ${payload.eventName}`,
    `<h1 style="margin:0 0 12px;font-size:22px;color:#123C32;">Your booking is confirmed!</h1>
     <p style="margin:0 0 20px;font-size:15px;line-height:1.6;">Hi ${safeName}, thank you for booking with EventPulse.</p>
     <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F7F5ED;border:1px solid #E5E8E1;border-radius:8px;padding:16px;margin-bottom:24px;font-size:14px;">
       <tr><td style="padding:4px 0;color:#68766F;">Booking Reference:</td><td style="padding:4px 0;font-weight:600;text-align:right;">${safeRef}</td></tr>
       <tr><td style="padding:4px 0;color:#68766F;">Event:</td><td style="padding:4px 0;font-weight:600;text-align:right;">${safeEvent}</td></tr>
       <tr><td style="padding:4px 0;color:#68766F;">Date &amp; Time:</td><td style="padding:4px 0;text-align:right;">${safeDate}</td></tr>
       <tr><td style="padding:4px 0;color:#68766F;">Venue:</td><td style="padding:4px 0;text-align:right;">${safeVenue}</td></tr>
       <tr><td style="padding:4px 0;color:#68766F;">Tickets:</td><td style="padding:4px 0;text-align:right;">${payload.quantity}</td></tr>
       <tr><td style="padding:4px 0;color:#68766F;">Total Paid:</td><td style="padding:4px 0;font-weight:700;color:#123C32;text-align:right;">${safeTotal}</td></tr>
     </table>
     <h2 style="margin:0 0 12px;font-size:16px;color:#123C32;">Your Digital Tickets</h2>
     <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border:1px solid #E5E8E1;border-radius:8px;margin-bottom:20px;">
       ${ticketRowsHtml}
     </table>
     <p style="margin:0;font-size:13px;color:#68766F;">
       Need help? Contact us at <a href="mailto:${safeSupport}" style="color:#167D63;">${safeSupport}</a>.
     </p>`
  );

  const ticketLinesText = payload.tickets
    .map((t) => `- ${t.ticketNumber}: ${t.ticketUrl}`)
    .join('\n');

  const text = [
    `Hi ${payload.recipientName},`,
    '',
    'Your EventPulse booking is confirmed!',
    `Booking Reference: ${payload.bookingReference}`,
    `Event: ${payload.eventName}`,
    `Date & Time: ${payload.eventDateTime}`,
    `Venue: ${payload.venue}`,
    `Tickets: ${payload.quantity}`,
    `Total: ${payload.totalPrice}`,
    '',
    'Your Digital Tickets:',
    ticketLinesText,
    '',
    `Need help? Contact ${payload.supportEmail}`,
  ].join('\n');

  return { html, text };
}

export function renderEmailTemplate(template: EmailTemplateName, payload: unknown): RenderedEmail {
  switch (template) {
    case 'EMAIL_VERIFICATION':
      return renderEmailVerificationTemplate(payload as EmailVerificationTemplatePayload);
    case 'BOOKING_CONFIRMATION':
      return renderBookingConfirmationTemplate(payload as BookingConfirmationTemplatePayload);
    default:
      throw new Error(`Unsupported email template: ${String(template)}`);
  }
}
