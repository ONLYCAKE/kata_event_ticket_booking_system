import { TicketStatus } from '@prisma/client';
import request from 'supertest';
import { seedRbac } from '../../prisma/seedRbac';
import app from '../../src/app';
import { AUTH_COOKIE_NAME, CSRF_COOKIE_NAME } from '../../src/config/jwt';
import { hashQrToken } from '../../src/modules/tickets/ticket-token';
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

describe('Phase 11 — Ticket Generation & Cancellation Integration Tests', () => {
  let customerCookie = '';
  let customerCsrf = '';
  let eventId = '';

  beforeEach(async () => {
    await prisma.ticket.deleteMany();
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();
    await prisma.rolePermission.deleteMany();
    await prisma.permission.deleteMany();
    await prisma.role.deleteMany();
    await seedRbac(prisma);

    await request(app).post('/api/auth/register').send({
      name: 'Ticket Customer',
      email: 'ticket-cust@example.com',
      password: 'SecurePassword123',
    });

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'ticket-cust@example.com',
      password: 'SecurePassword123',
    });

    customerCookie = `${AUTH_COOKIE_NAME}=${extractCookieValue(loginRes.headers['set-cookie'], AUTH_COOKIE_NAME)}`;
    customerCsrf = extractCookieValue(loginRes.headers['set-cookie'], CSRF_COOKIE_NAME) ?? '';

    const event = await prisma.event.create({
      data: {
        eventCode: 'TKT-EVT-001',
        name: 'Digital Ticket Gala',
        venue: 'Main Arena',
        category: 'CONCERT',
        startsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        ticketPrice: '500.00',
        availableSeats: 20,
      },
    });
    eventId = event.id;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('TKT-GEN-001..004: 3-ticket booking creates 3 unique Tickets with hashed tokens and no raw token in DB', async () => {
    const res = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Cookie', [customerCookie, `${CSRF_COOKIE_NAME}=${customerCsrf}`])
      .set('X-CSRF-Token', customerCsrf)
      .send({ tickets: 3 });

    expect(res.status).toBe(201);
    expect(res.body.data.issuedTickets).toHaveLength(3);

    const issued = res.body.data.issuedTickets as Array<{
      id: string;
      ticketNumber: string;
      status: string;
      qrToken: string;
    }>;

    const ticketNumbers = new Set(issued.map((t) => t.ticketNumber));
    const rawTokens = new Set(issued.map((t) => t.qrToken));
    expect(ticketNumbers.size).toBe(3);
    expect(rawTokens.size).toBe(3);

    const dbTickets = await prisma.ticket.findMany({
      where: { bookingId: res.body.data.booking.id },
    });
    expect(dbTickets).toHaveLength(3);
    for (const item of issued) {
      const dbRow = dbTickets.find((d) => d.id === item.id);
      expect(dbRow).toBeDefined();
      expect(dbRow?.status).toBe(TicketStatus.ISSUED);
      expect(dbRow?.tokenHash).toBe(hashQrToken(item.qrToken));
      expect(dbRow?.tokenHash).not.toBe(item.qrToken);
    }
  });

  it('TKT-CANC-001..003: Cancelling booking marks ISSUED tickets CANCELLED and blocks cancellation if any ticket is USED', async () => {
    const bookRes = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Cookie', [customerCookie, `${CSRF_COOKIE_NAME}=${customerCsrf}`])
      .set('X-CSRF-Token', customerCsrf)
      .send({ tickets: 2 });

    expect(bookRes.status).toBe(201);
    const bookingId = bookRes.body.data.booking.id as string;

    const cancelRes = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Cookie', [customerCookie, `${CSRF_COOKIE_NAME}=${customerCsrf}`])
      .set('X-CSRF-Token', customerCsrf);

    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.data.event.availableSeats).toBe(20);

    const cancelledTickets = await prisma.ticket.findMany({ where: { bookingId } });
    expect(cancelledTickets.every((t) => t.status === TicketStatus.CANCELLED)).toBe(true);

    // Book again and mark one ticket USED
    const bookRes2 = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Cookie', [customerCookie, `${CSRF_COOKIE_NAME}=${customerCsrf}`])
      .set('X-CSRF-Token', customerCsrf)
      .send({ tickets: 2 });

    const bookingId2 = bookRes2.body.data.booking.id as string;
    const firstTicketId = bookRes2.body.data.issuedTickets[0].id as string;

    await prisma.ticket.update({
      where: { id: firstTicketId },
      data: { status: TicketStatus.USED, checkedInAt: new Date() },
    });

    const blockedCancel = await request(app)
      .post(`/api/bookings/${bookingId2}/cancel`)
      .set('Cookie', [customerCookie, `${CSRF_COOKIE_NAME}=${customerCsrf}`])
      .set('X-CSRF-Token', customerCsrf);

    expect(blockedCancel.status).toBe(409);
    expect(blockedCancel.body.error.code).toBe('TICKET_ALREADY_USED');
  });

  it('TKT-RBAC-001: Seeds ticket permissions for ADMIN and CUSTOMER', async () => {
    const adminRole = await prisma.role.findUnique({
      where: { name: 'ADMIN' },
      include: { permissions: { include: { permission: true } } },
    });
    const customerRole = await prisma.role.findUnique({
      where: { name: 'CUSTOMER' },
      include: { permissions: { include: { permission: true } } },
    });

    const adminKeys = adminRole?.permissions.map((p) => p.permission.key) ?? [];
    const customerKeys = customerRole?.permissions.map((p) => p.permission.key) ?? [];

    expect(adminKeys).toEqual(
      expect.arrayContaining(['tickets:read_own', 'tickets:verify', 'tickets:check_in'])
    );
    expect(customerKeys).toContain('tickets:read_own');
    expect(customerKeys).not.toContain('tickets:verify');
    expect(customerKeys).not.toContain('tickets:check_in');
  });
});

