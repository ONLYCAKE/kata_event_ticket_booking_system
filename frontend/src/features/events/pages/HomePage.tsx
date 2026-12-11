import { FormEvent, useCallback, useEffect, useState } from 'react';
import { ArrowRight, Search, Sparkles } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { EmptyState } from '../../../components/common/EmptyState';
import { ErrorState } from '../../../components/common/ErrorState';
import { LoadingState } from '../../../components/common/LoadingState';
import { Pagination } from '../../../components/common/Pagination';
import { Button } from '../../../components/ui/Button';
import { extractApiError } from '../../../services/api-client';
import { EventItem, PaginationMeta } from '../../../types/api.types';
import { fetchUpcomingEvents } from '../api/events-api';
import { EventCard } from '../components/EventCard';

export function HomePage() {
  const navigate = useNavigate();
  const [heroSearch, setHeroSearch] = useState('');
  const [events, setEvents] = useState<EventItem[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({ page: 1, limit: 9, total: 0, totalPages: 0 });
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadEvents = useCallback(async (targetPage: number, signal?: AbortSignal) => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await fetchUpcomingEvents(targetPage, 9, signal);
      setEvents(result.events);
      setMeta(result.meta);
    } catch (err) {
      if ((err as { name?: string })?.name === 'CanceledError') return;
      setError(extractApiError(err).message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadEvents(page, controller.signal);
    return () => controller.abort();
  }, [loadEvents, page]);

  const handleHeroSearch = (e: FormEvent) => {
    e.preventDefault();
    const query = heroSearch.trim();
    navigate(query ? `/events?name=${encodeURIComponent(query)}` : '/events');
  };

  return (
    <div className="space-y-12">
      <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[#20203A] via-[#17172B] to-[#6C5CE7]/25 px-6 py-12 sm:px-10 sm:py-16">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#FF8A5B]/30 bg-[#FF8A5B]/15 px-3 py-1 text-xs font-medium text-[#FF8A5B]">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Live Concerts, Conferences, Sports &amp; Theatre
          </div>

          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#F8F8FC] sm:text-5xl">
            Discover &amp; book unforgettable live events
          </h1>
          <p className="mt-4 text-base leading-relaxed text-[#F8F8FC]/75 sm:text-lg">
            Browse upcoming experiences, check real-time seat availability, and reserve your tickets
            with instant confirmation.
          </p>

          <form
            onSubmit={handleHeroSearch}
            className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center"
          >
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#F8F8FC]/45"
                aria-hidden="true"
              />
              <input
                type="search"
                value={heroSearch}
                onChange={(e) => setHeroSearch(e.target.value)}
                aria-label="Search upcoming events"
                placeholder="Search by event name..."
                className="h-12 w-full rounded-xl border border-white/15 bg-[#17172B]/90 pl-10 pr-4 text-sm text-[#F8F8FC] placeholder:text-[#F8F8FC]/45 focus:border-[#6C5CE7] focus:outline-none"
              />
            </div>
            <Button type="submit" variant="secondary" size="lg">
              Search Events
            </Button>
          </form>

          <div className="mt-5">
            <Link
              to="/events"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#b7afff] hover:text-[#F8F8FC]"
            >
              Explore all filters
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="upcoming-events-heading">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 id="upcoming-events-heading" className="text-2xl font-bold text-[#F8F8FC]">
              Upcoming Events
            </h2>
            <p className="mt-1 text-sm text-[#F8F8FC]/65">
              Live availability updated directly from PostgreSQL.
            </p>
          </div>
          <Link to="/events">
            <Button variant="outline" size="sm">
              Filter &amp; Search
            </Button>
          </Link>
        </div>

        {isLoading && <LoadingState count={6} />}

        {!isLoading && error && (
          <ErrorState message={error} onRetry={() => void loadEvents(page)} />
        )}

        {!isLoading && !error && events.length === 0 && (
          <EmptyState
            title="No upcoming events available"
            description="Check back soon for newly scheduled concerts, conferences, sports, and theatre shows."
          />
        )}

        {!isLoading && !error && events.length > 0 && (
          <>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {events.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
            <Pagination page={meta.page} totalPages={meta.totalPages} onPageChange={setPage} />
          </>
        )}
      </section>
    </div>
  );
}
