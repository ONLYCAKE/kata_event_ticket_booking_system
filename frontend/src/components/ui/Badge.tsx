import { HTMLAttributes } from 'react';
import { cn } from '../../lib/utils';

type BadgeVariant = 'default' | 'violet' | 'coral' | 'success' | 'warning' | 'danger';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  default: 'border-white/15 bg-white/10 text-[#F8F8FC]',
  violet: 'border-[#6C5CE7]/40 bg-[#6C5CE7]/20 text-[#b7afff]',
  coral: 'border-[#FF8A5B]/40 bg-[#FF8A5B]/20 text-[#ffb08e]',
  success: 'border-emerald-400/30 bg-emerald-500/15 text-emerald-300',
  warning: 'border-amber-400/30 bg-amber-500/15 text-amber-300',
  danger: 'border-rose-400/30 bg-rose-500/15 text-rose-300',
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
