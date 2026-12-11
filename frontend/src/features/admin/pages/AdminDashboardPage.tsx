import { useCallback, useEffect, useState } from 'react';
import { CalendarDays, PlusCircle, Ticket } from 'lucide-react';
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

export function AdminDashboardPage() {
  const { hasPermission } = useAuth();
  const [upcomingEvents, setUpcomingEvents] = useState<EventItem[]>([]);
  const [upcomingTotal, setUpcomingTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[#F8F8FC]">Admin Dashboard</h1>
          <p className="mt-1 text-sm text-[#F8F8FC]/70">
            Live overview of upcoming events and quick management shortcuts.
          </p>
        </div>
        <div className="flex gap-3">
          <Link to="/admin/events">
            <Button variant="outline">Manage Events</Button>
          </Link>
          {hasPermission('events:create') && (
            <Link to="/admin/events/create">
              <Button variant="primary">
                <PlusCircle className="h-4 w-4" aria-hidden="true" />
                Create Event
              </Button>
            </Link>
          )}
        </div>
      </div>

      {isLoading && <LoadingState count={2} />}

      {!isLoading && error && <ErrorState message={error} onRetry={() => void loadDashboard()} />}

      {!isLoading && !error && (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Card className="p-6">
              <div className="flex items-center justify-between">
                <span className="text-sm text-[#F8F8FC]/70">Upcoming Events</span>
                <CalendarDays className="h-5 w-5 text-[#6C5CE7]" aria-hidden="true" />
              </div>
              <p className="mt-3 text-3xl font-extrabold text-[#F8F8FC]">{upcomingTotal}</p>
              <p className="mt-1 text-xs text-[#F8F8FC]/55">
                Reported directly by <code>GET /api/events</code> pagination metadata.
              </p>
            </Card>

            <Card className="p-6">
              <div className="flex items-center justify-between">
                <span className="text-sm text-[#F8F8FC]/70">Inventory Actions</span>
                <Ticket className="h-5 w-5 text-[#FF8A5B]" aria-hidden="true" />
              </div>
              <p className="mt-3 text-base font-semibold text-[#F8F8FC]">
                Create, update, delete, or add seats
              </p>
              <Link
                to="/admin/events"
                className="mt-2 inline-block text-xs font-medium text-[#FF8A5B] hover:underline"
              >
                Open Event Management &rarr;
              </Link>
            </Card>
          </div>

          <Card className="p-6">
            <h2 className="text-lg font-bold text-[#F8F8FC]">Next Upcoming Events</h2>
            {upcomingEvents.length === 0 ? (
              <p className="mt-3 text-sm text-[#F8F8FC]/65">No upcoming events scheduled.</p>
            ) : (
              <div className="mt-4 divide-y divide-white/10">
                {upcomingEvents.map((event) => (
                  <div
                    key={event.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-[#F8F8FC]">{event.name}</p>
                      <p className="text-xs text-[#F8F8FC]/60">
                        {event.eventCode} &middot; {event.venue} &middot;{' '}
                        {formatUtcDateTime(event.startsAt)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge variant={event.availableSeats === 0 ? 'danger' : 'success'}>
                        {event.availableSeats} seats
                      </Badge>
                      <span className="font-semibold">{formatCurrency(event.ticketPrice)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
