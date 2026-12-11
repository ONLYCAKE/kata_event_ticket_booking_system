import { Skeleton } from '../ui/Skeleton';

export function LoadingState({ count = 3 }: { count?: number }) {
  return (
    <div aria-label="Loading content" className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="space-y-4 rounded-xl border border-border bg-surface p-5 shadow-xs"
        >
          <Skeleton className="h-36 w-full rounded-lg" />
          <Skeleton className="h-5 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
          <div className="flex items-center justify-between pt-2">
            <Skeleton className="h-5 w-20" />
            <Skeleton className="h-9 w-24 rounded-lg" />
          </div>
        </div>
      ))}
    </div>
  );
}
