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
  { label: string; badgeVariant: 'violet' | 'coral' | 'success' | 'warning'; Icon: typeof Music }
> = {
  CONCERT: { label: 'Concert', badgeVariant: 'violet', Icon: Music },
  CONFERENCE: { label: 'Conference', badgeVariant: 'coral', Icon: Mic2 },
  SPORTS: { label: 'Sports', badgeVariant: 'success', Icon: Trophy },
  THEATRE: { label: 'Theatre', badgeVariant: 'warning', Icon: Drama },
};

export function EventCard({ event }: { event: EventItem }) {
  const visual = CATEGORY_VISUALS[event.category];
  const CategoryIcon = visual.Icon;
  const isSoldOut = event.availableSeats === 0;

  return (
    <Card className="group flex flex-col overflow-hidden transition-transform duration-200 hover:-translate-y-1">
      <div className="relative flex h-32 items-center justify-between bg-gradient-to-br from-[#6C5CE7]/25 via-[#20203A] to-[#FF8A5B]/20 px-5">
        <Badge variant={visual.badgeVariant}>{visual.label}</Badge>
        <CategoryIcon
          className="h-10 w-10 text-[#F8F8FC]/30 transition-transform duration-200 group-hover:scale-105"
          aria-hidden="true"
        />
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-lg font-bold text-[#F8F8FC] line-clamp-1">{event.name}</h3>

        <div className="mt-3 space-y-1.5 text-sm text-[#F8F8FC]/75">
          <p className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-[#FF8A5B]" aria-hidden="true" />
            <span className="truncate">{event.venue}</span>
          </p>
          <p className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-[#6C5CE7]" aria-hidden="true" />
            <span>{formatUtcDateTime(event.startsAt)}</span>
          </p>
          <p className="flex items-center gap-2">
            <Users className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
            <span>
              {isSoldOut ? (
                <span className="font-medium text-rose-400">Sold Out</span>
              ) : (
                `${event.availableSeats} seats left`
              )}
            </span>
          </p>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4">
          <div>
            <span className="block text-xs text-[#F8F8FC]/55">Ticket Price</span>
            <span className="text-lg font-bold text-[#F8F8FC]">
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
