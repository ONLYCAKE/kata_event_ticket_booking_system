import cookieParser from 'cookie-parser';
import express, { Request, Response } from 'express';
import request from 'supertest';
import { seedAdmin } from '../../prisma/seedAdmin';
import { seedRbac } from '../../prisma/seedRbac';
import app from '../../src/app';
import { AUTH_COOKIE_NAME } from '../../src/config/jwt';
import { authenticate } from '../../src/middleware/authenticate';
import { errorHandler } from '../../src/middleware/error-handler';
import { assertResourceOwnership } from '../../src/modules/rbac/ownership.helper';
import { requirePermission } from '../../src/modules/rbac/rbac.middleware';
import { prisma } from '../../src/shared/prisma';

function extractCookieValue(setCookieHeader: string[] | string | undefined, name: string): string {
  const headers = Array.isArray(setCookieHeader) ? setCookieHeader : [setCookieHeader ?? ''];
  for (const header of headers) {
    const match = header.match(new RegExp(`^${name}=([^;]+)`));
    if (match) return match[1];
  }
  return '';
}

function createRbacTestApp() {
  const testApp = express();
  testApp.use(express.json());
  testApp.use(cookieParser());

  testApp.post(
    '/test/events',
    authenticate,
    requirePermission('events:create'),
    (_req: Request, res: Response) => {
      res.status(200).json({ success: true, message: 'Event creation permitted' });
    }
  );

  testApp.get(
    '/test/events',
    authenticate,
    requirePermission('events:read'),
    (_req: Request, res: Response) => {
      res.status(200).json({ success: true, message: 'Event read permitted' });
    }
  );

  testApp.post(
    '/test/bookings',
    authenticate,
    requirePermission('bookings:create'),
    (_req: Request, res: Response) => {
      res.status(200).json({ success: true, message: 'Booking creation permitted' });
    }
  );

  testApp.get(
    '/test/bookings/:ownerId',
    authenticate,
    requirePermission('bookings:read_own'),
    (req: Request, res: Response) => {
      const ownerId = Array.isArray(req.params.ownerId)
        ? req.params.ownerId[0]
        : req.params.ownerId;
      assertResourceOwnership(ownerId, req.user);
      res.status(200).json({ success: true, message: 'Own booking accessed' });
    }
  );

  testApp.use(errorHandler);
  return testApp;
}

describe('RBAC & Ownership Integration Tests (RBAC-001..RBAC-010)', () => {
  const rbacApp = createRbacTestApp();
  let adminCookie: string;
  let customerCookie: string;
  let customerId: string;
  let otherCustomerId: string;

  beforeAll(async () => {
    await prisma.$connect();
  });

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
      name: 'RBAC Admin',
      email: 'rbac-admin@example.com',
      password: 'AdminPassword123!',
    });

    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'rbac-admin@example.com',
      password: 'AdminPassword123!',
    });
    adminCookie = `${AUTH_COOKIE_NAME}=${extractCookieValue(adminLogin.headers['set-cookie'], AUTH_COOKIE_NAME)}`;

    const custReg = await request(app).post('/api/auth/register').send({
      name: 'RBAC Customer',
      email: 'rbac-customer@example.com',
      password: 'CustomerPassword123!',
    });
    customerId = custReg.body.data.user.id;

    const otherReg = await request(app).post('/api/auth/register').send({
      name: 'Other Customer',
      email: 'other-customer@example.com',
      password: 'CustomerPassword123!',
    });
    otherCustomerId = otherReg.body.data.user.id;

    const custLogin = await request(app).post('/api/auth/login').send({
      email: 'rbac-customer@example.com',
      password: 'CustomerPassword123!',
    });
    customerCookie = `${AUTH_COOKIE_NAME}=${extractCookieValue(custLogin.headers['set-cookie'], AUTH_COOKIE_NAME)}`;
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

  it('RBAC-001: ADMIN can access an endpoint protected by events:create', async () => {
    const res = await request(rbacApp).post('/test/events').set('Cookie', [adminCookie]);
    expect(res.status).toBe(200);
  });

  it('RBAC-002 & RBAC-005: CUSTOMER receives 403 with requiredPermission for events:create', async () => {
    const res = await request(rbacApp).post('/test/events').set('Cookie', [customerCookie]);
    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('FORBIDDEN');
    expect(res.body.error.requiredPermission).toBe('events:create');
  });

  it('RBAC-003: CUSTOMER can access events:read', async () => {
    const res = await request(rbacApp).get('/test/events').set('Cookie', [customerCookie]);
    expect(res.status).toBe(200);
  });

  it('RBAC-004: CUSTOMER can access bookings:create', async () => {
    const res = await request(rbacApp).post('/test/bookings').set('Cookie', [customerCookie]);
    expect(res.status).toBe(200);
  });

  it('RBAC-006: Unauthenticated user receives 401 rather than 403', async () => {
    const res = await request(rbacApp).post('/test/events');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('RBAC-007: Permission changes in DB do not require a new JWT to take effect', async () => {
    const blockedBefore = await request(rbacApp)
      .post('/test/events')
      .set('Cookie', [customerCookie]);
    expect(blockedBefore.status).toBe(403);

    const customerRole = await prisma.role.findUniqueOrThrow({ where: { name: 'CUSTOMER' } });
    const createPerm = await prisma.permission.findUniqueOrThrow({
      where: { key: 'events:create' },
    });

    await prisma.rolePermission.create({
      data: { roleId: customerRole.id, permissionId: createPerm.id },
    });

    const allowedAfter = await request(rbacApp)
      .post('/test/events')
      .set('Cookie', [customerCookie]);
    expect(allowedAfter.status).toBe(200);
  });

  it('RBAC-008: User cannot escalate role through request headers or body', async () => {
    const res = await request(rbacApp)
      .post('/test/events')
      .set('Cookie', [customerCookie])
      .set('X-User-Role', 'ADMIN')
      .send({ role: 'ADMIN', permissions: ['events:create'] });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('RBAC-009: Ownership helper allows owner and rejects another user with 403', async () => {
    const ownRes = await request(rbacApp)
      .get(`/test/bookings/${customerId}`)
      .set('Cookie', [customerCookie]);
    expect(ownRes.status).toBe(200);

    const otherRes = await request(rbacApp)
      .get(`/test/bookings/${otherCustomerId}`)
      .set('Cookie', [customerCookie]);
    expect(otherRes.status).toBe(403);
    expect(otherRes.body.error.code).toBe('FORBIDDEN');
  });

  it('RBAC-010: ADMIN is not automatically granted access to another customer private booking', async () => {
    const adminAccessingOtherRes = await request(rbacApp)
      .get(`/test/bookings/${otherCustomerId}`)
      .set('Cookie', [adminCookie]);

    expect(adminAccessingOtherRes.status).toBe(403);
    expect(adminAccessingOtherRes.body.error.code).toBe('FORBIDDEN');
  });
});
