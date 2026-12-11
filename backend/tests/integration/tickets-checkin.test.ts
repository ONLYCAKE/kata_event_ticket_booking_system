import { TicketStatus } from '@prisma/client';
import request from 'supertest';
import { seedAdmin } from '../../prisma/seedAdmin';
import { seedRbac } from '../../prisma/seedRbac';
import app from '../../src/app';
import { AUTH_COOKIE_NAME, CSRF_COOKIE_NAME } from '../../src/config/jwt';
import { prisma } from '../../src/shared/prisma';

function extractCookieValue(setCookieHeader: unknown, name: string): string | null {
  if (!Array.isArray(setCookieHeader)) return null;
  for (const raw of setCookieHeader) {
    if (typeof raw !== 'string') continue;
    const prefix = `${name}=`;
    if (raw.startsWith(prefix)) {
      return raw.slice(prefix.length).split(';')[0] ?? null;
    }
  }
  return null;
}

describe('Phase 13 — QR Verification, Pre-Event Window & Atomic Check-In Tests', () => {
  let adminCookie = '';
  let adminCsrf = '';
  let adminId = '';
  let custCookie = '';
  let custCsrf = '';

  let openEventId = '';
  let otherEventId = '';
  let unconfiguredEventId = '';
  let notYetOpenEventId = '';
  let closedEventId = '';

  let validToken = '';
  let validTicketId = '';
  let cancelledToken = '';

  beforeEach(async () => {
    await prisma.ticket.deleteMany();
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();
    await prisma.rolePermission.deleteMany();
    await prisma.permission.deleteMany();
    await prisma.role.deleteMany();
    await seedRbac(prisma);

    await seedAdmin(prisma, {
      name: 'Scanner Admin',
      email: 'scanner-admin@example.com',
      password: 'AdminPassword123!',
    });
    const adminUser = await prisma.user.findUnique({
      where: { email: 'scanner-admin@example.com' },
    });
    adminId = adminUser?.id ?? '';

    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'scanner-admin@example.com',
      password: 'AdminPassword123!',
    });
    adminCookie = `${AUTH_COOKIE_NAME}=${extractCookieValue(adminLogin.headers['set-cookie'], AUTH_COOKIE_NAME)}`;
    adminCsrf = extractCookieValue(adminLogin.headers['set-cookie'], CSRF_COOKIE_NAME) ?? '';

    await request(app).post('/api/auth/register').send({
      name: 'Scanner Customer',
      email: 'scanner-cust@example.com',
      password: 'CustPassword123!',
    });
    const custLogin = await request(app).post('/api/auth/login').send({
      email: 'scanner-cust@example.com',
      password: 'CustPassword123!',
    });
    custCookie = `${AUTH_COOKIE_NAME}=${extractCookieValue(custLogin.headers['set-cookie'], AUTH_COOKIE_NAME)}`;
    custCsrf = extractCookieValue(custLogin.headers['set-cookie'], CSRF_COOKIE_NAME) ?? '';

    const now = Date.now();
    const hour = 60 * 60 * 1000;

    const openEvent = await prisma.event.create({
      data: {
        eventCode: 'SCAN-OPEN-01',
        name: 'Open Window Concert',
        venue: 'Main Arena',
        category: 'CONCERT',
        startsAt: new Date(now + 2 * hour),
        checkInOpensAt: new Date(now - hour),
        checkInClosesAt: new Date(now + hour),
        ticketPrice: '500.00',
        availableSeats: 20,
      },
    });
    openEventId = openEvent.id;

    const otherEvent = await prisma.event.create({
      data: {
        eventCode: 'SCAN-OTHER-01',
        name: 'Other Event',
        venue: 'Hall B',
        category: 'THEATRE',
        startsAt: new Date(now + 3 * hour),
        checkInOpensAt: new Date(now - hour),
        checkInClosesAt: new Date(now + hour),
        ticketPrice: '400.00',
        availableSeats: 10,
      },
    });
    otherEventId = otherEvent.id;

    const unconfigured = await prisma.event.create({
      data: {
        eventCode: 'SCAN-UNCONF-01',
        name: 'Unconfigured Event',
        venue: 'Hall C',
        category: 'SPORTS',
        startsAt: new Date(now + 4 * hour),
        ticketPrice: '300.00',
        availableSeats: 10,
      },
    });
    unconfiguredEventId = unconfigured.id;

    const notYetOpen = await prisma.event.create({
      data: {
        eventCode: 'SCAN-FUTURE-01',
        name: 'Future Window Event',
        venue: 'Hall D',
        category: 'CONFERENCE',
        startsAt: new Date(now + 5 * hour),
        checkInOpensAt: new Date(now + 2 * hour),
        checkInClosesAt: new Date(now + 4 * hour),
        ticketPrice: '300.00',
        availableSeats: 10,
      },
    });
    notYetOpenEventId = notYetOpen.id;

    const closed = await prisma.event.create({
      data: {
        eventCode: 'SCAN-CLOSED-01',
        name: 'Closed Window Event',
        venue: 'Hall E',
        category: 'CONCERT',
        startsAt: new Date(now + 2 * hour),
        checkInOpensAt: new Date(now - 3 * hour),
        checkInClosesAt: new Date(now - hour),
        ticketPrice: '300.00',
        availableSeats: 10,
      },
    });
    closedEventId = closed.id;

    const bookOpen = await request(app)
      .post(`/api/events/${openEventId}/book`)
      .set('Cookie', [custCookie, `${CSRF_COOKIE_NAME}=${custCsrf}`])
      .set('X-CSRF-Token', custCsrf)
      .send({ tickets: 2 });

    validToken = bookOpen.body.data.issuedTickets[0].qrToken as string;
    validTicketId = bookOpen.body.data.issuedTickets[0].id as string;

    const bookCancel = await request(app)
      .post(`/api/events/${openEventId}/book`)
      .set('Cookie', [custCookie, `${CSRF_COOKIE_NAME}=${custCsrf}`])
      .set('X-CSRF-Token', custCsrf)
      .send({ tickets: 1 });
    cancelledToken = bookCancel.body.data.issuedTickets[0].qrToken as string;
    await request(app)
      .post(`/api/bookings/${bookCancel.body.data.booking.id}/cancel`)
      .set('Cookie', [custCookie, `${CSRF_COOKIE_NAME}=${custCsrf}`])
      .set('X-CSRF-Token', custCsrf);
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('TKT-VER-001..008: Evaluates all verification outcomes without mutating ticket status', async () => {
    const validRes = await request(app)
      .post('/api/tickets/verify')
      .set('Cookie', [adminCookie, `${CSRF_COOKIE_NAME}=${adminCsrf}`])
      .set('X-CSRF-Token', adminCsrf)
      .send({ token: validToken, eventId: openEventId });
    expect(validRes.status).toBe(200);
    expect(validRes.body.data.outcome).toBe('VALID');

    const dbTicketAfterVerify = await prisma.ticket.findUnique({ where: { id: validTicketId } });
    expect(dbTicketAfterVerify?.status).toBe(TicketStatus.ISSUED);

    const invalidRes = await request(app)
      .post('/api/tickets/verify')
      .set('Cookie', [adminCookie, `${CSRF_COOKIE_NAME}=${adminCsrf}`])
      .set('X-CSRF-Token', adminCsrf)
      .send({ token: 'unknown-token-123', eventId: openEventId });
    expect(invalidRes.body.data.outcome).toBe('INVALID');

    const wrongEventRes = await request(app)
      .post('/api/tickets/verify')
      .set('Cookie', [adminCookie, `${CSRF_COOKIE_NAME}=${adminCsrf}`])
      .set('X-CSRF-Token', adminCsrf)
      .send({ token: validToken, eventId: otherEventId });
    expect(wrongEventRes.body.data.outcome).toBe('WRONG_EVENT');

    const cancelledRes = await request(app)
      .post('/api/tickets/verify')
      .set('Cookie', [adminCookie, `${CSRF_COOKIE_NAME}=${adminCsrf}`])
      .set('X-CSRF-Token', adminCsrf)
      .send({ token: cancelledToken, eventId: openEventId });
    expect(cancelledRes.body.data.outcome).toBe('CANCELLED');

    const bookUnconf = await request(app)
      .post(`/api/events/${unconfiguredEventId}/book`)
      .set('Cookie', [custCookie, `${CSRF_COOKIE_NAME}=${custCsrf}`])
      .set('X-CSRF-Token', custCsrf)
      .send({ tickets: 1 });
    const unconfRes = await request(app)
      .post('/api/tickets/verify')
      .set('Cookie', [adminCookie, `${CSRF_COOKIE_NAME}=${adminCsrf}`])
      .set('X-CSRF-Token', adminCsrf)
      .send({ token: bookUnconf.body.data.issuedTickets[0].qrToken, eventId: unconfiguredEventId });
    expect(unconfRes.body.data.outcome).toBe('WINDOW_NOT_CONFIGURED');

    const bookFuture = await request(app)
      .post(`/api/events/${notYetOpenEventId}/book`)
      .set('Cookie', [custCookie, `${CSRF_COOKIE_NAME}=${custCsrf}`])
      .set('X-CSRF-Token', custCsrf)
      .send({ tickets: 1 });
    const futureRes = await request(app)
      .post('/api/tickets/verify')
      .set('Cookie', [adminCookie, `${CSRF_COOKIE_NAME}=${adminCsrf}`])
      .set('X-CSRF-Token', adminCsrf)
      .send({ token: bookFuture.body.data.issuedTickets[0].qrToken, eventId: notYetOpenEventId });
    expect(futureRes.body.data.outcome).toBe('NOT_YET_OPEN');

    const bookClosed = await request(app)
      .post(`/api/events/${closedEventId}/book`)
      .set('Cookie', [custCookie, `${CSRF_COOKIE_NAME}=${custCsrf}`])
      .set('X-CSRF-Token', custCsrf)
      .send({ tickets: 1 });
    const closedRes = await request(app)
      .post('/api/tickets/verify')
      .set('Cookie', [adminCookie, `${CSRF_COOKIE_NAME}=${adminCsrf}`])
      .set('X-CSRF-Token', adminCsrf)
      .send({ token: bookClosed.body.data.issuedTickets[0].qrToken, eventId: closedEventId });
    expect(closedRes.body.data.outcome).toBe('CHECK_IN_CLOSED');
  });

  it('TKT-CHK-001..005: Concurrent check-in allows exactly one success, records adminId, and enforces RBAC', async () => {
    const unauth = await request(app)
      .post('/api/tickets/verify')
      .send({ token: validToken, eventId: openEventId });
    expect(unauth.status).toBe(401);

    const custForbidden = await request(app)
      .post('/api/tickets/check-in')
      .set('Cookie', [custCookie, `${CSRF_COOKIE_NAME}=${custCsrf}`])
      .set('X-CSRF-Token', custCsrf)
      .send({ token: validToken, eventId: openEventId });
    expect(custForbidden.status).toBe(403);

    const [res1, res2] = await Promise.all([
      request(app)
        .post('/api/tickets/check-in')
        .set('Cookie', [adminCookie, `${CSRF_COOKIE_NAME}=${adminCsrf}`])
        .set('X-CSRF-Token', adminCsrf)
        .send({ token: validToken, eventId: openEventId }),
      request(app)
        .post('/api/tickets/check-in')
        .set('Cookie', [adminCookie, `${CSRF_COOKIE_NAME}=${adminCsrf}`])
        .set('X-CSRF-Token', adminCsrf)
        .send({ token: validToken, eventId: openEventId }),
    ]);

    const statuses = [res1.status, res2.status].sort();
    expect(statuses).toEqual([200, 409]);

    const successRes = res1.status === 200 ? res1 : res2;
    const conflictRes = res1.status === 409 ? res1 : res2;
    expect(successRes.body.data.outcome).toBe('SUCCESS');
    expect(conflictRes.body.error.code).toBe('ALREADY_USED');

    const dbTicket = await prisma.ticket.findUnique({ where: { id: validTicketId } });
    expect(dbTicket?.status).toBe(TicketStatus.USED);
    expect(dbTicket?.checkedInByUserId).toBe(adminId);
    expect(dbTicket?.checkedInAt).not.toBeNull();
  });
});
