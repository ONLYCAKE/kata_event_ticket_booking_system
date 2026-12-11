import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ErrorState } from '../../../components/common/ErrorState';
import { LoadingState } from '../../../components/common/LoadingState';
import { useToast } from '../../../context/toast-context';
import { extractApiError } from '../../../services/api-client';
import { EventItem } from '../../../types/api.types';
import { fetchEventById } from '../../events/api/events-api';
import { updateAdminEvent } from '../api/admin-events-api';
import { EventForm } from '../components/EventForm';
import {
  combineDateAndTimeToIso,
  EventFormValues,
  splitIsoToDateAndTime,
} from '../schemas/event.schemas';

export function EditEventPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [event, setEvent] = useState<EventItem | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const loadEvent = useCallback(
    async (signal?: AbortSignal) => {
      if (!id) return;
      setIsLoading(true);
      setLoadError(null);
      try {
        const fetched = await fetchEventById(id, signal);
        setEvent(fetched);
      } catch (err) {
        if ((err as { name?: string })?.name === 'CanceledError') return;
        setLoadError(extractApiError(err).message);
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

  const handleUpdate = async (values: EventFormValues) => {
    if (!id) return;
    setSubmitError(null);
    try {
      const hasCheckIn = Boolean(
        values.checkInOpensDate &&
          values.checkInOpensTime &&
          values.checkInClosesDate &&
          values.checkInClosesTime
      );

      const updated = await updateAdminEvent(id, {
        eventCode: values.eventCode,
        name: values.name,
        venue: values.venue,
        category: values.category,
        startsAt: combineDateAndTimeToIso(values.eventDate, values.eventTime),
        checkInOpensAt: hasCheckIn
          ? combineDateAndTimeToIso(values.checkInOpensDate!, values.checkInOpensTime!)
          : null,
        checkInClosesAt: hasCheckIn
          ? combineDateAndTimeToIso(values.checkInClosesDate!, values.checkInClosesTime!)
          : null,
        ticketPrice: values.ticketPrice,
      });

      showToast({
        title: 'Event updated',
        description: `${updated.name} has been saved.`,
        variant: 'success',
      });
      navigate('/admin/events');
    } catch (err) {
      const parsed = extractApiError(err);
      if (parsed.status === 403) {
        navigate('/403', {
          state: { message: parsed.message, requiredPermission: parsed.requiredPermission },
        });
        return;
      }
      setSubmitError(parsed.message);
    }
  };

  if (isLoading) {
    return <LoadingState count={1} />;
  }

  if (loadError || !event) {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <Link
          to="/admin/events"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-text-secondary transition-colors hover:text-primary-dark"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Event Management
        </Link>
        <ErrorState
          title="Event unavailable"
          message={loadError ?? 'The requested event was not found.'}
          onRetry={() => void loadEvent()}
        />
      </div>
    );
  }

  const { eventDate, eventTime } = splitIsoToDateAndTime(event.startsAt);
  const opens = event.checkInOpensAt
    ? splitIsoToDateAndTime(event.checkInOpensAt)
    : { eventDate: '', eventTime: '' };
  const closes = event.checkInClosesAt
    ? splitIsoToDateAndTime(event.checkInClosesAt)
    : { eventDate: '', eventTime: '' };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Link
          to="/admin/events"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-text-secondary transition-colors hover:text-primary-dark"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Event Management
        </Link>
        <h1 className="mt-3 text-3xl font-bold text-primary-dark">Edit Event</h1>
      </div>

      <EventForm
        mode="edit"
        submitLabel="Save Changes"
        apiError={submitError}
        defaultValues={{
          eventCode: event.eventCode,
          name: event.name,
          venue: event.venue,
          category: event.category,
          eventDate,
          eventTime,
          checkInOpensDate: opens.eventDate,
          checkInOpensTime: opens.eventTime,
          checkInClosesDate: closes.eventDate,
          checkInClosesTime: closes.eventTime,
          ticketPrice: event.ticketPrice,
          availableSeats: event.availableSeats,
        }}
        onSubmit={handleUpdate}
        onCancel={() => navigate('/admin/events')}
      />
    </div>
  );
}
