import { BookingStatus, EventCategory } from '@prisma/client';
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

async function registerAndLoginCustomer(name: string, email: string) {
  const regRes = await request(app).post('/api/auth/register').send({
    name,
    email,
    password: 'CustomerPassword123!',
  });
  const loginRes = await request(app).post('/api/auth/login').send({
    email,
    password: 'CustomerPassword123!',
  });

  const cookie = `${AUTH_COOKIE_NAME}=${extractCookieValue(loginRes.headers['set-cookie'], AUTH_COOKIE_NAME)}`;
  const csrf = extractCookieValue(loginRes.headers['set-cookie'], CSRF_COOKIE_NAME);

  return {
    userId: regRes.body.data.user.id as string,
    cookie,
    csrf,
  };
}

describe('Booking Engine Integration & Concurrency Tests (BOOK-001..BOOK-042)', () => {
  let adminCookie: string;
  let adminCsrf: string;
  let customerId: string;
  let customerCookie: string;
  let customerCsrf: string;
  let futureEventId: string;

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
      name: 'Booking Admin',
      email: 'booking-admin@example.com',
      password: 'AdminPassword123!',
    });

    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'booking-admin@example.com',
      password: 'AdminPassword123!',
    });
    adminCookie = `${AUTH_COOKIE_NAME}=${extractCookieValue(adminLogin.headers['set-cookie'], AUTH_COOKIE_NAME)}`;
    adminCsrf = extractCookieValue(adminLogin.headers['set-cookie'], CSRF_COOKIE_NAME);

    const customer = await registerAndLoginCustomer('Book Customer', 'book-customer@example.com');
    customerId = customer.userId;
    customerCookie = customer.cookie;
    customerCsrf = customer.csrf;

    const event = await prisma.event.create({
      data: {
        eventCode: 'BOOK-EVT-001',
        name: 'Live Music Festival',
        venue: 'Ahmedabad Arena',
        category: EventCategory.CONCERT,
        startsAt: new Date('2027-03-20T18:30:00.000Z'),
        ticketPrice: '999.00',
        availableSeats: 50,
      },
    });
    futureEventId = event.id;
  });

  afterEach(() => {
    jest.restoreAllMocks();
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

  describe('Authentication & Authorization (BOOK-001..BOOK-006)', () => {
    it('BOOK-001: Unauthenticated user cannot book (401)', async () => {
      const res = await request(app).post(`/api/events/${futureEventId}/book`).send({ tickets: 2 });
      expect(res.status).toBe(401);
    });

    it('BOOK-002 & BOOK-005: Customer with bookings:create can book and owner is derived from auth context', async () => {
      const res = await request(app)
        .post(`/api/events/${futureEventId}/book`)
        .set('Cookie', [customerCookie, `${CSRF_COOKIE_NAME}=${customerCsrf}`])
        .set('X-CSRF-Token', customerCsrf)
        .send({ tickets: 2 });

      expect(res.status).toBe(201);
      const booking = await prisma.booking.findUniqueOrThrow({
        where: { id: res.body.data.booking.id },
      });
      expect(booking.userId).toBe(customerId);
    });

    it('BOOK-003: Admin with bookings:create can book', async () => {
      const res = await request(app)
        .post(`/api/events/${futureEventId}/book`)
        .set('Cookie', [adminCookie, `${CSRF_COOKIE_NAME}=${adminCsrf}`])
        .set('X-CSRF-Token', adminCsrf)
        .send({ tickets: 1 });

      expect(res.status).toBe(201);
    });

    it('BOOK-004: User without bookings:create receives 403 FORBIDDEN', async () => {
      const customerRole = await prisma.role.findUniqueOrThrow({ where: { name: 'CUSTOMER' } });
      const bookPerm = await prisma.permission.findUniqueOrThrow({
        where: { key: 'bookings:create' },
      });
      await prisma.rolePermission.delete({
        where: { roleId_permissionId: { roleId: customerRole.id, permissionId: bookPerm.id } },
      });

      const res = await request(app)
        .post(`/api/events/${futureEventId}/book`)
        .set('Cookie', [customerCookie, `${CSRF_COOKIE_NAME}=${customerCsrf}`])
        .set('X-CSRF-Token', customerCsrf)
        .send({ tickets: 1 });

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('FORBIDDEN');
      expect(res.body.error.requiredPermission).toBe('bookings:create');
    });
  });

  describe('Input Validation (BOOK-006..BOOK-014)', () => {
    it('BOOK-007..BOOK-010 & BOOK-012..BOOK-014: Rejects invalid quantities and disallowed fields with 422', async () => {
      const invalidBodies = [
        {},
        { tickets: 0 },
        { tickets: -1 },
        { tickets: 1.5 },
        { tickets: '2' },
        { tickets: 100000 },
        { tickets: 2, userId: '00000000-0000-4000-8000-000000000000' },
        { tickets: 2, totalPrice: '1.00' },
        { tickets: 2, status: 'CANCELLED' },
      ];

      for (const body of invalidBodies) {
        const res = await request(app)
          .post(`/api/events/${futureEventId}/book`)
          .set('Cookie', [customerCookie, `${CSRF_COOKIE_NAME}=${customerCsrf}`])
          .set('X-CSRF-Token', customerCsrf)
          .send(body);

        expect(res.status).toBe(422);
        expect(res.body.error.code).toBe('VALIDATION_ERROR');
      }
    });

    it('BOOK-011: Invalid event UUID is rejected with 422', async () => {
      const res = await request(app)
        .post('/api/events/not-a-uuid/book')
        .set('Cookie', [customerCookie, `${CSRF_COOKIE_NAME}=${customerCsrf}`])
        .set('X-CSRF-Token', customerCsrf)
        .send({ tickets: 2 });

      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('Event Rules & Successful Booking (BOOK-015..BOOK-031)', () => {
    it('BOOK-015: Nonexistent event returns 404 EVENT_NOT_FOUND', async () => {
      const res = await request(app)
        .post('/api/events/00000000-0000-4000-8000-000000000000/book')
        .set('Cookie', [customerCookie, `${CSRF_COOKIE_NAME}=${customerCsrf}`])
        .set('X-CSRF-Token', customerCsrf)
        .send({ tickets: 2 });

      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('EVENT_NOT_FOUND');
    });

    it('BOOK-016 & BOOK-017: Past event and event starting exactly at current time cannot be booked (409)', async () => {
      const pastEvent = await prisma.event.create({
        data: {
          eventCode: 'PAST-BOOK-1',
          name: 'Past Event',
          venue: 'Hall',
          category: EventCategory.CONCERT,
          startsAt: new Date('2027-01-10T12:00:00.000Z'),
          ticketPrice: '100.00',
          availableSeats: 20,
        },
      });
      const exactNowEvent = await prisma.event.create({
        data: {
          eventCode: 'NOW-BOOK-1',
          name: 'Starting Now Event',
          venue: 'Hall',
          category: EventCategory.CONCERT,
          startsAt: FIXED_NOW,
          ticketPrice: '100.00',
          availableSeats: 20,
        },
      });

      for (const evtId of [pastEvent.id, exactNowEvent.id]) {
        const res = await request(app)
          .post(`/api/events/${evtId}/book`)
          .set('Cookie', [customerCookie, `${CSRF_COOKIE_NAME}=${customerCsrf}`])
          .set('X-CSRF-Token', customerCsrf)
          .send({ tickets: 1 });

        expect(res.status).toBe(409);
        expect(res.body.error.code).toBe('EVENT_ALREADY_STARTED');
      }
    });

    it('BOOK-019 & BOOK-020: Sold-out event or insufficient seats returns 409 INSUFFICIENT_SEATS without modifying seats', async () => {
      const smallEvent = await prisma.event.create({
        data: {
          eventCode: 'SMALL-EVT-1',
          name: 'Small Event',
          venue: 'Room',
          category: EventCategory.THEATRE,
          startsAt: new Date('2027-04-01T18:00:00.000Z'),
          ticketPrice: '500.00',
          availableSeats: 3,
        },
      });

      const res = await request(app)
        .post(`/api/events/${smallEvent.id}/book`)
        .set('Cookie', [customerCookie, `${CSRF_COOKIE_NAME}=${customerCsrf}`])
        .set('X-CSRF-Token', customerCsrf)
        .send({ tickets: 4 });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('INSUFFICIENT_SEATS');

      const after = await prisma.event.findUniqueOrThrow({ where: { id: smallEvent.id } });
      expect(after.availableSeats).toBe(3);
    });

    it('BOOK-018 & BOOK-021..BOOK-031: Books tickets atomically, calculates decimal totalPrice, deducts seats, and preserves price snapshot', async () => {
      const res = await request(app)
        .post(`/api/events/${futureEventId}/book`)
        .set('Cookie', [customerCookie, `${CSRF_COOKIE_NAME}=${customerCsrf}`])
        .set('X-CSRF-Token', customerCsrf)
        .send({ tickets: 2 });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.booking).toMatchObject({
        eventId: futureEventId,
        tickets: 2,
        totalPrice: '1998.00',
        status: 'CONFIRMED',
      });
      expect(res.body.data.event).toEqual({
        id: futureEventId,
        name: 'Live Music Festival',
        availableSeats: 48,
      });

      const dbBooking = await prisma.booking.findUniqueOrThrow({
        where: { id: res.body.data.booking.id },
      });
      expect(dbBooking.status).toBe(BookingStatus.CONFIRMED);
      expect(dbBooking.totalPrice.toFixed(2)).toBe('1998.00');
      expect(dbBooking.bookedAt).toBeInstanceOf(Date);

      // Future event price change must not alter historical booking totalPrice
      await prisma.event.update({
        where: { id: futureEventId },
        data: { ticketPrice: '1500.00' },
      });
      const unchangedBooking = await prisma.booking.findUniqueOrThrow({
        where: { id: dbBooking.id },
      });
      expect(unchangedBooking.totalPrice.toFixed(2)).toBe('1998.00');
    });
  });

  describe('Transaction Rollback & Concurrency (BOOK-032..BOOK-042)', () => {
    it('BOOK-032..BOOK-035: Failed booking insertion rolls back seat deduction completely', async () => {
      const bookingsRepo = await import('../../src/modules/bookings/bookings.repository');
      jest
        .spyOn(bookingsRepo, 'createBookingRecord')
        .mockRejectedValueOnce(new Error('Simulated DB failure after seat deduction'));

      const res = await request(app)
        .post(`/api/events/${futureEventId}/book`)
        .set('Cookie', [customerCookie, `${CSRF_COOKIE_NAME}=${customerCsrf}`])
        .set('X-CSRF-Token', customerCsrf)
        .send({ tickets: 5 });

      expect(res.status).toBe(500);

      const eventAfter = await prisma.event.findUniqueOrThrow({ where: { id: futureEventId } });
      expect(eventAfter.availableSeats).toBe(50);

      const bookingCount = await prisma.booking.count({ where: { eventId: futureEventId } });
      expect(bookingCount).toBe(0);
    });

    it('BOOK-036..BOOK-042: Concurrent booking race (5 seats, two requests for 4 tickets) allows only 1 booking and prevents negative seats', async () => {
      const raceEvent = await prisma.event.create({
        data: {
          eventCode: 'RACE-EVT-1',
          name: 'Race Concert',
          venue: 'Main Arena',
          category: EventCategory.CONCERT,
          startsAt: new Date('2027-05-01T18:00:00.000Z'),
          ticketPrice: '450.00',
          availableSeats: 5,
        },
      });

      const customerA = await registerAndLoginCustomer('Race A', 'race-a@example.com');
      const customerB = await registerAndLoginCustomer('Race B', 'race-b@example.com');

      const [resA, resB] = await Promise.all([
        request(app)
          .post(`/api/events/${raceEvent.id}/book`)
          .set('Cookie', [customerA.cookie, `${CSRF_COOKIE_NAME}=${customerA.csrf}`])
          .set('X-CSRF-Token', customerA.csrf)
          .send({ tickets: 4 }),
        request(app)
          .post(`/api/events/${raceEvent.id}/book`)
          .set('Cookie', [customerB.cookie, `${CSRF_COOKIE_NAME}=${customerB.csrf}`])
          .set('X-CSRF-Token', customerB.csrf)
          .send({ tickets: 4 }),
      ]);

      const statuses = [resA.status, resB.status].sort();
      expect(statuses).toEqual([201, 409]);

      const updatedEvent = await prisma.event.findUniqueOrThrow({ where: { id: raceEvent.id } });
      expect(updatedEvent.availableSeats).toBe(1);

      const confirmedBookings = await prisma.booking.findMany({
        where: { eventId: raceEvent.id, status: BookingStatus.CONFIRMED },
      });
      expect(confirmedBookings).toHaveLength(1);
      expect(confirmedBookings[0].tickets).toBe(4);
      expect(confirmedBookings[0].totalPrice.toFixed(2)).toBe('1800.00');
    });

    it('Scenario B: Multi-customer concurrent booking (10 seats, 4 customers x 3 seats) prevents overselling and lost deductions', async () => {
      const multiEvent = await prisma.event.create({
        data: {
          eventCode: 'MULTI-RACE-1',
          name: 'Multi Customer Race',
          venue: 'Main Arena',
          category: EventCategory.CONCERT,
          startsAt: new Date('2027-05-01T18:00:00.000Z'),
          ticketPrice: '300.00',
          availableSeats: 10,
        },
      });

      const customers = await Promise.all([
        registerAndLoginCustomer('Multi 1', 'multi-1@example.com'),
        registerAndLoginCustomer('Multi 2', 'multi-2@example.com'),
        registerAndLoginCustomer('Multi 3', 'multi-3@example.com'),
        registerAndLoginCustomer('Multi 4', 'multi-4@example.com'),
      ]);

      const responses = await Promise.all(
        customers.map((c) =>
          request(app)
            .post(`/api/events/${multiEvent.id}/book`)
            .set('Cookie', [c.cookie, `${CSRF_COOKIE_NAME}=${c.csrf}`])
            .set('X-CSRF-Token', c.csrf)
            .send({ tickets: 3 })
        )
      );

      const successes = responses.filter((r) => r.status === 201);
      const conflicts = responses.filter((r) => r.status === 409);

      expect(successes).toHaveLength(3);
      expect(conflicts).toHaveLength(1);

      const updatedEvent = await prisma.event.findUniqueOrThrow({ where: { id: multiEvent.id } });
      expect(updatedEvent.availableSeats).toBe(1);

      const confirmedBookings = await prisma.booking.findMany({
        where: { eventId: multiEvent.id, status: BookingStatus.CONFIRMED },
      });
      expect(confirmedBookings).toHaveLength(3);
    });
  });
});
