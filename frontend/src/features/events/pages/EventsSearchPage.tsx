import { useCallback, useEffect, useState } from 'react';
import { Filter, X } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { EmptyState } from '../../../components/common/EmptyState';
import { ErrorState } from '../../../components/common/ErrorState';
import { LoadingState } from '../../../components/common/LoadingState';
import { Pagination } from '../../../components/common/Pagination';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { Input } from '../../../components/ui/Input';
import { extractApiError } from '../../../services/api-client';
import { EventCategory, EventItem, PaginationMeta } from '../../../types/api.types';
import { searchEvents } from '../api/events-api';
import { EventCard } from '../components/EventCard';

const CATEGORIES: EventCategory[] = ['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE'];

export function EventsSearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [nameInput, setNameInput] = useState(searchParams.get('name') ?? '');
  const [venueInput, setVenueInput] = useState(searchParams.get('venue') ?? '');
  const [category, setCategory] = useState<EventCategory | ''>(
    (searchParams.get('category') as EventCategory) ?? ''
  );
  const [startDate, setStartDate] = useState(searchParams.get('startDate') ?? '');
  const [endDate, setEndDate] = useState(searchParams.get('endDate') ?? '');
  const [minPrice, setMinPrice] = useState(searchParams.get('minPrice') ?? '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') ?? '');
  const [page, setPage] = useState(Number(searchParams.get('page') ?? '1') || 1);

  const [debouncedName, setDebouncedName] = useState(nameInput);
  const [debouncedVenue, setDebouncedVenue] = useState(venueInput);

  const [events, setEvents] = useState<EventItem[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({ page: 1, limit: 9, total: 0, totalPages: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedName(nameInput);
      setDebouncedVenue(venueInput);
    }, 300);
    return () => clearTimeout(timer);
  }, [nameInput, venueInput]);

  useEffect(() => {
    const nextParams = new URLSearchParams();
    if (debouncedName.trim()) nextParams.set('name', debouncedName.trim());
    if (debouncedVenue.trim()) nextParams.set('venue', debouncedVenue.trim());
    if (category) nextParams.set('category', category);
    if (startDate) nextParams.set('startDate', startDate);
    if (endDate) nextParams.set('endDate', endDate);
    if (minPrice.trim()) nextParams.set('minPrice', minPrice.trim());
    if (maxPrice.trim()) nextParams.set('maxPrice', maxPrice.trim());
    if (page > 1) nextParams.set('page', String(page));
    setSearchParams(nextParams, { replace: true });
  }, [
    debouncedName,
    debouncedVenue,
    category,
    startDate,
    endDate,
    minPrice,
    maxPrice,
    page,
    setSearchParams,
  ]);

  const loadResults = useCallback(
    async (signal?: AbortSignal) => {
      if (startDate && endDate && new Date(startDate) > new Date(endDate)) {
        setError('Start date cannot be later than end date.');
        setIsLoading(false);
        return;
      }
      if (minPrice && maxPrice && Number(minPrice) > Number(maxPrice)) {
        setError('Minimum price cannot exceed maximum price.');
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError(null);
      try {
        const result = await searchEvents(
          {
            name: debouncedName,
            venue: debouncedVenue,
            category,
            startDate,
            endDate,
            minPrice,
            maxPrice,
            page,
            limit: 9,
          },
          signal
        );
        setEvents(result.events);
        setMeta(result.meta);
      } catch (err) {
        if ((err as { name?: string })?.name === 'CanceledError') return;
        setError(extractApiError(err).message);
      } finally {
        setIsLoading(false);
      }
    },
    [debouncedName, debouncedVenue, category, startDate, endDate, minPrice, maxPrice, page]
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadResults(controller.signal);
    return () => controller.abort();
  }, [loadResults]);

  const handleClearFilters = () => {
    setNameInput('');
    setVenueInput('');
    setDebouncedName('');
    setDebouncedVenue('');
    setCategory('');
    setStartDate('');
    setEndDate('');
    setMinPrice('');
    setMaxPrice('');
    setPage(1);
  };

  const hasActiveFilters = Boolean(
    nameInput || venueInput || category || startDate || endDate || minPrice || maxPrice
  );

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-[#F8F8FC]">Explore Events</h1>
        <p className="mt-1 text-sm text-[#F8F8FC]/70">
          Filter by name, venue, category, date range, or price.
        </p>
      </div>

      <Card className="p-5">
        <div className="mb-4 flex items-center justify-between">
          <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#F8F8FC]">
            <Filter className="h-4 w-4 text-[#FF8A5B]" aria-hidden="true" />
            Search &amp; Filters
          </span>
          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={handleClearFilters}>
              <X className="h-4 w-4" aria-hidden="true" />
              Clear Filters
            </Button>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Input
            label="Event name"
            type="search"
            placeholder="e.g. Music Festival"
            value={nameInput}
            onChange={(e) => {
              setNameInput(e.target.value);
              setPage(1);
            }}
          />
          <Input
            label="Venue"
            type="search"
            placeholder="e.g. Ahmedabad"
            value={venueInput}
            onChange={(e) => {
              setVenueInput(e.target.value);
              setPage(1);
            }}
          />
          <div className="w-full space-y-1.5">
            <label
              htmlFor="category-filter"
              className="block text-sm font-medium text-[#F8F8FC]/90"
            >
              Category
            </label>
            <select
              id="category-filter"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value as EventCategory | '');
                setPage(1);
              }}
              className="w-full rounded-[10px] border border-white/15 bg-[#17172B]/80 px-3.5 py-2.5 text-sm text-[#F8F8FC] focus:border-[#6C5CE7] focus:outline-none"
            >
              <option value="">All Categories</option>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Input
              label="Min price"
              type="number"
              min="0"
              placeholder="0"
              value={minPrice}
              onChange={(e) => {
                setMinPrice(e.target.value);
                setPage(1);
              }}
            />
            <Input
              label="Max price"
              type="number"
              min="0"
              placeholder="5000"
              value={maxPrice}
              onChange={(e) => {
                setMaxPrice(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <Input
            label="Start date"
            type="date"
            value={startDate}
            onChange={(e) => {
              setStartDate(e.target.value);
              setPage(1);
            }}
          />
          <Input
            label="End date"
            type="date"
            value={endDate}
            onChange={(e) => {
              setEndDate(e.target.value);
              setPage(1);
            }}
          />
        </div>

        {hasActiveFilters && (
          <div className="mt-4 flex flex-wrap gap-2">
            {nameInput && <Badge variant="violet">Name: {nameInput}</Badge>}
            {venueInput && <Badge variant="violet">Venue: {venueInput}</Badge>}
            {category && <Badge variant="coral">Category: {category}</Badge>}
            {startDate && <Badge>From: {startDate}</Badge>}
            {endDate && <Badge>To: {endDate}</Badge>}
            {minPrice && <Badge>Min: ₹{minPrice}</Badge>}
            {maxPrice && <Badge>Max: ₹{maxPrice}</Badge>}
          </div>
        )}
      </Card>

      {isLoading && <LoadingState count={6} />}

      {!isLoading && error && <ErrorState message={error} onRetry={() => void loadResults()} />}

      {!isLoading && !error && events.length === 0 && (
        <EmptyState
          title="No matching events found"
          description="Try adjusting your search keywords, date range, or price filters."
          action={
            hasActiveFilters ? (
              <Button variant="outline" onClick={handleClearFilters}>
                Clear All Filters
              </Button>
            ) : undefined
          }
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
    </div>
  );
}
