import { FormEvent, useCallback, useEffect, useState } from 'react';
import { ArrowRight, CalendarCheck, Search, ShieldCheck, Sparkles, Ticket } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { EmptyState } from '../../../components/common/EmptyState';
import { ErrorState } from '../../../components/common/ErrorState';
import { LoadingState } from '../../../components/common/LoadingState';
import { Pagination } from '../../../components/common/Pagination';
import { Button } from '../../../components/ui/Button';
import { extractApiError } from '../../../services/api-client';
import { EventCategory, EventItem, PaginationMeta } from '../../../types/api.types';
import { fetchUpcomingEvents } from '../api/events-api';
import { EventCard } from '../components/EventCard';

const CATEGORY_SHORTCUTS: { label: string; value: EventCategory }[] = [
  { label: 'Concerts', value: 'CONCERT' },
  { label: 'Conferences', value: 'CONFERENCE' },
  { label: 'Sports', value: 'SPORTS' },
  { label: 'Theatre', value: 'THEATRE' },
];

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
      <section className="relative overflow-hidden rounded-2xl border border-primary-dark/15 bg-primary-dark px-6 py-12 text-white shadow-sm sm:px-10 sm:py-16">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-primary/30 blur-3xl"
        />
        <div className="relative grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <div className="inline-flex items-center gap-2 rounded-full border border-accent/40 bg-accent/15 px-3.5 py-1 text-xs font-medium text-[#f2cfa0]">
              <Sparkles className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
              Curated Concerts, Conferences, Sports &amp; Theatre
            </div>

            <h1 className="mt-5 text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl lg:text-[54px]">
              Discover &amp; reserve seats for extraordinary live events
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#e3ece5] sm:text-lg">
              Explore verified upcoming experiences, compare venues and seating in real time, and
              book with instant confirmation.
            </p>

            <form
              onSubmit={handleHeroSearch}
              className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center"
            >
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={heroSearch}
                  onChange={(e) => setHeroSearch(e.target.value)}
                  aria-label="Search upcoming events"
                  placeholder="Search by event name..."
                  className="h-12 w-full rounded-lg border border-border bg-surface pl-10 pr-4 text-sm text-text-primary placeholder:text-text-secondary/70 focus:border-primary focus:outline-none"
                />
              </div>
              <Button type="submit" variant="primary" size="lg" className="h-12 px-6">
                Search Events
              </Button>
            </form>

            <div className="mt-5 flex flex-wrap items-center gap-2">
              <span className="mr-1 text-xs font-medium uppercase tracking-wider text-primary-light/85">
                Categories:
              </span>
              {CATEGORY_SHORTCUTS.map((cat) => (
                <Link
                  key={cat.value}
                  to={`/events?category=${cat.value}`}
                  className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium text-white transition-colors hover:border-accent/60 hover:bg-white/15"
                >
                  {cat.label}
                </Link>
              ))}
              <Link
                to="/events"
                className="ml-auto inline-flex items-center gap-1.5 text-sm font-medium text-[#f2cfa0] transition-colors hover:text-white"
              >
                All filters
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="hidden lg:col-span-4 lg:block">
            <div className="rounded-xl border border-white/15 bg-white/10 p-6 backdrop-blur-xs">
              <p className="text-xs font-semibold uppercase tracking-wider text-accent">
                Why EventPulse
              </p>
              <ul className="mt-4 space-y-4 text-sm text-[#edf3ee]">
                <li className="flex items-start gap-3">
                  <Ticket className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                  <span>Atomic seat reservation prevents overbooking.</span>
                </li>
                <li className="flex items-start gap-3">
                  <CalendarCheck
                    className="mt-0.5 h-4 w-4 shrink-0 text-accent"
                    aria-hidden="true"
                  />
                  <span>Real-time availability directly from PostgreSQL.</span>
                </li>
                <li className="flex items-start gap-3">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                  <span>Instant confirmation and flexible pre-event cancellation.</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="upcoming-events-heading">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-border pb-4">
          <div>
            <h2 id="upcoming-events-heading" className="text-2xl font-bold text-primary-dark">
              Upcoming Events
            </h2>
            <p className="mt-1 text-sm text-text-secondary">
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
