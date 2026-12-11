import { useId } from 'react';
import DatePicker from 'react-datepicker';
import { Calendar, Clock } from 'lucide-react';
import 'react-datepicker/dist/react-datepicker.css';
import { cn } from '../../lib/utils';

export interface DateTimePickerProps {
  label?: string;
  id?: string;
  mode?: 'date' | 'time';
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  error?: string;
  minDate?: Date;
  disabled?: boolean;
  className?: string;
}

function parseDateValue(value: string, mode: 'date' | 'time'): Date | null {
  if (!value) return null;
  if (mode === 'time') {
    const match = /^(\d{2}):(\d{2})$/.exec(value.trim());
    if (!match) return null;
    const d = new Date();
    d.setHours(Number(match[1]), Number(match[2]), 0, 0);
    return d;
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const parsed = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function formatDateValue(date: Date | null, mode: 'date' | 'time'): string {
  if (!date || Number.isNaN(date.getTime())) return '';
  if (mode === 'time') {
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${hours}:${minutes}`;
  }
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function DateTimePicker({
  label,
  id,
  mode = 'date',
  value,
  onChange,
  placeholder,
  error,
  minDate,
  disabled = false,
  className,
}: DateTimePickerProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const errorId = `${inputId}-error`;
  const selected = parseDateValue(value, mode);

  return (
    <div className={cn('w-full space-y-1.5', className)}>
      {label && (
        <label htmlFor={inputId} className="block text-sm font-medium text-text-primary">
          {label}
        </label>
      )}
      <div className="relative">
        <DatePicker
          id={inputId}
          selected={selected}
          onChange={(date: Date | null) => {
            onChange(formatDateValue(date, mode));
          }}
          onChangeRaw={(event) => {
            if (!event || !(event.target instanceof HTMLInputElement)) return;
            const raw = event.target.value.trim();
            if (!raw) {
              onChange('');
              return;
            }
            if (mode === 'date' && /^\d{4}-\d{2}-\d{2}$/.test(raw)) {
              onChange(raw);
            } else if (mode === 'time' && /^\d{2}:\d{2}$/.test(raw)) {
              onChange(raw);
            }
          }}
          showTimeSelect={mode === 'time'}
          showTimeSelectOnly={mode === 'time'}
          timeIntervals={15}
          timeCaption="Time"
          dateFormat={mode === 'time' ? 'HH:mm' : 'yyyy-MM-dd'}
          timeFormat="HH:mm"
          placeholderText={placeholder ?? (mode === 'time' ? 'Select time' : 'Select date')}
          minDate={minDate}
          disabled={disabled}
          showPopperArrow={false}
          isClearable={!disabled && Boolean(value)}
          autoComplete="off"
          ariaInvalid={error ? 'true' : undefined}
          wrapperClassName="w-full"
          className={cn(
            'h-10 w-full rounded-lg border border-border bg-surface pl-3.5 pr-9 text-sm text-text-primary placeholder:text-text-secondary/60 transition-colors focus:border-primary focus:outline-none disabled:cursor-not-allowed disabled:bg-bg disabled:opacity-60',
            error && 'border-error focus:border-error'
          )}
        />
        {!value && (
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary">
            {mode === 'time' ? (
              <Clock className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Calendar className="h-4 w-4" aria-hidden="true" />
            )}
          </span>
        )}
      </div>
      {error && (
        <p id={errorId} role="alert" className="text-xs text-error">
          {error}
        </p>
      )}
    </div>
  );
}

