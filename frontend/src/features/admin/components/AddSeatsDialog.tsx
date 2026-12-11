import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Button } from '../../../components/ui/Button';
import { Dialog } from '../../../components/ui/Dialog';
import { Input } from '../../../components/ui/Input';
import { useToast } from '../../../context/toast-context';
import { extractApiError } from '../../../services/api-client';
import { EventItem } from '../../../types/api.types';
import { addAdminEventSeats } from '../api/admin-events-api';
import { addSeatsFormSchema, AddSeatsFormValues } from '../schemas/event.schemas';

export interface AddSeatsDialogProps {
  event: EventItem | null;
  onClose: () => void;
  onSuccess: (updated: { id: string; availableSeats: number }) => void;
}

export function AddSeatsDialog({ event, onClose, onSuccess }: AddSeatsDialogProps) {
  const { showToast } = useToast();
  const [apiError, setApiError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AddSeatsFormValues>({
    resolver: zodResolver(addSeatsFormSchema),
    defaultValues: { seats: 10 },
  });

  const handleClose = () => {
    if (isSubmitting) return;
    setApiError(null);
    reset({ seats: 10 });
    onClose();
  };

  const onSubmit = async (values: AddSeatsFormValues) => {
    if (!event) return;
    setApiError(null);
    try {
      const updated = await addAdminEventSeats(event.id, values.seats);
      showToast({
        title: 'Seats added',
        description: `${updated.name} now has ${updated.availableSeats} available seats.`,
        variant: 'success',
      });
      reset({ seats: 10 });
      onSuccess(updated);
      onClose();
    } catch (err) {
      setApiError(extractApiError(err).message);
    }
  };

  return (
    <Dialog
      open={Boolean(event)}
      onClose={handleClose}
      title={event ? `Add Seats — ${event.name}` : 'Add Seats'}
      description={
        event ? `Current available seats: ${event.availableSeats}. Enter additional seats.` : ''
      }
    >
      {apiError && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2.5 text-sm text-rose-300"
        >
          {apiError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <Input
          label="Additional seats"
          type="number"
          min={1}
          step={1}
          error={errors.seats?.message}
          {...register('seats', { valueAsNumber: true })}
        />

        <div className="flex justify-end gap-3">
          <Button type="button" variant="ghost" onClick={handleClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" isLoading={isSubmitting}>
            Add Seats
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
