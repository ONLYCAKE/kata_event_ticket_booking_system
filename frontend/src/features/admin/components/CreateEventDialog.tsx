import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Dialog } from '../../../components/ui/Dialog';
import { useToast } from '../../../context/toast-context';
import { extractApiError } from '../../../services/api-client';
import { createAdminEvent } from '../api/admin-events-api';
import { combineDateAndTimeToIso, EventFormValues } from '../schemas/event.schemas';
import { EventForm } from './EventForm';

export interface CreateEventDialogProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function CreateEventDialog({ open, onClose, onSuccess }: CreateEventDialogProps) {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [apiError, setApiError] = useState<string | null>(null);

  const handleClose = () => {
    setApiError(null);
    onClose();
  };

  const handleCreate = async (values: EventFormValues) => {
    setApiError(null);
    try {
      const hasCheckIn = Boolean(
        values.checkInOpensDate &&
          values.checkInOpensTime &&
          values.checkInClosesDate &&
          values.checkInClosesTime
      );

      const created = await createAdminEvent({
        eventCode: values.eventCode,
        name: values.name,
        venue: values.venue,
        category: values.category,
        startsAt: combineDateAndTimeToIso(values.eventDate, values.eventTime),
        ...(hasCheckIn
          ? {
              checkInOpensAt: combineDateAndTimeToIso(
                values.checkInOpensDate!,
                values.checkInOpensTime!
              ),
              checkInClosesAt: combineDateAndTimeToIso(
                values.checkInClosesDate!,
                values.checkInClosesTime!
              ),
            }
          : {}),
        ticketPrice: values.ticketPrice,
        availableSeats: values.availableSeats,
      });

      showToast({
        title: 'Event created',
        description: `${created.name} has been published.`,
        variant: 'success',
      });
      onSuccess();
      handleClose();
    } catch (err) {
      const parsed = extractApiError(err);
      if (parsed.status === 403) {
        handleClose();
        navigate('/403', {
          state: { message: parsed.message, requiredPermission: parsed.requiredPermission },
        });
        return;
      }
      setApiError(parsed.message);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      title="Create Event"
      description="Fill in the event details, location, schedule, and initial seat inventory."
      size="lg"
    >
      <EventForm
        mode="create"
        submitLabel="Create Event"
        embedded
        apiError={apiError}
        onSubmit={handleCreate}
        onCancel={handleClose}
      />
    </Dialog>
  );
}

