import { useCallback, useEffect, useState } from 'react';
import { Calendar, MapPin, Ticket } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { ConfirmDialog } from '../../../components/common/ConfirmDialog';
import { EmptyState } from '../../../components/common/EmptyState';
import { ErrorState } from '../../../components/common/ErrorState';
import { LoadingState } from '../../../components/common/LoadingState';
import { Pagination } from '../../../components/common/Pagination';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { useToast } from '../../../context/toast-context';
import { formatCurrency } from '../../../lib/money';
import { formatUtcDateTime } from '../../../lib/utils';
import { extractApiError } from '../../../services/api-client';
import { BookingHistoryItem, PaginationMeta } from '../../../types/api.types';
import { cancelUserBooking, fetchMyBookings } from '../api/bookings-api';

export function MyBookingsPage() {
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [bookings, setBookings] = useState<BookingHistoryItem[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({ page: 1, limit: 10, total: 0, totalPages: 0 });
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedBooking, setSelectedBooking] = useState<BookingHistoryItem | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);

  const loadBookings = useCallback(
    async (targetPage: number, signal?: AbortSignal) => {
      setIsLoading(true);
      setError(null);
      try {
        const result = await fetchMyBookings(targetPage, 10, signal);
        setBookings(result.bookings);
        setMeta(result.meta);
      } catch (err) {
        if ((err as { name?: string })?.name === 'CanceledError') return;
        const parsed = extractApiError(err);
        if (parsed.status === 403) {
          navigate('/403', {
            state: { message: parsed.message, requiredPermission: parsed.requiredPermission },
          });
          return;
        }
        setError(parsed.message);
      } finally {
        setIsLoading(false);
      }
    },
    [navigate]
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadBookings(page, controller.signal);
    return () => controller.abort();
  }, [loadBookings, page]);

  const handleConfirmCancel = async () => {
    if (!selectedBooking || isCancelling) return;
    setIsCancelling(true);
    try {
      await cancelUserBooking(selectedBooking.id);
      showToast({
        title: 'Booking cancelled',
        description: `Cancelled tickets for ${selectedBooking.event.name}.`,
        variant: 'success',
      });
      setSelectedBooking(null);
      await loadBookings(page);
    } catch (err) {
      const parsed = extractApiError(err);
      showToast({
        title: 'Cancellation failed',
        description: parsed.message,
        variant: 'error',
      });
    } finally {
      setIsCancelling(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
        <div>
          <h1 className="text-3xl font-bold text-primary-dark">My Bookings</h1>
          <p className="mt-1 text-sm text-text-secondary">
            Review your ticket reservations and cancel eligible upcoming bookings.
          </p>
        </div>
        <Link to="/events">
          <Button variant="outline" size="sm">
            Browse More Events
          </Button>
        </Link>
      </div>

      {isLoading && <LoadingState count={3} />}

      {!isLoading && error && (
        <ErrorState message={error} onRetry={() => void loadBookings(page)} />
      )}

      {!isLoading && !error && bookings.length === 0 && (
        <EmptyState
          title="No bookings yet"
          description="You haven't booked any tickets yet. Explore upcoming events to reserve your seats."
          action={
            <Link to="/events">
              <Button variant="primary">Explore Events</Button>
            </Link>
          }
        />
      )}

      {!isLoading && !error && bookings.length > 0 && (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const isConfirmed = booking.status === 'CONFIRMED';
            const isFuture = new Date(booking.event.startsAt).getTime() > Date.now();
            const canCancel = isConfirmed && isFuture;

            return (
              <Card key={booking.id} className="p-5 sm:p-6">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <Badge variant={isConfirmed ? 'success' : 'neutral'}>{booking.status}</Badge>
                      <span className="text-xs text-text-secondary">
                        Ref: <code className="rounded bg-bg px-1.5 py-0.5">{booking.id}</code>
                      </span>
                    </div>

                    <h2 className="text-xl font-bold text-primary-dark">
                      <Link
                        to={`/events/${booking.event.id}`}
                        className="transition-colors hover:text-primary"
                      >
                        {booking.event.name}
                      </Link>
                    </h2>

                    <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-text-secondary">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-4 w-4 text-accent" aria-hidden="true" />
                        {booking.event.venue}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-4 w-4 text-primary" aria-hidden="true" />
                        {formatUtcDateTime(booking.event.startsAt)}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Ticket className="h-4 w-4 text-success" aria-hidden="true" />
                        {booking.tickets} ticket(s)
                      </span>
                    </div>

                    <p className="text-xs text-text-secondary">
                      Booked on {formatUtcDateTime(booking.bookedAt)}
                      {booking.cancelledAt &&
                        ` · Cancelled on ${formatUtcDateTime(booking.cancelledAt)}`}
                    </p>
                  </div>

                  <div className="flex flex-row items-center justify-between gap-4 border-t border-border pt-4 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
                    <div className="text-left sm:text-right">
                      <span className="block text-xs text-text-secondary">Total Paid</span>
                      <span className="text-xl font-bold text-primary-dark">
                        {formatCurrency(booking.totalPrice)}
                      </span>
                    </div>

                    {canCancel && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="border-error/40 text-error hover:bg-error/10 hover:border-error"
                        onClick={() => setSelectedBooking(booking)}
                      >
                        Cancel Booking
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}

          <Pagination page={meta.page} totalPages={meta.totalPages} onPageChange={setPage} />
        </div>
      )}

      <ConfirmDialog
        open={Boolean(selectedBooking)}
        onClose={() => {
          if (!isCancelling) setSelectedBooking(null);
        }}
        onConfirm={() => void handleConfirmCancel()}
        isLoading={isCancelling}
        title="Cancel this booking?"
        description={
          selectedBooking
            ? `Are you sure you want to cancel ${selectedBooking.tickets} ticket(s) for ${selectedBooking.event.name}? Your seats will be released.`
            : ''
        }
        confirmLabel="Confirm Cancellation"
        cancelLabel="Keep Booking"
      />
    </div>
  );
}
