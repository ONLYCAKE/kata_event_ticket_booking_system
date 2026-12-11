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

describe('Phase 5 – My Bookings, Cancellation & Add Seats (CANCEL-001..036, SEAT-001..013)', () => {
  let adminId: string;
  let adminCookie: string;
  let adminCsrf: string;
  let customerA: { userId: string; cookie: string; csrf: string };
  let customerB: { userId: string; cookie: string; csrf: string };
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
      name: 'Phase5 Admin',
      email: 'phase5-admin@example.com',
      password: 'AdminPassword123!',
    });

    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'phase5-admin@example.com',
      password: 'AdminPassword123!',
    });
    adminId = adminLogin.body.data.user.id;
    adminCookie = `${AUTH_COOKIE_NAME}=${extractCookieValue(adminLogin.headers['set-cookie'], AUTH_COOKIE_NAME)}`;
    adminCsrf = extractCookieValue(adminLogin.headers['set-cookie'], CSRF_COOKIE_NAME);

    customerA = await registerAndLoginCustomer('Customer A', 'cust-a@example.com');
    customerB = await registerAndLoginCustomer('Customer B', 'cust-b@example.com');

    const event = await prisma.event.create({
      data: {
        eventCode: 'P5-EVT-001',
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

  describe('A. My Bookings (CANCEL-001..CANCEL-011)', () => {
    it('CANCEL-001, 002, 005, 006, 009, 010, 011: Returns only own bookings sorted newest-first with event details', async () => {
      await request(app)
        .post(`/api/events/${futureEventId}/book`)
        .set('Cookie', [customerA.cookie, `${CSRF_COOKIE_NAME}=${customerA.csrf}`])
        .set('X-CSRF-Token', customerA.csrf)
        .send({ tickets: 2 });

      await request(app)
        .post(`/api/events/${futureEventId}/book`)
        .set('Cookie', [customerB.cookie, `${CSRF_COOKIE_NAME}=${customerB.csrf}`])
        .set('X-CSRF-Token', customerB.csrf)
        .send({ tickets: 3 });

      await request(app)
        .post(`/api/events/${futureEventId}/book`)
        .set('Cookie', [adminCookie, `${CSRF_COOKIE_NAME}=${adminCsrf}`])
        .set('X-CSRF-Token', adminCsrf)
        .send({ tickets: 1 });

      const custRes = await request(app)
        .get(`/api/bookings/me?userId=${customerB.userId}`)
        .set('Cookie', [customerA.cookie]);

      expect(custRes.status).toBe(200);
      expect(custRes.body.data).toHaveLength(1);
      expect(custRes.body.data[0]).toMatchObject({
        tickets: 2,
        totalPrice: '1998.00',
        status: 'CONFIRMED',
        cancelledAt: null,
        event: {
          id: futureEventId,
          eventCode: 'P5-EVT-001',
          name: 'Live Music Festival',
          venue: 'Ahmedabad Arena',
        },
      });
      expect(custRes.body.data[0].passwordHash).toBeUndefined();

      const adminRes = await request(app).get('/api/bookings/me').set('Cookie', [adminCookie]);
      expect(adminRes.status).toBe(200);
      expect(adminRes.body.data).toHaveLength(1);
      expect(adminRes.body.data[0].tickets).toBe(1);
      expect(adminId).toBeDefined();
    });

    it('CANCEL-003 & CANCEL-004: Unauthenticated returns 401 and missing permission returns 403', async () => {
      const unauthRes = await request(app).get('/api/bookings/me');
      expect(unauthRes.status).toBe(401);

      const customerRole = await prisma.role.findUniqueOrThrow({ where: { name: 'CUSTOMER' } });
      const readOwnPerm = await prisma.permission.findUniqueOrThrow({
        where: { key: 'bookings:read_own' },
      });
      await prisma.rolePermission.delete({
        where: {
          roleId_permissionId: { roleId: customerRole.id, permissionId: readOwnPerm.id },
        },
      });

      const forbiddenRes = await request(app)
        .get('/api/bookings/me')
        .set('Cookie', [customerA.cookie]);
      expect(forbiddenRes.status).toBe(403);
      expect(forbiddenRes.body.error.requiredPermission).toBe('bookings:read_own');
    });

    it('CANCEL-007 & CANCEL-008: Empty list and pagination work correctly', async () => {
      const emptyRes = await request(app).get('/api/bookings/me').set('Cookie', [customerA.cookie]);
      expect(emptyRes.status).toBe(200);
      expect(emptyRes.body.data).toEqual([]);
      expect(emptyRes.body.meta).toEqual({ page: 1, limit: 10, total: 0, totalPages: 0 });

      await request(app)
        .post(`/api/events/${futureEventId}/book`)
        .set('Cookie', [customerA.cookie, `${CSRF_COOKIE_NAME}=${customerA.csrf}`])
        .set('X-CSRF-Token', customerA.csrf)
        .send({ tickets: 1 });
      await request(app)
        .post(`/api/events/${futureEventId}/book`)
        .set('Cookie', [customerA.cookie, `${CSRF_COOKIE_NAME}=${customerA.csrf}`])
        .set('X-CSRF-Token', customerA.csrf)
        .send({ tickets: 2 });

      const pagedRes = await request(app)
        .get('/api/bookings/me?page=1&limit=1')
        .set('Cookie', [customerA.cookie]);
      expect(pagedRes.status).toBe(200);
      expect(pagedRes.body.data).toHaveLength(1);
      expect(pagedRes.body.meta).toEqual({ page: 1, limit: 1, total: 2, totalPages: 2 });
    });
  });

  describe('B & C. Cancellation Validation, State & Rollback (CANCEL-012..CANCEL-030)', () => {
    let bookingId: string;

    beforeEach(async () => {
      const bookRes = await request(app)
        .post(`/api/events/${futureEventId}/book`)
        .set('Cookie', [customerA.cookie, `${CSRF_COOKIE_NAME}=${customerA.csrf}`])
        .set('X-CSRF-Token', customerA.csrf)
        .send({ tickets: 2 });
      bookingId = bookRes.body.data.booking.id;
    });

    it('CANCEL-012..015: Invalid UUID 422, missing booking 404, unauth 401, missing permission 403', async () => {
      const badUuid = await request(app)
        .post('/api/bookings/not-a-uuid/cancel')
        .set('Cookie', [customerA.cookie, `${CSRF_COOKIE_NAME}=${customerA.csrf}`])
        .set('X-CSRF-Token', customerA.csrf);
      expect(badUuid.status).toBe(422);

      const missing = await request(app)
        .post('/api/bookings/00000000-0000-4000-8000-000000000000/cancel')
        .set('Cookie', [customerA.cookie, `${CSRF_COOKIE_NAME}=${customerA.csrf}`])
        .set('X-CSRF-Token', customerA.csrf);
      expect(missing.status).toBe(404);
      expect(missing.body.error.code).toBe('BOOKING_NOT_FOUND');

      const unauth = await request(app).post(`/api/bookings/${bookingId}/cancel`);
      expect(unauth.status).toBe(401);

      const customerRole = await prisma.role.findUniqueOrThrow({ where: { name: 'CUSTOMER' } });
      const cancelPerm = await prisma.permission.findUniqueOrThrow({
        where: { key: 'bookings:cancel_own' },
      });
      await prisma.rolePermission.delete({
        where: {
          roleId_permissionId: { roleId: customerRole.id, permissionId: cancelPerm.id },
        },
      });

      const forbidden = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Cookie', [customerA.cookie, `${CSRF_COOKIE_NAME}=${customerA.csrf}`])
        .set('X-CSRF-Token', customerA.csrf);
      expect(forbidden.status).toBe(403);
    });

    it('CANCEL-016: Customer cannot cancel another customer booking (403 BOOKING_NOT_OWNED)', async () => {
      const res = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Cookie', [customerB.cookie, `${CSRF_COOKIE_NAME}=${customerB.csrf}`])
        .set('X-CSRF-Token', customerB.csrf);

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('BOOKING_NOT_OWNED');
    });

    it('CANCEL-017, 018, 021..028: Cancels confirmed booking, restores seats, preserves history, rejects repeat cancellation', async () => {
      const beforeBooking = await prisma.booking.findUniqueOrThrow({ where: { id: bookingId } });

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Cookie', [customerA.cookie, `${CSRF_COOKIE_NAME}=${customerA.csrf}`])
        .set('X-CSRF-Token', customerA.csrf);

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.data.booking).toMatchObject({
        id: bookingId,
        status: 'CANCELLED',
      });
      expect(cancelRes.body.data.booking.cancelledAt).toBeTruthy();
      expect(cancelRes.body.data.event.availableSeats).toBe(50);

      const afterBooking = await prisma.booking.findUniqueOrThrow({ where: { id: bookingId } });
      expect(afterBooking.status).toBe(BookingStatus.CANCELLED);
      expect(afterBooking.cancelledAt).toBeInstanceOf(Date);
      expect(afterBooking.bookedAt.getTime()).toBe(beforeBooking.bookedAt.getTime());
      expect(afterBooking.totalPrice.toFixed(2)).toBe('1998.00');
      expect(afterBooking.tickets).toBe(2);

      const repeatRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Cookie', [customerA.cookie, `${CSRF_COOKIE_NAME}=${customerA.csrf}`])
        .set('X-CSRF-Token', customerA.csrf);
      expect(repeatRes.status).toBe(409);
      expect(repeatRes.body.error.code).toBe('BOOKING_ALREADY_CANCELLED');

      const eventAfterRepeat = await prisma.event.findUniqueOrThrow({
        where: { id: futureEventId },
      });
      expect(eventAfterRepeat.availableSeats).toBe(50);
    });

    it('CANCEL-019 & CANCEL-020: Event started or starting at current time cannot be cancelled', async () => {
      await prisma.event.update({
        where: { id: futureEventId },
        data: { startsAt: FIXED_NOW },
      });

      const res = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Cookie', [customerA.cookie, `${CSRF_COOKIE_NAME}=${customerA.csrf}`])
        .set('X-CSRF-Token', customerA.csrf);

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('EVENT_ALREADY_STARTED');
    });

    it('CANCEL-029 & CANCEL-030: Failed seat restoration rolls back booking status to CONFIRMED', async () => {
      const bookingsRepo = await import('../../src/modules/bookings/bookings.repository');
      jest
        .spyOn(bookingsRepo, 'restoreEventSeatsTx')
        .mockRejectedValueOnce(new Error('Simulated seat restoration failure'));

      const res = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Cookie', [customerA.cookie, `${CSRF_COOKIE_NAME}=${customerA.csrf}`])
        .set('X-CSRF-Token', customerA.csrf);

      expect(res.status).toBe(500);

      const bookingAfter = await prisma.booking.findUniqueOrThrow({ where: { id: bookingId } });
      expect(bookingAfter.status).toBe(BookingStatus.CONFIRMED);
      expect(bookingAfter.cancelledAt).toBeNull();

      const eventAfter = await prisma.event.findUniqueOrThrow({ where: { id: futureEventId } });
      expect(eventAfter.availableSeats).toBe(48);
    });
  });

  describe('D. Cancellation Concurrency (CANCEL-031..CANCEL-036)', () => {
    it('CANCEL-031..035: Two concurrent cancellation requests restore seats exactly once', async () => {
      const bookRes = await request(app)
        .post(`/api/events/${futureEventId}/book`)
        .set('Cookie', [customerA.cookie, `${CSRF_COOKIE_NAME}=${customerA.csrf}`])
        .set('X-CSRF-Token', customerA.csrf)
        .send({ tickets: 5 });
      const bookingId = bookRes.body.data.booking.id;

      const [res1, res2] = await Promise.all([
        request(app)
          .post(`/api/bookings/${bookingId}/cancel`)
          .set('Cookie', [customerA.cookie, `${CSRF_COOKIE_NAME}=${customerA.csrf}`])
          .set('X-CSRF-Token', customerA.csrf),
        request(app)
          .post(`/api/bookings/${bookingId}/cancel`)
          .set('Cookie', [customerA.cookie, `${CSRF_COOKIE_NAME}=${customerA.csrf}`])
          .set('X-CSRF-Token', customerA.csrf),
      ]);

      expect([res1.status, res2.status].sort()).toEqual([200, 409]);

      const eventAfter = await prisma.event.findUniqueOrThrow({ where: { id: futureEventId } });
      expect(eventAfter.availableSeats).toBe(50);

      const bookingAfter = await prisma.booking.findUniqueOrThrow({ where: { id: bookingId } });
      expect(bookingAfter.status).toBe(BookingStatus.CANCELLED);
    });

    it('CANCEL-036: Concurrent booking and cancellation preserve seat consistency', async () => {
      const bookRes = await request(app)
        .post(`/api/events/${futureEventId}/book`)
        .set('Cookie', [customerA.cookie, `${CSRF_COOKIE_NAME}=${customerA.csrf}`])
        .set('X-CSRF-Token', customerA.csrf)
        .send({ tickets: 10 });
      const bookingId = bookRes.body.data.booking.id;

      const [cancelRes, newBookRes] = await Promise.all([
        request(app)
          .post(`/api/bookings/${bookingId}/cancel`)
          .set('Cookie', [customerA.cookie, `${CSRF_COOKIE_NAME}=${customerA.csrf}`])
          .set('X-CSRF-Token', customerA.csrf),
        request(app)
          .post(`/api/events/${futureEventId}/book`)
          .set('Cookie', [customerB.cookie, `${CSRF_COOKIE_NAME}=${customerB.csrf}`])
          .set('X-CSRF-Token', customerB.csrf)
          .send({ tickets: 6 }),
      ]);

      expect(cancelRes.status).toBe(200);
      expect(newBookRes.status).toBe(201);

      const eventAfter = await prisma.event.findUniqueOrThrow({ where: { id: futureEventId } });
      expect(eventAfter.availableSeats).toBe(44);
    });
  });

  describe('E. Add Seats (SEAT-001..SEAT-013)', () => {
    it('SEAT-001, 009, 010: Admin can atomically add seats preserving existing seats', async () => {
      const res = await request(app)
        .post(`/api/events/${futureEventId}/add-seats`)
        .set('Cookie', [adminCookie, `${CSRF_COOKIE_NAME}=${adminCsrf}`])
        .set('X-CSRF-Token', adminCsrf)
        .send({ seats: 25 });

      expect(res.status).toBe(200);
      expect(res.body.data.event).toEqual({
        id: futureEventId,
        name: 'Live Music Festival',
        availableSeats: 75,
      });

      const dbEvent = await prisma.event.findUniqueOrThrow({ where: { id: futureEventId } });
      expect(dbEvent.availableSeats).toBe(75);
    });

    it('SEAT-002 & SEAT-003: Customer receives 403 and unauthenticated receives 401', async () => {
      const custRes = await request(app)
        .post(`/api/events/${futureEventId}/add-seats`)
        .set('Cookie', [customerA.cookie, `${CSRF_COOKIE_NAME}=${customerA.csrf}`])
        .set('X-CSRF-Token', customerA.csrf)
        .send({ seats: 10 });
      expect(custRes.status).toBe(403);
      expect(custRes.body.error.requiredPermission).toBe('events:add_seats');

      const unauthRes = await request(app)
        .post(`/api/events/${futureEventId}/add-seats`)
        .send({ seats: 10 });
      expect(unauthRes.status).toBe(401);
    });

    it('SEAT-004: Nonexistent event returns 404 EVENT_NOT_FOUND', async () => {
      const res = await request(app)
        .post('/api/events/00000000-0000-4000-8000-000000000000/add-seats')
        .set('Cookie', [adminCookie, `${CSRF_COOKIE_NAME}=${adminCsrf}`])
        .set('X-CSRF-Token', adminCsrf)
        .send({ seats: 10 });

      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('EVENT_NOT_FOUND');
    });

    it('SEAT-005..008 & SEAT-011: Rejects missing, zero, negative, decimal, and unexpected fields with 422', async () => {
      const badPayloads = [
        {},
        { seats: 0 },
        { seats: -5 },
        { seats: 2.5 },
        { seats: '10' },
        { seats: 10, name: 'Hijacked Name' },
      ];

      for (const body of badPayloads) {
        const res = await request(app)
          .post(`/api/events/${futureEventId}/add-seats`)
          .set('Cookie', [adminCookie, `${CSRF_COOKIE_NAME}=${adminCsrf}`])
          .set('X-CSRF-Token', adminCsrf)
          .send(body);
        expect(res.status).toBe(422);
      }
    });

    it('SEAT-012: Concurrent seat increments are preserved atomically', async () => {
      const [resA, resB] = await Promise.all([
        request(app)
          .post(`/api/events/${futureEventId}/add-seats`)
          .set('Cookie', [adminCookie, `${CSRF_COOKIE_NAME}=${adminCsrf}`])
          .set('X-CSRF-Token', adminCsrf)
          .send({ seats: 50 }),
        request(app)
          .post(`/api/events/${futureEventId}/add-seats`)
          .set('Cookie', [adminCookie, `${CSRF_COOKIE_NAME}=${adminCsrf}`])
          .set('X-CSRF-Token', adminCsrf)
          .send({ seats: 30 }),
      ]);

      expect(resA.status).toBe(200);
      expect(resB.status).toBe(200);

      const dbEvent = await prisma.event.findUniqueOrThrow({ where: { id: futureEventId } });
      expect(dbEvent.availableSeats).toBe(130);
    });
  });
});
