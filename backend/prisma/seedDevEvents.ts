import { EventCategory, PrismaClient } from '@prisma/client';

const DEV_SAMPLE_EVENTS = [
  {
    eventCode: 'EVT-CONCERT-001',
    name: 'Midnight Symphony Live',
    venue: 'Grand Civic Auditorium',
    category: EventCategory.CONCERT,
    daysFromNow: 14,
    ticketPrice: '75.00',
    availableSeats: 120,
  },
  {
    eventCode: 'EVT-CONF-001',
    name: 'Cloud & TypeScript Summit',
    venue: 'Metro Convention Center',
    category: EventCategory.CONFERENCE,
    daysFromNow: 21,
    ticketPrice: '150.00',
    availableSeats: 200,
  },
] as const;

export async function seedDevEvents(prisma: PrismaClient): Promise<void> {
  if (process.env.NODE_ENV === 'production') {
    return;
  }

  for (const item of DEV_SAMPLE_EVENTS) {
    const startsAt = new Date(Date.now() + item.daysFromNow * 24 * 60 * 60 * 1000);

    await prisma.event.upsert({
      where: { eventCode: item.eventCode },
      update: {},
      create: {
        eventCode: item.eventCode,
        name: item.name,
        venue: item.venue,
        category: item.category,
        startsAt,
        ticketPrice: item.ticketPrice,
        availableSeats: item.availableSeats,
      },
    });
  }
}
