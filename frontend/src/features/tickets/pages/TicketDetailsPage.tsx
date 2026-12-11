import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ErrorState } from '../../../components/common/ErrorState';
import { LoadingState } from '../../../components/common/LoadingState';
import { extractApiError } from '../../../services/api-client';
import { CustomerTicketItem } from '../../../types/api.types';
import { fetchMyTicketById } from '../api/tickets-api';
import { DigitalTicket } from '../components/DigitalTicket';
import { getIssuedTicketToken } from '../ticket-token-store';

export function TicketDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const navigate = useNavigate();

  const [ticket, setTicket] = useState<CustomerTicketItem | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const navToken = (location.state as { qrToken?: string } | null)?.qrToken ?? null;
  const qrToken = navToken ?? (id ? getIssuedTicketToken(id) : null) ?? ticket?.qrToken ?? null;

  const loadTicket = useCallback(
    async (signal?: AbortSignal) => {
      if (!id) return;
      setIsLoading(true);
      setError(null);
      try {
        const fetched = await fetchMyTicketById(id, signal);
        setTicket(fetched);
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
    [id, navigate]
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadTicket(controller.signal);
    return () => controller.abort();
  }, [loadTicket]);

  if (isLoading) {
    return <LoadingState count={1} />;
  }

  if (error || !ticket) {
    return (
      <div className="space-y-4">
        <Link
          to="/my-tickets"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-text-secondary hover:text-primary-dark"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to My Tickets
        </Link>
        <ErrorState
          title="Ticket unavailable"
          message={error ?? 'The requested ticket could not be found.'}
          onRetry={() => void loadTicket()}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link
        to="/my-tickets"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-text-secondary transition-colors hover:text-primary-dark"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to My Tickets
      </Link>

      <DigitalTicket ticket={ticket} qrToken={qrToken} />
    </div>
  );
}

