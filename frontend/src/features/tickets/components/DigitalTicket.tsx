import { Calendar, CheckCircle2, MapPin, QrCode, ShieldAlert, Ticket } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { Badge } from '../../../components/ui/Badge';
import { Card } from '../../../components/ui/Card';
import { formatUtcDateTime } from '../../../lib/utils';
import { CustomerTicketItem, TicketStatus } from '../../../types/api.types';

function getStatusBadgeVariant(status: TicketStatus): 'success' | 'neutral' | 'danger' {
  if (status === 'ISSUED') return 'success';
  if (status === 'USED') return 'neutral';
  return 'danger';
}

export interface DigitalTicketProps {
  ticket: CustomerTicketItem;
  qrToken?: string | null;
}

export function DigitalTicket({ ticket, qrToken }: DigitalTicketProps) {
  const isIssued = ticket.status === 'ISSUED';
  const isUsed = ticket.status === 'USED';
  const isCancelled = ticket.status === 'CANCELLED';

  return (
    <Card className="overflow-hidden">
      <div className="bg-primary-dark px-6 py-6 text-white sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="gold">{ticket.event.category}</Badge>
            <Badge className="border-white/25 bg-white/10 text-white">
              {ticket.event.eventCode}
            </Badge>
          </div>
          <Badge variant={getStatusBadgeVariant(ticket.status)}>{ticket.status}</Badge>
        </div>

        <h1 className="mt-4 text-2xl font-extrabold text-white sm:text-3xl">
          {ticket.event.name}
        </h1>
      </div>

      <div className="grid gap-6 p-6 sm:p-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-border bg-bg p-3.5">
              <span className="text-xs font-medium uppercase tracking-wide text-text-secondary">
                Ticket Number
              </span>
              <p className="mt-1 flex items-center gap-1.5 font-mono text-sm font-bold text-primary-dark">
                <Ticket className="h-4 w-4 text-primary" aria-hidden="true" />
                {ticket.ticketNumber}
              </p>
            </div>

            <div className="rounded-lg border border-border bg-bg p-3.5">
              <span className="text-xs font-medium uppercase tracking-wide text-text-secondary">
                Venue
              </span>
              <p className="mt-1 flex items-center gap-1.5 text-sm font-medium text-primary-dark">
                <MapPin className="h-4 w-4 text-accent" aria-hidden="true" />
                {ticket.event.venue}
              </p>
            </div>

            <div className="rounded-lg border border-border bg-bg p-3.5">
              <span className="text-xs font-medium uppercase tracking-wide text-text-secondary">
                Event Date &amp; Time
              </span>
              <p className="mt-1 flex items-center gap-1.5 text-sm font-medium text-primary-dark">
                <Calendar className="h-4 w-4 text-primary" aria-hidden="true" />
                {formatUtcDateTime(ticket.event.startsAt)}
              </p>
            </div>

            <div className="rounded-lg border border-border bg-bg p-3.5">
              <span className="text-xs font-medium uppercase tracking-wide text-text-secondary">
                Issued At
              </span>
              <p className="mt-1 text-sm font-medium text-primary-dark">
                {formatUtcDateTime(ticket.issuedAt)}
              </p>
            </div>
          </div>

          <div className="rounded-lg border border-border bg-bg/60 p-3.5 text-xs text-text-secondary">
            <p>
              Booking Reference:{' '}
              <code className="rounded bg-surface px-1.5 py-0.5 text-primary-dark">
                {ticket.bookingId}
              </code>
            </p>
            {ticket.checkedInAt && (
              <p className="mt-1.5 flex items-center gap-1.5 font-medium text-primary-dark">
                <CheckCircle2 className="h-3.5 w-3.5 text-success" aria-hidden="true" />
                Checked in at {formatUtcDateTime(ticket.checkedInAt)}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-bg p-6 text-center lg:col-span-5">
          {isIssued && qrToken ? (
            <>
              <div
                aria-label={`QR code for ticket ${ticket.ticketNumber}`}
                className="rounded-xl border border-border bg-surface p-4 shadow-xs"
              >
                <QRCodeSVG
                  value={qrToken}
                  size={180}
                  level="M"
                  bgColor="#FFFFFF"
                  fgColor="#123C32"
                />
              </div>
              <p className="mt-3 text-xs font-medium text-primary-dark">
                Show this QR code at the event entrance
              </p>
            </>
          ) : isCancelled ? (
            <div className="space-y-2 py-6">
              <ShieldAlert className="mx-auto h-10 w-10 text-error" aria-hidden="true" />
              <p className="text-sm font-semibold text-error">Ticket Cancelled</p>
              <p className="text-xs text-text-secondary">
                This ticket is no longer valid for event entry.
              </p>
            </div>
          ) : isUsed ? (
            <div className="space-y-2 py-6">
              <CheckCircle2 className="mx-auto h-10 w-10 text-success" aria-hidden="true" />
              <p className="text-sm font-semibold text-primary-dark">Ticket Already Used</p>
              <p className="text-xs text-text-secondary">
                Checked in{ticket.checkedInAt ? ` on ${formatUtcDateTime(ticket.checkedInAt)}` : ''}.
              </p>
            </div>
          ) : (
            <div className="space-y-2 py-6">
              <QrCode className="mx-auto h-10 w-10 text-text-secondary" aria-hidden="true" />
              <p className="text-sm font-semibold text-primary-dark">QR Token Session Expired</p>
              <p className="text-xs text-text-secondary">
                For security, raw QR tokens are held only in memory during your active booking
                session.
              </p>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}

