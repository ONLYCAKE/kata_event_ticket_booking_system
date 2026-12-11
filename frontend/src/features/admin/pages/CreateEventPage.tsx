import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useToast } from '../../../context/toast-context';
import { extractApiError } from '../../../services/api-client';
import { createAdminEvent } from '../api/admin-events-api';
import { EventForm } from '../components/EventForm';
import { combineDateAndTimeToIso, EventFormValues } from '../schemas/event.schemas';

export function CreateEventPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [apiError, setApiError] = useState<string | null>(null);

  const handleCreate = async (values: EventFormValues) => {
    setApiError(null);
    try {
      const created = await createAdminEvent({
        eventCode: values.eventCode,
        name: values.name,
        venue: values.venue,
        category: values.category,
        startsAt: combineDateAndTimeToIso(values.eventDate, values.eventTime),
        ticketPrice: values.ticketPrice,
        availableSeats: values.availableSeats,
      });

      showToast({
        title: 'Event created',
        description: `${created.name} has been published.`,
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
      setApiError(parsed.message);
    }
  };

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
        <h1 className="mt-3 text-3xl font-bold text-primary-dark">Create Event</h1>
      </div>

      <EventForm
        mode="create"
        submitLabel="Create Event"
        apiError={apiError}
        onSubmit={handleCreate}
        onCancel={() => navigate('/admin/events')}
      />
    </div>
  );
}
