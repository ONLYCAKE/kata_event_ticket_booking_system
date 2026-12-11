import { useCallback, useEffect, useMemo, useState } from 'react';
import { Calendar, MapPin, RefreshCw, Ticket } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { EmptyState } from '../../../components/common/EmptyState';
import { ErrorState } from '../../../components/common/ErrorState';
import { LoadingState } from '../../../components/common/LoadingState';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { cn, formatUtcDateTime } from '../../../lib/utils';
import { extractApiError } from '../../../services/api-client';
import { CustomerTicketItem } from '../../../types/api.types';
import { fetchMyTickets } from '../api/tickets-api';

type TicketFilterTab = 'ALL' | 'UPCOMING' | 'USED' | 'CANCELLED';

const TABS: { key: TicketFilterTab; label: string }[] = [
  { key: 'ALL', label: 'All' },
  { key: 'UPCOMING', label: 'Upcoming' },
  { key: 'USED', label: 'Used' },
  { key: 'CANCELLED', label: 'Cancelled' },
];

export function MyTicketsPage() {
  const navigate = useNavigate();
  const [tickets, setTickets] = useState<CustomerTicketItem[]>([]);
  const [activeTab, setActiveTab] = useState<TicketFilterTab>('ALL');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadTickets = useCallback(
    async (signal?: AbortSignal) => {
      setIsLoading(true);
      setError(null);
      try {
        const list = await fetchMyTickets(signal);
        setTickets(list);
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
    void loadTickets(controller.signal);
    return () => controller.abort();
  }, [loadTickets]);

  const filteredTickets = useMemo(() => {
    const now = Date.now();
    return tickets.filter((ticket) => {
      if (activeTab === 'UPCOMING') {
        return ticket.status === 'ISSUED' && new Date(ticket.event.startsAt).getTime() > now;
      }
      if (activeTab === 'USED') return ticket.status === 'USED';
      if (activeTab === 'CANCELLED') return ticket.status === 'CANCELLED';
      return true;
    });
  }, [tickets, activeTab]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
        <div>
          <h1 className="text-3xl font-bold text-primary-dark">My Tickets</h1>
          <p className="mt-1 text-sm text-text-secondary">
            View your individual digital tickets and QR passes.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => void loadTickets()}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Refresh
          </Button>
          <Link to="/events">
            <Button variant="primary" size="sm">
              Browse Events
            </Button>
          </Link>
        </div>
      </div>

      <div role="tablist" aria-label="Ticket status filter" className="flex flex-wrap gap-2">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={cn(
              'rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors',
              activeTab === tab.key
                ? 'border-primary bg-primary text-white'
                : 'border-border bg-surface text-text-secondary hover:bg-bg hover:text-primary-dark'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {isLoading && <LoadingState count={3} />}

      {!isLoading && error && <ErrorState message={error} onRetry={() => void loadTickets()} />}

      {!isLoading && !error && filteredTickets.length === 0 && (
        <EmptyState
          title="No tickets found"
          description={
            activeTab === 'ALL'
              ? 'You do not have any digital tickets yet. Book an event to receive your QR tickets.'
              : `No ${activeTab.toLowerCase()} tickets found.`
          }
          action={
            <Link to="/events">
              <Button variant="primary">Explore Events</Button>
            </Link>
          }
        />
      )}

      {!isLoading && !error && filteredTickets.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredTickets.map((ticket) => (
            <Card key={ticket.id} className="flex flex-col justify-between p-5">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="emerald">{ticket.event.category}</Badge>
                  <Badge
                    variant={
                      ticket.status === 'ISSUED'
                        ? 'success'
                        : ticket.status === 'USED'
                          ? 'neutral'
                          : 'danger'
                    }
                  >
                    {ticket.status}
                  </Badge>
                </div>

                <div>
                  <h2 className="line-clamp-1 text-lg font-bold text-primary-dark">
                    {ticket.event.name}
                  </h2>
                  <p className="mt-1 flex items-center gap-1.5 font-mono text-xs font-semibold text-primary">
                    <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
                    {ticket.ticketNumber}
                  </p>
                </div>

                <div className="space-y-1.5 text-xs text-text-secondary">
                  <p className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                    <span className="truncate">{ticket.event.venue}</span>
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                    <span>{formatUtcDateTime(ticket.event.startsAt)}</span>
                  </p>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-border pt-4">
                <span className="text-[11px] text-text-secondary">
                  Issued {formatUtcDateTime(ticket.issuedAt)}
                </span>
                <Link to={`/my-tickets/${ticket.id}`}>
                  <Button variant="primary" size="sm">
                    View Ticket
                  </Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

