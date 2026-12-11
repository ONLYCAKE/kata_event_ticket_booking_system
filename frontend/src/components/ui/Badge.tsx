import { HTMLAttributes } from 'react';
import { cn } from '../../lib/utils';

type BadgeVariant =
  | 'default'
  | 'emerald'
  | 'gold'
  | 'neutral'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  default: 'border-border bg-bg text-text-primary',
  emerald: 'border-primary/25 bg-primary-light text-primary-dark',
  gold: 'border-accent/35 bg-accent/15 text-[#8a5d22]',
  neutral: 'border-border bg-[#efeee8] text-text-secondary',
  success: 'border-success/25 bg-success/10 text-success',
  warning: 'border-warning/30 bg-warning/12 text-[#9a6a18]',
  danger: 'border-error/30 bg-error/10 text-error',
  info: 'border-info/30 bg-info/10 text-info',
};

export function Badge({ className, variant = 'default', ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium',
        VARIANT_CLASSES[variant],
        className
      )}
      {...props}
    />
  );
}
