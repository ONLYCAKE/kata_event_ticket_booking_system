import request from 'supertest';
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

describe('Phase 12 — Customer Ticket Read API Integration Tests', () => {
  let custACookie = '';
  let custACsrf = '';
  let custBCookie = '';
  let ticketAId = '';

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
      name: 'Customer A',
      email: 'cust-a@example.com',
      password: 'SecurePassword123',
    });
    const loginA = await request(app).post('/api/auth/login').send({
      email: 'cust-a@example.com',
      password: 'SecurePassword123',
    });
    custACookie = `${AUTH_COOKIE_NAME}=${extractCookieValue(loginA.headers['set-cookie'], AUTH_COOKIE_NAME)}`;
    custACsrf = extractCookieValue(loginA.headers['set-cookie'], CSRF_COOKIE_NAME) ?? '';

    await request(app).post('/api/auth/register').send({
      name: 'Customer B',
      email: 'cust-b@example.com',
      password: 'SecurePassword123',
    });
    const loginB = await request(app).post('/api/auth/login').send({
      email: 'cust-b@example.com',
      password: 'SecurePassword123',
    });
    custBCookie = `${AUTH_COOKIE_NAME}=${extractCookieValue(loginB.headers['set-cookie'], AUTH_COOKIE_NAME)}`;

    const event = await prisma.event.create({
      data: {
        eventCode: 'READ-EVT-001',
        name: 'Jazz Evening',
        venue: 'Grand Hall',
        category: 'CONCERT',
        startsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        ticketPrice: '750.00',
        availableSeats: 20,
      },
    });

    const bookRes = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Cookie', [custACookie, `${CSRF_COOKIE_NAME}=${custACsrf}`])
      .set('X-CSRF-Token', custACsrf)
      .send({ tickets: 2 });

    ticketAId = bookRes.body.data.issuedTickets[0].id as string;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('TKT-READ-001..004: Lists own tickets, returns single ticket without tokenHash, and blocks unauthenticated/other-user access', async () => {
    const unauth = await request(app).get('/api/tickets/me');
    expect(unauth.status).toBe(401);

    const listRes = await request(app).get('/api/tickets/me').set('Cookie', [custACookie]);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.tickets).toHaveLength(2);
    expect(listRes.body.data.tickets[0].tokenHash).toBeUndefined();
    expect(listRes.body.data.tickets[0].event.name).toBe('Jazz Evening');

    const detailRes = await request(app)
      .get(`/api/tickets/${ticketAId}`)
      .set('Cookie', [custACookie]);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.data.ticket.id).toBe(ticketAId);
    expect(detailRes.body.data.ticket.tokenHash).toBeUndefined();

    const otherListRes = await request(app).get('/api/tickets/me').set('Cookie', [custBCookie]);
    expect(otherListRes.status).toBe(200);
    expect(otherListRes.body.data.tickets).toHaveLength(0);

    const forbiddenDetail = await request(app)
      .get(`/api/tickets/${ticketAId}`)
      .set('Cookie', [custBCookie]);
    expect(forbiddenDetail.status).toBe(403);
    expect(forbiddenDetail.body.error.code).toBe('TICKET_NOT_OWNED');
  });
});

