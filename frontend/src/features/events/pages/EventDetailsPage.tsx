import { useCallback, useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  MapPin,
  Minus,
  Plus,
  Ticket,
  Users,
} from 'lucide-react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ErrorState } from '../../../components/common/ErrorState';
import { LoadingState } from '../../../components/common/LoadingState';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { Dialog } from '../../../components/ui/Dialog';
import { useAuth } from '../../../context/auth-context';
import { useToast } from '../../../context/toast-context';
import { calculateDecimalTotal, formatCurrency } from '../../../lib/money';
import { formatUtcDateTime } from '../../../lib/utils';
import { extractApiError } from '../../../services/api-client';
import { BookTicketsResponseData, EventItem } from '../../../types/api.types';
import { bookEventTickets } from '../../bookings/api/bookings-api';
import { setIssuedTicketTokens } from '../../tickets/ticket-token-store';
import { fetchEventById } from '../api/events-api';

export function EventDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, hasPermission } = useAuth();
  const { showToast } = useToast();

  const [event, setEvent] = useState<EventItem | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [isReviewOpen, setIsReviewOpen] = useState(false);
  const [isBooking, setIsBooking] = useState(false);
  const [confirmation, setConfirmation] = useState<BookTicketsResponseData | null>(null);

  const loadEvent = useCallback(
    async (signal?: AbortSignal) => {
      if (!id) return;
      setIsLoading(true);
      setError(null);
      try {
        const fetched = await fetchEventById(id, signal);
        setEvent(fetched);
        setQuantity((prev) =>
          fetched.availableSeats > 0 ? Math.min(Math.max(prev, 1), fetched.availableSeats) : 1
        );
      } catch (err) {
        if ((err as { name?: string })?.name === 'CanceledError') return;
        setError(extractApiError(err).message);
      } finally {
        setIsLoading(false);
      }
    },
    [id]
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadEvent(controller.signal);
    return () => controller.abort();
  }, [loadEvent]);

  if (isLoading) {
    return <LoadingState count={1} />;
  }

  if (error || !event) {
    return (
      <div className="space-y-4">
        <Link
          to="/events"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-text-secondary transition-colors hover:text-primary-dark"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Events
        </Link>
        <ErrorState
          title="Event unavailable"
          message={error ?? 'The requested event was not found.'}
          onRetry={() => void loadEvent()}
        />
      </div>
    );
  }

  const isStarted = new Date(event.startsAt).getTime() <= Date.now();
  const isSoldOut = event.availableSeats <= 0;
  const estimatedTotal = calculateDecimalTotal(event.ticketPrice, quantity);

  const handleBookClick = () => {
    if (!user) {
      navigate('/login', { state: { from: location.pathname } });
      return;
    }

    if (!hasPermission('bookings:create')) {
      navigate('/403', {
        state: {
          message: 'You do not have permission to book tickets.',
          requiredPermission: 'bookings:create',
        },
      });
      return;
    }

    setBookingError(null);
    setIsReviewOpen(true);
  };

  const handleConfirmBooking = async () => {
    setBookingError(null);
    setIsBooking(true);
    try {
      const result = await bookEventTickets(event.id, quantity);
      setIssuedTicketTokens(result.issuedTickets);
      setConfirmation(result);
      setEvent((prev) => (prev ? { ...prev, availableSeats: result.event.availableSeats } : prev));
      setQuantity(1);
      setIsReviewOpen(false);
      showToast({
        title: 'Tickets booked',
        description: `Confirmed ${result.booking.tickets} ticket(s) for ${result.event.name}.`,
        variant: 'success',
      });
      navigate('/my-tickets');
    } catch (err) {
      setIsReviewOpen(false);
      const parsed = extractApiError(err);
      if (parsed.status === 401) {
        navigate('/login', { state: { from: location.pathname } });
        return;
      }
      if (parsed.status === 403) {
        navigate('/403', {
          state: {
            message: parsed.message,
            requiredPermission: parsed.requiredPermission,
          },
        });
        return;
      }
      setBookingError(parsed.message);
      void loadEvent();
    } finally {
      setIsBooking(false);
    }
  };

  return (
    <div className="space-y-6">
      <Link
        to="/events"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-text-secondary transition-colors hover:text-primary-dark"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to Events
      </Link>

      <div className="grid gap-8 lg:grid-cols-3">
        <Card className="overflow-hidden lg:col-span-2">
          <div className="bg-primary-dark px-6 py-8 text-white sm:px-8">
            <div className="flex flex-wrap items-center gap-2.5">
              <Badge variant="gold">{event.category}</Badge>
              <Badge className="border-white/25 bg-white/10 text-white">{event.eventCode}</Badge>
            </div>
            <h1 className="mt-4 text-3xl font-extrabold text-white sm:text-4xl">{event.name}</h1>
          </div>

          <div className="grid gap-4 p-6 sm:grid-cols-2 sm:p-8">
            <div className="rounded-lg border border-border bg-bg p-4">
              <span className="text-xs font-medium uppercase tracking-wide text-text-secondary">
                Venue
              </span>
              <p className="mt-1.5 flex items-center gap-2 font-medium text-primary-dark">
                <MapPin className="h-4 w-4 text-accent" aria-hidden="true" />
                {event.venue}
              </p>
            </div>
            <div className="rounded-lg border border-border bg-bg p-4">
              <span className="text-xs font-medium uppercase tracking-wide text-text-secondary">
                Date &amp; Time
              </span>
              <p className="mt-1.5 flex items-center gap-2 font-medium text-primary-dark">
                <Calendar className="h-4 w-4 text-primary" aria-hidden="true" />
                {formatUtcDateTime(event.startsAt)}
              </p>
            </div>
            <div className="rounded-lg border border-border bg-bg p-4">
              <span className="text-xs font-medium uppercase tracking-wide text-text-secondary">
                Ticket Price
              </span>
              <p className="mt-1.5 text-xl font-bold text-primary-dark">
                {formatCurrency(event.ticketPrice)}
              </p>
            </div>
            <div className="rounded-lg border border-border bg-bg p-4">
              <span className="text-xs font-medium uppercase tracking-wide text-text-secondary">
                Availability
              </span>
              <p className="mt-1.5 flex items-center gap-2 font-medium text-primary-dark">
                <Users className="h-4 w-4 text-success" aria-hidden="true" />
                {isSoldOut ? (
                  <span className="font-semibold text-error">Sold Out</span>
                ) : (
                  `${event.availableSeats} seats available`
                )}
              </p>
            </div>
          </div>
        </Card>

        <Card className="h-fit p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold text-primary-dark">
            <Ticket className="h-5 w-5 text-primary" aria-hidden="true" />
            Reserve Tickets
          </h2>

          {confirmation && (
            <div
              role="status"
              className="mt-4 rounded-lg border border-success/30 bg-success/10 p-4 text-sm text-primary-dark"
            >
              <p className="flex items-center gap-2 font-semibold text-success">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Booking Confirmed!
              </p>
              <p className="mt-1 text-xs text-text-secondary">
                {confirmation.booking.tickets} ticket(s) &middot; Total{' '}
                {formatCurrency(confirmation.booking.totalPrice)}
              </p>
              {confirmation.issuedTickets && confirmation.issuedTickets.length > 0 && (
                <div className="mt-3 space-y-3">
                  <div className="flex flex-wrap gap-1.5">
                    {confirmation.issuedTickets.map((t) => (
                      <Link
                        key={t.id}
                        to={`/my-tickets/${t.id}`}
                        state={{ qrToken: t.qrToken }}
                        className="rounded-md border border-primary/30 bg-surface px-2 py-0.5 font-mono text-[11px] font-semibold text-primary-dark hover:bg-primary-light"
                      >
                        {t.ticketNumber}
                      </Link>
                    ))}
                  </div>
                  <div className="flex flex-col items-center rounded-lg border border-border bg-white p-3">
                    <QRCodeSVG
                      value={
                        confirmation.issuedTickets.length === 1
                          ? confirmation.issuedTickets[0].qrToken
                          : JSON.stringify({
                              bookingId: confirmation.booking.id,
                              tickets: confirmation.issuedTickets.map((t) => ({
                                id: t.id,
                                ticketNumber: t.ticketNumber,
                                token: t.qrToken,
                              })),
                            })
                      }
                      size={140}
                      level="M"
                    />
                    <p className="mt-1.5 text-[11px] text-text-secondary">
                      {confirmation.issuedTickets.length > 1
                        ? `Combined QR for all ${confirmation.issuedTickets.length} tickets`
                        : 'Show this QR code at the entrance'}
                    </p>
                  </div>
                </div>
              )}
              <div className="mt-2.5 flex flex-wrap gap-3">
                <Link
                  to="/my-tickets"
                  className="inline-block text-xs font-semibold text-primary hover:underline"
                >
                  View My Tickets &rarr;
                </Link>
                <Link
                  to="/my-bookings"
                  className="inline-block text-xs font-medium text-text-secondary hover:underline"
                >
                  My Bookings
                </Link>
              </div>
            </div>
          )}

          {bookingError && (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-error/30 bg-error/10 p-3 text-sm text-error"
            >
              {bookingError}
            </div>
          )}

          <div className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="ticket-quantity"
                className="block text-sm font-medium text-text-primary"
              >
                Ticket Quantity
              </label>
              <div className="mt-2 flex items-center gap-3">
                <Button
                  variant="outline"
                  size="sm"
                  aria-label="Decrease ticket quantity"
                  disabled={quantity <= 1 || isSoldOut || isStarted || isBooking}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                >
                  <Minus className="h-4 w-4" aria-hidden="true" />
                </Button>
                <input
                  id="ticket-quantity"
                  type="number"
                  min={1}
                  max={Math.max(1, event.availableSeats)}
                  value={quantity}
                  disabled={isSoldOut || isStarted || isBooking}
                  onChange={(e) => {
                    const next = parseInt(e.target.value, 10);
                    if (Number.isNaN(next)) return;
                    setQuantity(Math.min(Math.max(1, next), Math.max(1, event.availableSeats)));
                  }}
                  className="h-9 w-20 rounded-lg border border-border bg-surface text-center text-sm font-semibold text-primary-dark focus:border-primary focus:outline-none"
                />
                <Button
                  variant="outline"
                  size="sm"
                  aria-label="Increase ticket quantity"
                  disabled={quantity >= event.availableSeats || isSoldOut || isStarted || isBooking}
                  onClick={() => setQuantity((q) => Math.min(event.availableSeats, q + 1))}
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </div>

            <div className="border-t border-border pt-4">
              <div className="flex items-center justify-between text-sm text-text-secondary">
                <span>Estimated Total</span>
                <span className="text-xl font-bold text-primary-dark">
                  {formatCurrency(estimatedTotal)}
                </span>
              </div>
            </div>

            <Button
              variant="primary"
              size="lg"
              className="w-full"
              disabled={isSoldOut || isStarted || isBooking}
              isLoading={isBooking}
              onClick={handleBookClick}
            >
              {isStarted
                ? 'Event Already Started'
                : isSoldOut
                  ? 'Sold Out'
                  : user
                    ? 'Book Tickets'
                    : 'Sign In to Book'}
            </Button>
          </div>
        </Card>
      </div>

      <Dialog
        open={isReviewOpen}
        onClose={() => {
          if (!isBooking) setIsReviewOpen(false);
        }}
        title="Review Your Booking"
        description="Please verify your event details and ticket total before confirming."
      >
        <div className="space-y-4">
          <div className="space-y-2 rounded-lg border border-border bg-bg p-4 text-sm">
            <div className="flex justify-between gap-3">
              <span className="text-text-secondary">Event</span>
              <span className="text-right font-semibold text-primary-dark">{event.name}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-text-secondary">Venue</span>
              <span className="text-right text-text-primary">{event.venue}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-text-secondary">Date &amp; Time</span>
              <span className="text-right text-text-primary">
                {formatUtcDateTime(event.startsAt)}
              </span>
            </div>
            <div className="flex justify-between gap-3 border-t border-border pt-2">
              <span className="text-text-secondary">Tickets</span>
              <span className="font-medium text-primary-dark">
                {quantity} &times; {formatCurrency(event.ticketPrice)}
              </span>
            </div>
            <div className="flex justify-between gap-3 border-t border-border pt-2 text-base font-bold text-primary-dark">
              <span>Total Amount</span>
              <span>{formatCurrency(estimatedTotal)}</span>
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setIsReviewOpen(false)}
              disabled={isBooking}
            >
              Back to Edit
            </Button>
            <Button
              type="button"
              variant="primary"
              isLoading={isBooking}
              onClick={() => void handleConfirmBooking()}
            >
              Confirm Booking
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
