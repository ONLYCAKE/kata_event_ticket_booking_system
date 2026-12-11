import { EventCategory } from '@prisma/client';
import request from 'supertest';
import { seedAdmin } from '../../prisma/seedAdmin';
import { seedRbac } from '../../prisma/seedRbac';
import app from '../../src/app';
import { AUTH_COOKIE_NAME, CSRF_COOKIE_NAME } from '../../src/config/jwt';
import { prisma } from '../../src/shared/prisma';

const FIXED_NOW = new Date('2027-01-15T12:00:00.000Z');

function extractCookieValue(setCookieHeader: string[] | string | undefined, name: string): string {
  const headers = Array.isArray(setCookieHeader) ? setCookieHeader : [setCookieHeader ?? ''];
  for (const header of headers) {
    const match = header.match(new RegExp(`^${name}=([^;]+)`));
    if (match) return match[1];
  }
  return '';
}

describe('Event Management Integration Tests (EVT-001..EVT-050)', () => {
  let adminCookie: string;
  let adminCsrf: string;
  let customerCookie: string;
  let customerCsrf: string;
  let customerId: string;

  beforeAll(async () => {
    await prisma.$connect();
  });

  beforeEach(async () => {
    jest.useFakeTimers({
      now: FIXED_NOW,
      doNotFake: [
        'nextTick',
        'setImmediate',
        'setTimeout',
        'clearTimeout',
        'setInterval',
        'clearInterval',
        'hrtime',
        'performance',
      ],
    });

    await prisma.ticket.deleteMany();

    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();
    await prisma.rolePermission.deleteMany();
    await prisma.permission.deleteMany();
    await prisma.role.deleteMany();

    await seedRbac(prisma);
    await seedAdmin(prisma, {
      name: 'Event Admin',
      email: 'event-admin@example.com',
      password: 'AdminPassword123!',
    });

    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'event-admin@example.com',
      password: 'AdminPassword123!',
    });
    adminCookie = `${AUTH_COOKIE_NAME}=${extractCookieValue(adminLogin.headers['set-cookie'], AUTH_COOKIE_NAME)}`;
    adminCsrf = extractCookieValue(adminLogin.headers['set-cookie'], CSRF_COOKIE_NAME);

    const custReg = await request(app).post('/api/auth/register').send({
      name: 'Event Customer',
      email: 'event-customer@example.com',
      password: 'CustomerPassword123!',
    });
    customerId = custReg.body.data.user.id;

    const custLogin = await request(app).post('/api/auth/login').send({
      email: 'event-customer@example.com',
      password: 'CustomerPassword123!',
    });
    customerCookie = `${AUTH_COOKIE_NAME}=${extractCookieValue(custLogin.headers['set-cookie'], AUTH_COOKIE_NAME)}`;
    customerCsrf = extractCookieValue(custLogin.headers['set-cookie'], CSRF_COOKIE_NAME);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  afterAll(async () => {
    await prisma.ticket.deleteMany();
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();
    await prisma.rolePermission.deleteMany();
    await prisma.permission.deleteMany();
    await prisma.role.deleteMany();
    await prisma.$disconnect();
  });

  const validEventPayload = {
    eventCode: 'CONCERT-2027-001',
    name: 'Live Music Festival',
    venue: 'Ahmedabad Arena',
    category: 'CONCERT',
    startsAt: '2027-03-20T18:30:00.000Z',
    ticketPrice: '999.00',
    availableSeats: 500,
  };

  describe('Create Event (EVT-001..EVT-012)', () => {
    it('EVT-001 & EVT-011 & EVT-012: Admin can create an event and it persists safely in PostgreSQL', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Cookie', [adminCookie, `${CSRF_COOKIE_NAME}=${adminCsrf}`])
        .set('X-CSRF-Token', adminCsrf)
        .send(validEventPayload);

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.event).toMatchObject({
        eventCode: 'CONCERT-2027-001',
        name: 'Live Music Festival',
        venue: 'Ahmedabad Arena',
        category: 'CONCERT',
        startsAt: '2027-03-20T18:30:00.000Z',
        ticketPrice: '999.00',
        availableSeats: 500,
      });
      expect(res.body.data.event.id).toBeDefined();

      const dbEvent = await prisma.event.findUnique({
        where: { eventCode: 'CONCERT-2027-001' },
      });
      expect(dbEvent).not.toBeNull();
    });

    it('EVT-002: Customer cannot create an event (403)', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Cookie', [customerCookie, `${CSRF_COOKIE_NAME}=${customerCsrf}`])
        .set('X-CSRF-Token', customerCsrf)
        .send(validEventPayload);

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('FORBIDDEN');
      expect(res.body.error.requiredPermission).toBe('events:create');
    });

    it('EVT-003: Unauthenticated user cannot create an event (401)', async () => {
      const res = await request(app).post('/api/events').send(validEventPayload);
      expect(res.status).toBe(401);
    });

    it('EVT-004..EVT-009: Invalid fields are rejected with 422', async () => {
      const invalidPayloads = [
        { eventCode: 'EVT-1' }, // missing fields
        { ...validEventPayload, category: 'INVALID_CAT' }, // invalid category
        { ...validEventPayload, startsAt: 'not-a-date' }, // invalid date
        { ...validEventPayload, ticketPrice: -10 }, // negative price
        { ...validEventPayload, availableSeats: -5 }, // negative seats
        { ...validEventPayload, availableSeats: 12.5 }, // non-integer seats
      ];

      for (const payload of invalidPayloads) {
        const res = await request(app)
          .post('/api/events')
          .set('Cookie', [adminCookie, `${CSRF_COOKIE_NAME}=${adminCsrf}`])
          .set('X-CSRF-Token', adminCsrf)
          .send(payload);
        expect(res.status).toBe(422);
        expect(res.body.error.code).toBe('VALIDATION_ERROR');
      }
    });

    it('EVT-010: Duplicate event code is rejected with 409 EVENT_CODE_ALREADY_EXISTS', async () => {
      await request(app)
        .post('/api/events')
        .set('Cookie', [adminCookie, `${CSRF_COOKIE_NAME}=${adminCsrf}`])
        .set('X-CSRF-Token', adminCsrf)
        .send(validEventPayload);

      const dupRes = await request(app)
        .post('/api/events')
        .set('Cookie', [adminCookie, `${CSRF_COOKIE_NAME}=${adminCsrf}`])
        .set('X-CSRF-Token', adminCsrf)
        .send(validEventPayload);

      expect(dupRes.status).toBe(409);
      expect(dupRes.body.error.code).toBe('EVENT_CODE_ALREADY_EXISTS');
    });
  });

  describe('Upcoming Events (EVT-013..EVT-018)', () => {
    it('EVT-013..EVT-018: Returns upcoming events sorted by startsAt ASC, excludes past events, supports pagination', async () => {
      await prisma.event.createMany({
        data: [
          {
            eventCode: 'PAST-001',
            name: 'Past Event',
            venue: 'Old Hall',
            category: EventCategory.CONCERT,
            startsAt: new Date('2027-01-10T10:00:00.000Z'),
            ticketPrice: '100.00',
            availableSeats: 50,
          },
          {
            eventCode: 'UP-002',
            name: 'Later Event',
            venue: 'Venue B',
            category: EventCategory.CONFERENCE,
            startsAt: new Date('2027-03-01T10:00:00.000Z'),
            ticketPrice: '200.00',
            availableSeats: 100,
          },
          {
            eventCode: 'UP-001',
            name: 'Sooner Event',
            venue: 'Venue A',
            category: EventCategory.SPORTS,
            startsAt: new Date('2027-02-01T10:00:00.000Z'),
            ticketPrice: '150.00',
            availableSeats: 80,
          },
        ],
      });

      const res = await request(app).get('/api/events?page=1&limit=1');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0].eventCode).toBe('UP-001');
      expect(res.body.meta).toEqual({
        page: 1,
        limit: 1,
        total: 2,
        totalPages: 2,
      });
    });

    it('EVT-016: Empty result returns empty array and zero totals', async () => {
      const res = await request(app).get('/api/events');
      expect(res.status).toBe(200);
      expect(res.body.data).toEqual([]);
      expect(res.body.meta).toEqual({
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 0,
      });
    });
  });

  describe('Search Events (EVT-019..EVT-031)', () => {
    beforeEach(async () => {
      await prisma.event.createMany({
        data: [
          {
            eventCode: 'SRCH-001',
            name: 'Jazz Night Live',
            venue: 'Ahmedabad Arena',
            category: EventCategory.CONCERT,
            startsAt: new Date('2027-02-15T19:00:00.000Z'),
            ticketPrice: '500.00',
            availableSeats: 100,
          },
          {
            eventCode: 'SRCH-002',
            name: 'TypeScript Summit',
            venue: 'Bengaluru Center',
            category: EventCategory.CONFERENCE,
            startsAt: new Date('2027-03-10T09:00:00.000Z'),
            ticketPrice: '1500.00',
            availableSeats: 200,
          },
          {
            eventCode: 'SRCH-003',
            name: 'Rock Concert',
            venue: 'Ahmedabad Stadium',
            category: EventCategory.CONCERT,
            startsAt: new Date('2027-04-20T20:00:00.000Z'),
            ticketPrice: '2500.00',
            availableSeats: 300,
          },
        ],
      });
    });

    it('EVT-019 & EVT-031: Search by event name is case-insensitive', async () => {
      const res = await request(app).get('/api/events/search?name=jazz');
      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0].eventCode).toBe('SRCH-001');
    });

    it('EVT-020: Search by venue is case-insensitive', async () => {
      const res = await request(app).get('/api/events/search?venue=ahmedabad');
      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(2);
    });

    it('EVT-021: Search by category', async () => {
      const res = await request(app).get('/api/events/search?category=CONFERENCE');
      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0].eventCode).toBe('SRCH-002');
    });

    it('EVT-022..EVT-025 & EVT-030: Search by date range, minPrice, maxPrice, combined filters & pagination', async () => {
      const res = await request(app).get(
        '/api/events/search?category=CONCERT&minPrice=400&maxPrice=1000&startDate=2027-02-01T00:00:00.000Z&endDate=2027-03-01T00:00:00.000Z&page=1&limit=5'
      );
      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0].eventCode).toBe('SRCH-001');
      expect(res.body.meta.total).toBe(1);
    });

    it('EVT-026..EVT-029: Rejects invalid category, invalid date, startDate > endDate, minPrice > maxPrice', async () => {
      const badQueries = [
        '/api/events/search?category=UNKNOWN',
        '/api/events/search?startDate=invalid-date',
        '/api/events/search?startDate=2027-05-01T00:00:00.000Z&endDate=2027-04-01T00:00:00.000Z',
        '/api/events/search?minPrice=2000&maxPrice=500',
      ];

      for (const url of badQueries) {
        const res = await request(app).get(url);
        expect(res.status).toBe(422);
        expect(res.body.error.code).toBe('VALIDATION_ERROR');
      }
    });
  });

  describe('Event Detail (EVT-032..EVT-034)', () => {
    it('EVT-032..EVT-034: Retrieves existing event, returns 404 for missing UUID, 422 for invalid UUID', async () => {
      const created = await prisma.event.create({
        data: {
          eventCode: 'DETAIL-001',
          name: 'Detail Event',
          venue: 'Main Hall',
          category: EventCategory.THEATRE,
          startsAt: new Date('2027-05-01T18:00:00.000Z'),
          ticketPrice: '750.00',
          availableSeats: 120,
        },
      });

      const okRes = await request(app).get(`/api/events/${created.id}`);
      expect(okRes.status).toBe(200);
      expect(okRes.body.data.event.eventCode).toBe('DETAIL-001');

      const notFoundRes = await request(app).get(
        '/api/events/00000000-0000-4000-8000-000000000000'
      );
      expect(notFoundRes.status).toBe(404);
      expect(notFoundRes.body.error.code).toBe('EVENT_NOT_FOUND');

      const invalidIdRes = await request(app).get('/api/events/not-a-uuid');
      expect(invalidIdRes.status).toBe(422);
      expect(invalidIdRes.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('Update Event (EVT-035..EVT-043)', () => {
    let eventId: string;

    beforeEach(async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'UPD-001',
          name: 'Original Name',
          venue: 'Original Venue',
          category: EventCategory.CONCERT,
          startsAt: new Date('2027-06-01T18:00:00.000Z'),
          ticketPrice: '500.00',
          availableSeats: 100,
        },
      });
      eventId = event.id;
    });

    it('EVT-035 & EVT-040 & EVT-042: Admin can update event (PUT semantics) and retain own eventCode', async () => {
      const res = await request(app)
        .put(`/api/events/${eventId}`)
        .set('Cookie', [adminCookie, `${CSRF_COOKIE_NAME}=${adminCsrf}`])
        .set('X-CSRF-Token', adminCsrf)
        .send({
          eventCode: 'UPD-001',
          name: 'Updated Name',
          venue: 'Updated Venue',
          category: 'THEATRE',
          startsAt: '2027-06-15T19:00:00.000Z',
          ticketPrice: '650.00',
        });

      expect(res.status).toBe(200);
      expect(res.body.data.event).toMatchObject({
        id: eventId,
        eventCode: 'UPD-001',
        name: 'Updated Name',
        venue: 'Updated Venue',
        category: 'THEATRE',
        ticketPrice: '650.00',
      });
    });

    it('EVT-036 & EVT-037: Customer receives 403 and unauthenticated receives 401', async () => {
      const payload = {
        eventCode: 'UPD-001',
        name: 'Blocked',
        venue: 'Venue',
        category: 'CONCERT',
        startsAt: '2027-06-15T19:00:00.000Z',
        ticketPrice: '650.00',
      };

      const custRes = await request(app)
        .put(`/api/events/${eventId}`)
        .set('Cookie', [customerCookie, `${CSRF_COOKIE_NAME}=${customerCsrf}`])
        .set('X-CSRF-Token', customerCsrf)
        .send(payload);
      expect(custRes.status).toBe(403);

      const unauthRes = await request(app).put(`/api/events/${eventId}`).send(payload);
      expect(unauthRes.status).toBe(401);
    });

    it('EVT-038 & EVT-039 & EVT-041: 404 on missing event, 409 on duplicate eventCode, 422 on partial/invalid PUT', async () => {
      await prisma.event.create({
        data: {
          eventCode: 'OTHER-001',
          name: 'Other Event',
          venue: 'Other Venue',
          category: EventCategory.SPORTS,
          startsAt: new Date('2027-07-01T18:00:00.000Z'),
          ticketPrice: '300.00',
          availableSeats: 50,
        },
      });

      const notFoundRes = await request(app)
        .put('/api/events/00000000-0000-4000-8000-000000000000')
        .set('Cookie', [adminCookie, `${CSRF_COOKIE_NAME}=${adminCsrf}`])
        .set('X-CSRF-Token', adminCsrf)
        .send({
          eventCode: 'UPD-NEW',
          name: 'Missing',
          venue: 'V',
          category: 'CONCERT',
          startsAt: '2027-06-15T19:00:00.000Z',
          ticketPrice: '100.00',
        });
      expect(notFoundRes.status).toBe(404);

      const dupCodeRes = await request(app)
        .put(`/api/events/${eventId}`)
        .set('Cookie', [adminCookie, `${CSRF_COOKIE_NAME}=${adminCsrf}`])
        .set('X-CSRF-Token', adminCsrf)
        .send({
          eventCode: 'OTHER-001',
          name: 'Updated',
          venue: 'Venue',
          category: 'CONCERT',
          startsAt: '2027-06-15T19:00:00.000Z',
          ticketPrice: '100.00',
        });
      expect(dupCodeRes.status).toBe(409);
      expect(dupCodeRes.body.error.code).toBe('EVENT_CODE_ALREADY_EXISTS');

      const partialPutRes = await request(app)
        .put(`/api/events/${eventId}`)
        .set('Cookie', [adminCookie, `${CSRF_COOKIE_NAME}=${adminCsrf}`])
        .set('X-CSRF-Token', adminCsrf)
        .send({ name: 'Only Name' });
      expect(partialPutRes.status).toBe(422);
    });

    it('EVT-043: Rejects changing availableSeats on an event that already has bookings', async () => {
      await prisma.booking.create({
        data: {
          userId: customerId,
          eventId,
          tickets: 2,
          totalPrice: '1000.00',
        },
      });

      const res = await request(app)
        .put(`/api/events/${eventId}`)
        .set('Cookie', [adminCookie, `${CSRF_COOKIE_NAME}=${adminCsrf}`])
        .set('X-CSRF-Token', adminCsrf)
        .send({
          eventCode: 'UPD-001',
          name: 'Updated Name',
          venue: 'Updated Venue',
          category: 'CONCERT',
          startsAt: '2027-06-15T19:00:00.000Z',
          ticketPrice: '500.00',
          availableSeats: 20,
        });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('CONFLICT');
    });
  });

  describe('Delete Event (EVT-044..EVT-050)', () => {
    let eventId: string;

    beforeEach(async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'DEL-001',
          name: 'Deletable Event',
          venue: 'Hall',
          category: EventCategory.CONFERENCE,
          startsAt: new Date('2027-08-01T10:00:00.000Z'),
          ticketPrice: '250.00',
          availableSeats: 50,
        },
      });
      eventId = event.id;
    });

    it('EVT-044 & EVT-050: Admin can delete an eligible event with no bookings', async () => {
      const res = await request(app)
        .delete(`/api/events/${eventId}`)
        .set('Cookie', [adminCookie, `${CSRF_COOKIE_NAME}=${adminCsrf}`])
        .set('X-CSRF-Token', adminCsrf);

      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        success: true,
        message: 'Event deleted successfully',
        data: null,
      });

      const deleted = await prisma.event.findUnique({ where: { id: eventId } });
      expect(deleted).toBeNull();
    });

    it('EVT-045 & EVT-046: Customer receives 403 and unauthenticated receives 401', async () => {
      const custRes = await request(app)
        .delete(`/api/events/${eventId}`)
        .set('Cookie', [customerCookie, `${CSRF_COOKIE_NAME}=${customerCsrf}`])
        .set('X-CSRF-Token', customerCsrf);
      expect(custRes.status).toBe(403);

      const unauthRes = await request(app).delete(`/api/events/${eventId}`);
      expect(unauthRes.status).toBe(401);
    });

    it('EVT-047: Nonexistent event returns 404 EVENT_NOT_FOUND', async () => {
      const res = await request(app)
        .delete('/api/events/00000000-0000-4000-8000-000000000000')
        .set('Cookie', [adminCookie, `${CSRF_COOKIE_NAME}=${adminCsrf}`])
        .set('X-CSRF-Token', adminCsrf);

      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('EVENT_NOT_FOUND');
    });

    it('EVT-048 & EVT-049: Event with booking history cannot be deleted and booking history is preserved', async () => {
      const booking = await prisma.booking.create({
        data: {
          userId: customerId,
          eventId,
          tickets: 3,
          totalPrice: '750.00',
        },
      });

      const res = await request(app)
        .delete(`/api/events/${eventId}`)
        .set('Cookie', [adminCookie, `${CSRF_COOKIE_NAME}=${adminCsrf}`])
        .set('X-CSRF-Token', adminCsrf);

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('EVENT_HAS_BOOKINGS');

      const preservedBooking = await prisma.booking.findUnique({ where: { id: booking.id } });
      expect(preservedBooking).not.toBeNull();
    });
  });
});
