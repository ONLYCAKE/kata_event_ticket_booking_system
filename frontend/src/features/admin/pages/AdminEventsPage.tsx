import { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, PlusCircle, Trash2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { ConfirmDialog } from '../../../components/common/ConfirmDialog';
import { EmptyState } from '../../../components/common/EmptyState';
import { ErrorState } from '../../../components/common/ErrorState';
import { LoadingState } from '../../../components/common/LoadingState';
import { Pagination } from '../../../components/common/Pagination';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { Input } from '../../../components/ui/Input';
import { Select } from '../../../components/ui/Select';
import { useAuth } from '../../../context/auth-context';
import { useToast } from '../../../context/toast-context';
import { formatCurrency } from '../../../lib/money';
import { formatUtcDateTime } from '../../../lib/utils';
import { extractApiError } from '../../../services/api-client';
import { EventCategory, EventItem, PaginationMeta } from '../../../types/api.types';
import { searchEvents } from '../../events/api/events-api';
import { deleteAdminEvent } from '../api/admin-events-api';
import { AddSeatsDialog } from '../components/AddSeatsDialog';
import { CreateEventDialog } from '../components/CreateEventDialog';

const CATEGORIES: EventCategory[] = ['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE'];

export function AdminEventsPage() {
  const { hasPermission } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [nameFilter, setNameFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<EventCategory | ''>('');
  const [page, setPage] = useState(1);

  const [events, setEvents] = useState<EventItem[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({ page: 1, limit: 10, total: 0, totalPages: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [eventToDelete, setEventToDelete] = useState<EventItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [eventForSeats, setEventForSeats] = useState<EventItem | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const loadEvents = useCallback(
    async (signal?: AbortSignal) => {
      setIsLoading(true);
      setError(null);
      try {
        const result = await searchEvents(
          {
            name: nameFilter,
            category: categoryFilter,
            page,
            limit: 10,
          },
          signal
        );
        setEvents(result.events);
        setMeta(result.meta);
      } catch (err) {
        if ((err as { name?: string })?.name === 'CanceledError') return;
        setError(extractApiError(err).message);
      } finally {
        setIsLoading(false);
      }
    },
    [nameFilter, categoryFilter, page]
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadEvents(controller.signal);
    return () => controller.abort();
  }, [loadEvents]);

  const handleConfirmDelete = async () => {
    if (!eventToDelete || isDeleting) return;
    setIsDeleting(true);
    try {
      await deleteAdminEvent(eventToDelete.id);
      showToast({
        title: 'Event deleted',
        description: `${eventToDelete.name} has been deleted.`,
        variant: 'success',
      });
      setEventToDelete(null);
      await loadEvents();
    } catch (err) {
      const parsed = extractApiError(err);
      if (parsed.status === 403) {
        setEventToDelete(null);
        navigate('/403', {
          state: { message: parsed.message, requiredPermission: parsed.requiredPermission },
        });
        return;
      }
      showToast({
        title: 'Cannot delete event',
        description: parsed.message,
        variant: 'error',
      });
      setEventToDelete(null);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
        <div>
          <h1 className="text-3xl font-bold text-primary-dark">Manage Events</h1>
          <p className="mt-1 text-sm text-text-secondary">
            Search, edit, delete eligible events, and add seat inventory.
          </p>
        </div>

        {hasPermission('events:create') && (
          <Button variant="primary" onClick={() => setIsCreateOpen(true)}>
            <PlusCircle className="h-4 w-4" aria-hidden="true" />
            Create Event
          </Button>
        )}
      </div>

      <Card className="p-4 sm:p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Search events"
            type="search"
            placeholder="Filter by event name..."
            value={nameFilter}
            onChange={(e) => {
              setNameFilter(e.target.value);
              setPage(1);
            }}
          />
          <Select
            id="admin-category"
            label="Category"
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value as EventCategory | '');
              setPage(1);
            }}
          >
            <option value="">All Categories</option>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </Select>
        </div>
      </Card>

      {isLoading && <LoadingState count={3} />}

      {!isLoading && error && <ErrorState message={error} onRetry={() => void loadEvents()} />}

      {!isLoading && !error && events.length === 0 && (
        <EmptyState
          title="No events found"
          description="No events match your current filters, or no events have been created yet."
          action={
            hasPermission('events:create') ? (
              <Button variant="primary" onClick={() => setIsCreateOpen(true)}>
                Create First Event
              </Button>
            ) : undefined
          }
        />
      )}

      {!isLoading && !error && events.length > 0 && (
        <>
          <Card className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-bg/70 text-xs uppercase tracking-wide text-text-secondary">
                <tr>
                  <th className="px-4 py-3 font-semibold">Event</th>
                  <th className="px-4 py-3 font-semibold">Category</th>
                  <th className="px-4 py-3 font-semibold">Venue</th>
                  <th className="px-4 py-3 font-semibold">Starts At</th>
                  <th className="px-4 py-3 font-semibold">Price</th>
                  <th className="px-4 py-3 font-semibold">Seats</th>
                  <th className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {events.map((event) => (
                  <tr key={event.id} className="transition-colors hover:bg-bg/60">
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-primary-dark">{event.name}</p>
                      <p className="text-xs text-text-secondary">{event.eventCode}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge variant="emerald">{event.category}</Badge>
                    </td>
                    <td className="px-4 py-3.5 text-text-secondary">{event.venue}</td>
                    <td className="px-4 py-3.5 text-text-secondary">
                      {formatUtcDateTime(event.startsAt)}
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-primary-dark">
                      {formatCurrency(event.ticketPrice)}
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge variant={event.availableSeats === 0 ? 'danger' : 'success'}>
                        {event.availableSeats}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex justify-end gap-2">
                        {hasPermission('events:add_seats') && (
                          <Button
                            variant="outline"
                            size="sm"
                            aria-label={`Add seats to ${event.name}`}
                            onClick={() => setEventForSeats(event)}
                          >
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                            Seats
                          </Button>
                        )}
                        {hasPermission('events:update') && (
                          <Link to={`/admin/events/${event.id}/edit`}>
                            <Button variant="ghost" size="sm" aria-label={`Edit ${event.name}`}>
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                              Edit
                            </Button>
                          </Link>
                        )}
                        {hasPermission('events:delete') && (
                          <Button
                            variant="danger"
                            size="sm"
                            aria-label={`Delete ${event.name}`}
                            onClick={() => setEventToDelete(event)}
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Delete
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>

          <div className="space-y-3 md:hidden">
            {events.map((event) => (
              <Card key={event.id} className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="font-bold text-primary-dark">{event.name}</h2>
                    <p className="text-xs text-text-secondary">{event.eventCode}</p>
                  </div>
                  <Badge variant="emerald">{event.category}</Badge>
                </div>
                <div className="space-y-1 text-xs text-text-secondary">
                  <p>{event.venue}</p>
                  <p>{formatUtcDateTime(event.startsAt)}</p>
                  <p className="font-medium text-primary-dark">
                    {formatCurrency(event.ticketPrice)} &middot; {event.availableSeats} seats
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 border-t border-border pt-3">
                  {hasPermission('events:add_seats') && (
                    <Button variant="outline" size="sm" onClick={() => setEventForSeats(event)}>
                      Add Seats
                    </Button>
                  )}
                  {hasPermission('events:update') && (
                    <Link to={`/admin/events/${event.id}/edit`}>
                      <Button variant="ghost" size="sm">
                        Edit
                      </Button>
                    </Link>
                  )}
                  {hasPermission('events:delete') && (
                    <Button variant="danger" size="sm" onClick={() => setEventToDelete(event)}>
                      Delete
                    </Button>
                  )}
                </div>
              </Card>
            ))}
          </div>

          <Pagination page={meta.page} totalPages={meta.totalPages} onPageChange={setPage} />
        </>
      )}

      <ConfirmDialog
        open={Boolean(eventToDelete)}
        onClose={() => {
          if (!isDeleting) setEventToDelete(null);
        }}
        onConfirm={() => void handleConfirmDelete()}
        isLoading={isDeleting}
        title="Delete event?"
        description={
          eventToDelete
            ? `Are you sure you want to delete "${eventToDelete.name}"? Events with existing bookings cannot be deleted.`
            : ''
        }
        confirmLabel="Confirm Delete"
      />

      <AddSeatsDialog
        event={eventForSeats}
        onClose={() => setEventForSeats(null)}
        onSuccess={() => {
          void loadEvents();
        }}
      />

      <CreateEventDialog
        open={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSuccess={() => {
          void loadEvents();
        }}
      />
    </div>
  );
}
