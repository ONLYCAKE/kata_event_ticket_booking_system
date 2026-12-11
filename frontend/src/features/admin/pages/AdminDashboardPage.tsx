import { useCallback, useEffect, useState } from 'react';
import { CalendarDays, CheckCircle2, PlusCircle, Ticket, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ErrorState } from '../../../components/common/ErrorState';
import { LoadingState } from '../../../components/common/LoadingState';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { useAuth } from '../../../context/auth-context';
import { formatCurrency } from '../../../lib/money';
import { formatUtcDateTime } from '../../../lib/utils';
import { extractApiError } from '../../../services/api-client';
import { EventItem } from '../../../types/api.types';
import { fetchUpcomingEvents } from '../../events/api/events-api';
import { CreateEventDialog } from '../components/CreateEventDialog';

export function AdminDashboardPage() {
  const { hasPermission } = useAuth();
  const [upcomingEvents, setUpcomingEvents] = useState<EventItem[]>([]);
  const [upcomingTotal, setUpcomingTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const loadDashboard = useCallback(async (signal?: AbortSignal) => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await fetchUpcomingEvents(1, 5, signal);
      setUpcomingEvents(result.events);
      setUpcomingTotal(result.meta.total);
    } catch (err) {
      if ((err as { name?: string })?.name === 'CanceledError') return;
      setError(extractApiError(err).message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadDashboard(controller.signal);
    return () => controller.abort();
  }, [loadDashboard]);

  const availableUpcomingCount = upcomingEvents.filter((e) => e.availableSeats > 0).length;
  const soldOutUpcomingCount = upcomingEvents.filter((e) => e.availableSeats === 0).length;
  const totalAvailableSeats = upcomingEvents.reduce((sum, e) => sum + e.availableSeats, 0);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
        <div>
          <h1 className="text-3xl font-bold text-primary-dark">Admin Dashboard</h1>
          <p className="mt-1 text-sm text-text-secondary">
            Live overview of upcoming events and inventory management shortcuts.
          </p>
        </div>
        <div className="flex gap-3">
          <Link to="/admin/events">
            <Button variant="outline">Manage Events</Button>
          </Link>
          {hasPermission('events:create') && (
            <Button variant="primary" onClick={() => setIsCreateOpen(true)}>
              <PlusCircle className="h-4 w-4" aria-hidden="true" />
              Create Event
            </Button>
          )}
        </div>
      </div>

      {isLoading && <LoadingState count={2} />}

      {!isLoading && error && <ErrorState message={error} onRetry={() => void loadDashboard()} />}

      {!isLoading && !error && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-text-secondary">Upcoming Events</span>
                <CalendarDays className="h-5 w-5 text-primary" aria-hidden="true" />
              </div>
              <p className="mt-3 text-3xl font-extrabold text-primary-dark">{upcomingTotal}</p>
              <p className="mt-1 text-xs text-text-secondary">Total upcoming in catalog</p>
            </Card>

            <Card className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-text-secondary">With Seats Open</span>
                <CheckCircle2 className="h-5 w-5 text-success" aria-hidden="true" />
              </div>
              <p className="mt-3 text-3xl font-extrabold text-primary-dark">
                {availableUpcomingCount}
              </p>
              <p className="mt-1 text-xs text-text-secondary">Among next {upcomingEvents.length} events</p>
            </Card>

            <Card className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-text-secondary">Sold Out</span>
                <Users className="h-5 w-5 text-warning" aria-hidden="true" />
              </div>
              <p className="mt-3 text-3xl font-extrabold text-primary-dark">
                {soldOutUpcomingCount}
              </p>
              <p className="mt-1 text-xs text-text-secondary">Among next {upcomingEvents.length} events</p>
            </Card>

            <Card className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-text-secondary">Available Seats</span>
                <Ticket className="h-5 w-5 text-accent" aria-hidden="true" />
              </div>
              <p className="mt-3 text-3xl font-extrabold text-primary-dark">
                {totalAvailableSeats}
              </p>
              <p className="mt-1 text-xs text-text-secondary">
                Total open seats across next {upcomingEvents.length} events
              </p>
            </Card>
          </div>

          <Card className="p-6">
            <h2 className="text-lg font-bold text-primary-dark">Next Upcoming Events</h2>
            {upcomingEvents.length === 0 ? (
              <p className="mt-3 text-sm text-text-secondary">No upcoming events scheduled.</p>
            ) : (
              <div className="mt-4 divide-y divide-border">
                {upcomingEvents.map((event) => (
                  <div
                    key={event.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3.5 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-primary-dark">{event.name}</p>
                      <p className="text-xs text-text-secondary">
                        {event.eventCode} &middot; {event.venue} &middot;{' '}
                        {formatUtcDateTime(event.startsAt)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge variant={event.availableSeats === 0 ? 'danger' : 'success'}>
                        {event.availableSeats} seats
                      </Badge>
                      <span className="font-semibold text-primary-dark">
                        {formatCurrency(event.ticketPrice)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </>
      )}
      <CreateEventDialog
        open={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSuccess={() => {
          void loadDashboard();
        }}
      />
    </div>
  );
}
