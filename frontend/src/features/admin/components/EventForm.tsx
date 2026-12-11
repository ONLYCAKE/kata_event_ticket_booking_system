import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { Input } from '../../../components/ui/Input';
import { EventCategory } from '../../../types/api.types';
import { eventFormSchema, EventFormValues } from '../schemas/event.schemas';

const CATEGORIES: EventCategory[] = ['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE'];

export interface EventFormProps {
  mode: 'create' | 'edit';
  defaultValues?: Partial<EventFormValues>;
  apiError?: string | null;
  submitLabel: string;
  onSubmit: (values: EventFormValues) => Promise<void>;
  onCancel: () => void;
}

export function EventForm({
  mode,
  defaultValues,
  apiError,
  submitLabel,
  onSubmit,
  onCancel,
}: EventFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<EventFormValues>({
    resolver: zodResolver(eventFormSchema),
    defaultValues: {
      eventCode: defaultValues?.eventCode ?? '',
      name: defaultValues?.name ?? '',
      venue: defaultValues?.venue ?? '',
      category: defaultValues?.category ?? 'CONCERT',
      eventDate: defaultValues?.eventDate ?? '',
      eventTime: defaultValues?.eventTime ?? '',
      ticketPrice: defaultValues?.ticketPrice ?? '',
      availableSeats: defaultValues?.availableSeats ?? 0,
    },
  });

  return (
    <Card className="p-6 sm:p-8">
      {apiError && (
        <div
          role="alert"
          className="mb-5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300"
        >
          {apiError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Event code"
            placeholder="CONCERT-2027-001"
            error={errors.eventCode?.message}
            {...register('eventCode')}
          />

          <div className="w-full space-y-1.5">
            <label htmlFor="event-category" className="block text-sm font-medium text-[#F8F8FC]/90">
              Category
            </label>
            <select
              id="event-category"
              className="w-full rounded-[10px] border border-white/15 bg-[#17172B]/80 px-3.5 py-2.5 text-sm text-[#F8F8FC] focus:border-[#6C5CE7] focus:outline-none"
              {...register('category')}
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            {errors.category && (
              <p role="alert" className="text-xs text-rose-400">
                {errors.category.message}
              </p>
            )}
          </div>
        </div>

        <Input
          label="Event name"
          placeholder="Live Music Festival"
          error={errors.name?.message}
          {...register('name')}
        />

        <Input
          label="Venue"
          placeholder="Ahmedabad Arena"
          error={errors.venue?.message}
          {...register('venue')}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Event date"
            type="date"
            error={errors.eventDate?.message}
            {...register('eventDate')}
          />
          <Input
            label="Event time"
            type="time"
            error={errors.eventTime?.message}
            {...register('eventTime')}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Ticket price"
            placeholder="999.00"
            error={errors.ticketPrice?.message}
            {...register('ticketPrice')}
          />
          <div>
            <Input
              label="Available seats"
              type="number"
              min={0}
              disabled={mode === 'edit'}
              error={errors.availableSeats?.message}
              {...register('availableSeats', { valueAsNumber: true })}
            />
            {mode === 'edit' && (
              <p className="mt-1 text-xs text-[#F8F8FC]/55">
                Use &ldquo;Add Seats&rdquo; in Event Management to increase inventory safely.
              </p>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <Button type="button" variant="ghost" onClick={onCancel} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" isLoading={isSubmitting}>
            {submitLabel}
          </Button>
        </div>
      </form>
    </Card>
  );
}

