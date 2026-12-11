import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { DateTimePicker } from '../../../components/ui/DateTimePicker';
import { Input } from '../../../components/ui/Input';
import { LocationPicker, LocationValue } from '../../../components/ui/LocationPicker';
import { Select } from '../../../components/ui/Select';
import { searchEvents } from '../../events/api/events-api';
import { EventCategory, EventItem } from '../../../types/api.types';
import { eventFormSchema, EventFormValues } from '../schemas/event.schemas';

const CATEGORIES: EventCategory[] = ['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE'];

const EMPTY_LOCATION: LocationValue = {
  countryCode: '',
  countryName: '',
  stateCode: '',
  stateName: '',
  cityName: '',
};

function formatSequentialCode(category: EventCategory, seq: number): string {
  const year = new Date().getUTCFullYear();
  return `${category}-${year}-${String(seq).padStart(4, '0')}`;
}

function getNextSequentialNumber(
  category: EventCategory,
  events: EventItem[],
  total: number
): number {
  const year = new Date().getUTCFullYear();
  const pattern = new RegExp(`^${category}-${year}-(\\d+)$`, 'i');
  let maxSeq = 0;
  for (const item of events) {
    const match = pattern.exec(item.eventCode.trim());
    if (match) {
      const parsed = Number.parseInt(match[1], 10);
      if (!Number.isNaN(parsed) && parsed > maxSeq) {
        maxSeq = parsed;
      }
    }
  }
  return Math.max(maxSeq, total) + 1;
}

function sanitizeDecimalPrice(raw: string): string {
  const cleaned = raw.replace(/[^\d.]/g, '');
  const dotIndex = cleaned.indexOf('.');
  if (dotIndex === -1) return cleaned;
  const intPart = cleaned.slice(0, dotIndex);
  const decPart = cleaned
    .slice(dotIndex + 1)
    .replace(/\./g, '')
    .slice(0, 2);
  return `${intPart}.${decPart}`;
}

export interface EventFormProps {
  mode: 'create' | 'edit';
  defaultValues?: Partial<EventFormValues>;
  apiError?: string | null;
  submitLabel: string;
  embedded?: boolean;
  onSubmit: (values: EventFormValues) => Promise<void>;
  onCancel: () => void;
}

export function EventForm({
  mode,
  defaultValues,
  apiError,
  submitLabel,
  embedded = false,
  onSubmit,
  onCancel,
}: EventFormProps) {
  const initialCategory = defaultValues?.category ?? 'CONCERT';
  const [location, setLocation] = useState<LocationValue>(EMPTY_LOCATION);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<EventFormValues>({
    resolver: zodResolver(eventFormSchema),
    defaultValues: {
      eventCode:
        defaultValues?.eventCode ??
        (mode === 'create' ? formatSequentialCode(initialCategory, 1) : ''),
      name: defaultValues?.name ?? '',
      venue: defaultValues?.venue ?? '',
      category: initialCategory,
      eventDate: defaultValues?.eventDate ?? '',
      eventTime: defaultValues?.eventTime ?? '',
      checkInOpensDate: defaultValues?.checkInOpensDate ?? '',
      checkInOpensTime: defaultValues?.checkInOpensTime ?? '',
      checkInClosesDate: defaultValues?.checkInClosesDate ?? '',
      checkInClosesTime: defaultValues?.checkInClosesTime ?? '',
      ticketPrice: defaultValues?.ticketPrice ?? '',
      availableSeats: defaultValues?.availableSeats ?? 0,
    },
  });

  const selectedCategory = useWatch({ control, name: 'category' });

  useEffect(() => {
    if (mode !== 'create') return;

    const controller = new AbortController();
    setValue('eventCode', formatSequentialCode(selectedCategory, 1), { shouldValidate: true });

    void (async () => {
      try {
        const result = await searchEvents(
          { category: selectedCategory, page: 1, limit: 100 },
          controller.signal
        );
        const nextSeq = getNextSequentialNumber(selectedCategory, result.events, result.meta.total);
        setValue('eventCode', formatSequentialCode(selectedCategory, nextSeq), {
          shouldValidate: true,
        });
      } catch {
        // Fallback keeps ${category}-${year}-0001 if lookup is aborted or fails
      }
    })();

    return () => controller.abort();
  }, [mode, selectedCategory, setValue]);

  const handleFormSubmit = async (values: EventFormValues) => {
    const locationParts = [location.cityName, location.stateName, location.countryName].filter(
      Boolean
    );
    const baseVenue = values.venue.trim();
    const composedVenue =
      locationParts.length > 0 ? [baseVenue, ...locationParts].join(', ') : baseVenue;

    await onSubmit({
      ...values,
      venue: composedVenue,
    });
  };

  const formBody = (
    <>
      {apiError && (
        <div
          role="alert"
          className="mb-5 rounded-lg border border-error/30 bg-error/10 px-4 py-3 text-sm text-error"
        >
          {apiError}
        </div>
      )}

      <form onSubmit={handleSubmit(handleFormSubmit)} noValidate className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Input
              label="Event code"
              readOnly
              aria-readonly="true"
              className="cursor-not-allowed bg-bg text-text-secondary"
              error={errors.eventCode?.message}
              {...register('eventCode')}
            />
            <p className="mt-1 text-xs text-text-secondary">
              Auto-generated sequentially per category and year (read-only).
            </p>
          </div>

          <Select
            id="event-category"
            label="Category"
            error={errors.category?.message}
            {...register('category')}
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </Select>
        </div>

        <Input
          label="Event name"
          placeholder="Live Music Festival"
          error={errors.name?.message}
          {...register('name')}
        />

        <div className="space-y-4">
          <Input
            label="Venue"
            placeholder="e.g. Ahmedabad Arena"
            error={errors.venue?.message}
            {...register('venue')}
          />

          <LocationPicker value={location} onChange={setLocation} disabled={isSubmitting} />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Controller
            name="eventDate"
            control={control}
            render={({ field }) => (
              <DateTimePicker
                label="Event date"
                mode="date"
                value={field.value}
                onChange={field.onChange}
                error={errors.eventDate?.message}
              />
            )}
          />
          <Controller
            name="eventTime"
            control={control}
            render={({ field }) => (
              <DateTimePicker
                label="Event time"
                mode="time"
                value={field.value}
                onChange={field.onChange}
                error={errors.eventTime?.message}
              />
            )}
          />
        </div>

        <div className="space-y-4 rounded-xl border border-border bg-bg/60 p-4">
          <div>
            <h3 className="text-sm font-semibold text-primary-dark">
              Pre-Event Check-in Window (Optional)
            </h3>
            <p className="text-xs text-text-secondary">
              Check-in must open before it closes and end at or before the event starts.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Controller
              name="checkInOpensDate"
              control={control}
              render={({ field }) => (
                <DateTimePicker
                  label="Check-in opens date"
                  mode="date"
                  value={field.value ?? ''}
                  onChange={field.onChange}
                  error={errors.checkInOpensDate?.message}
                />
              )}
            />
            <Controller
              name="checkInOpensTime"
              control={control}
              render={({ field }) => (
                <DateTimePicker
                  label="Check-in opens time"
                  mode="time"
                  value={field.value ?? ''}
                  onChange={field.onChange}
                  error={errors.checkInOpensTime?.message}
                />
              )}
            />
            <Controller
              name="checkInClosesDate"
              control={control}
              render={({ field }) => (
                <DateTimePicker
                  label="Check-in closes date"
                  mode="date"
                  value={field.value ?? ''}
                  onChange={field.onChange}
                  error={errors.checkInClosesDate?.message}
                />
              )}
            />
            <Controller
              name="checkInClosesTime"
              control={control}
              render={({ field }) => (
                <DateTimePicker
                  label="Check-in closes time"
                  mode="time"
                  value={field.value ?? ''}
                  onChange={field.onChange}
                  error={errors.checkInClosesTime?.message}
                />
              )}
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Controller
            name="ticketPrice"
            control={control}
            render={({ field }) => (
              <Input
                label="Ticket price"
                type="text"
                inputMode="decimal"
                placeholder="999.00"
                value={field.value}
                onChange={(e) => field.onChange(sanitizeDecimalPrice(e.target.value))}
                onBlur={field.onBlur}
                error={errors.ticketPrice?.message}
              />
            )}
          />
          <div>
            <Input
              label="Available seats"
              type="number"
              min={0}
              step={1}
              disabled={mode === 'edit'}
              onKeyDown={(e) => {
                if (['e', 'E', '+', '-', '.'].includes(e.key)) {
                  e.preventDefault();
                }
              }}
              error={errors.availableSeats?.message}
              {...register('availableSeats', { valueAsNumber: true })}
            />
            {mode === 'edit' && (
              <p className="mt-1 text-xs text-text-secondary">
                Use &ldquo;Add Seats&rdquo; in Event Management to increase inventory safely.
              </p>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-3 border-t border-border pt-4">
          <Button type="button" variant="ghost" onClick={onCancel} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" isLoading={isSubmitting}>
            {submitLabel}
          </Button>
        </div>
      </form>
    </>
  );

  if (embedded) {
    return formBody;
  }

  return <Card className="p-6 sm:p-8">{formBody}</Card>;
}
