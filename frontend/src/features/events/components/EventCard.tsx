import { Calendar, Drama, MapPin, Mic2, Music, Trophy, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatCurrency } from '../../../lib/money';
import { formatUtcDateTime } from '../../../lib/utils';
import { EventCategory, EventItem } from '../../../types/api.types';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';

const CATEGORY_VISUALS: Record<
  EventCategory,
  {
    label: string;
    badgeVariant: 'emerald' | 'gold' | 'success' | 'info';
    Icon: typeof Music;
  }
> = {
  CONCERT: { label: 'Concert', badgeVariant: 'emerald', Icon: Music },
  CONFERENCE: { label: 'Conference', badgeVariant: 'info', Icon: Mic2 },
  SPORTS: { label: 'Sports', badgeVariant: 'success', Icon: Trophy },
  THEATRE: { label: 'Theatre', badgeVariant: 'gold', Icon: Drama },
};

export function EventCard({ event }: { event: EventItem }) {
  const visual = CATEGORY_VISUALS[event.category];
  const CategoryIcon = visual.Icon;
  const isSoldOut = event.availableSeats === 0;

  return (
    <Card className="group flex flex-col overflow-hidden transition-all duration-200 hover:-translate-y-1 hover:shadow-md">
      <div className="relative flex h-36 items-center justify-between overflow-hidden bg-primary-dark px-5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-primary/35 transition-transform duration-300 group-hover:scale-110"
        />
        <Badge variant={visual.badgeVariant} className="relative z-10">
          {visual.label}
        </Badge>
        <CategoryIcon
          className="relative z-10 h-10 w-10 text-accent/85 transition-transform duration-200 group-hover:scale-110"
          aria-hidden="true"
        />
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="line-clamp-1 text-lg font-bold text-primary-dark">{event.name}</h3>

        <div className="mt-3 space-y-2 text-sm text-text-secondary">
          <p className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
            <span className="truncate">{event.venue}</span>
          </p>
          <p className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <span>{formatUtcDateTime(event.startsAt)}</span>
          </p>
          <p className="flex items-center gap-2">
            <Users className="h-4 w-4 shrink-0 text-success" aria-hidden="true" />
            <span>
              {isSoldOut ? (
                <span className="font-medium text-error">Sold Out</span>
              ) : (
                `${event.availableSeats} seats left`
              )}
            </span>
          </p>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-border pt-4">
          <div>
            <span className="block text-xs text-text-secondary">Ticket Price</span>
            <span className="text-lg font-bold text-primary-dark">
              {formatCurrency(event.ticketPrice)}
            </span>
          </div>
          <Link to={`/events/${event.id}`}>
            <Button variant="primary" size="sm">
              View Details
            </Button>
          </Link>
        </div>
      </div>
    </Card>
  );
}
