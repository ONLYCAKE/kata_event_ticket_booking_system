import { ReactNode } from 'react';
import { CalendarX2 } from 'lucide-react';

export interface EmptyStateProps {
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-[#20203A]/50 px-6 py-14 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#6C5CE7]/20 text-[#6C5CE7]">
        <CalendarX2 className="h-6 w-6" aria-hidden="true" />
      </div>
      <h2 className="text-lg font-semibold text-[#F8F8FC]">{title}</h2>
      <p className="mt-1.5 max-w-md text-sm text-[#F8F8FC]/70">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
