import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { seedAdmin } from '../../prisma/seedAdmin';
import { seedRbac } from '../../prisma/seedRbac';
import app from '../../src/app';
import { AUTH_COOKIE_NAME, CSRF_COOKIE_NAME } from '../../src/config/jwt';
import { prisma } from '../../src/shared/prisma';

function extractCookieValue(
  setCookieHeader: string[] | string | undefined,
  name: string
): string | null {
  if (!setCookieHeader) return null;
  const headers = Array.isArray(setCookieHeader) ? setCookieHeader : [setCookieHeader];
  for (const header of headers) {
    const match = header.match(new RegExp(`^${name}=([^;]+)`));
    if (match) return match[1];
  }
  return null;
}

describe('Authentication Integration Tests (AUTH-001..AUTH-027)', () => {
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

  describe('Registration (AUTH-001..AUTH-009)', () => {
    it('AUTH-001: Successful customer registration returns 201 and assigns CUSTOMER role', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'John Doe',
        email: 'John.Doe@Example.com',
        password: 'SecurePassword123',
      });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user).toMatchObject({
        name: 'John Doe',
        email: 'john.doe@example.com',
        role: 'CUSTOMER',
      });
      expect(res.body.data.user.id).toBeDefined();
    });

    it('AUTH-002: Missing required fields are rejected with 422', async () => {
      const res = await request(app).post('/api/auth/register').send({
        email: 'john@example.com',
      });

      expect(res.status).toBe(422);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('AUTH-003: Invalid email is rejected with 422', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'John Doe',
        email: 'not-an-email',
        password: 'SecurePassword123',
      });

      expect(res.status).toBe(422);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('AUTH-004: Weak password is rejected with 422', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'John Doe',
        email: 'john@example.com',
        password: 'weak',
      });

      expect(res.status).toBe(422);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('AUTH-005: Duplicate email is rejected with 409', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'John Doe',
        email: 'dup@example.com',
        password: 'SecurePassword123',
      });

      const res = await request(app).post('/api/auth/register').send({
        name: 'Jane Doe',
        email: 'DUP@example.com',
        password: 'SecurePassword123',
      });

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('CONFLICT');
    });

    it('AUTH-006: Password is stored as a bcrypt hash', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Hash Check',
        email: 'hash@example.com',
        password: 'SecurePassword123',
      });

      const user = await prisma.user.findUniqueOrThrow({ where: { email: 'hash@example.com' } });
      expect(user.passwordHash).not.toBe('SecurePassword123');
      expect(await bcrypt.compare('SecurePassword123', user.passwordHash)).toBe(true);
    });

    it('AUTH-007: Password hash is never returned in registration response', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Safe User',
        email: 'safe@example.com',
        password: 'SecurePassword123',
      });

      expect(res.status).toBe(201);
      expect(res.body.data.user.passwordHash).toBeUndefined();
      expect(res.body.data.user.password).toBeUndefined();
    });

    it('AUTH-008: Public registration cannot assign ADMIN role', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Sneaky User',
        email: 'sneaky@example.com',
        password: 'SecurePassword123',
        role: 'ADMIN',
      });

      expect(res.status).toBe(201);
      expect(res.body.data.user.role).toBe('CUSTOMER');
    });

    it('AUTH-009: Public registration cannot assign an arbitrary roleId', async () => {
      const adminRole = await prisma.role.findUniqueOrThrow({ where: { name: 'ADMIN' } });

      const res = await request(app).post('/api/auth/register').send({
        name: 'Sneaky RoleId',
        email: 'sneaky-id@example.com',
        password: 'SecurePassword123',
        roleId: adminRole.id,
      });

      expect(res.status).toBe(201);
      expect(res.body.data.user.role).toBe('CUSTOMER');

      const dbUser = await prisma.user.findUniqueOrThrow({
        where: { email: 'sneaky-id@example.com' },
        include: { role: true },
      });
      expect(dbUser.role.name).toBe('CUSTOMER');
    });
  });

  describe('Login (AUTH-010..AUTH-016)', () => {
    beforeEach(async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Login User',
        email: 'login@example.com',
        password: 'SecurePassword123',
      });
    });

    it('AUTH-010: Valid credentials authenticate successfully and return permissions', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'LOGIN@example.com',
        password: 'SecurePassword123',
      });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user).toMatchObject({
        name: 'Login User',
        email: 'login@example.com',
        role: 'CUSTOMER',
      });
      expect(res.body.data.user.permissions).toEqual(
        expect.arrayContaining(['events:read', 'events:search', 'bookings:create'])
      );
    });

    it('AUTH-011 & AUTH-012: Incorrect password and unknown email return identical generic 401 error', async () => {
      const wrongPasswordRes = await request(app).post('/api/auth/login').send({
        email: 'login@example.com',
        password: 'WrongPassword123',
      });

      const unknownEmailRes = await request(app).post('/api/auth/login').send({
        email: 'nobody@example.com',
        password: 'WrongPassword123',
      });

      expect(wrongPasswordRes.status).toBe(401);
      expect(unknownEmailRes.status).toBe(401);
      expect(wrongPasswordRes.body.error.code).toBe('UNAUTHORIZED');
      expect(unknownEmailRes.body.error.code).toBe('UNAUTHORIZED');
      expect(wrongPasswordRes.body.message).toBe(unknownEmailRes.body.message);
    });

    it('AUTH-013: Missing credentials are rejected with 422', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'login@example.com',
      });

      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('AUTH-014: Login response does not expose passwordHash', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'login@example.com',
        password: 'SecurePassword123',
      });

      expect(res.status).toBe(200);
      expect(res.body.data.user.passwordHash).toBeUndefined();
      expect(res.body.data.user.password).toBeUndefined();
    });

    it('AUTH-015: JWT is issued in an HttpOnly cookie alongside CSRF token cookie', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'login@example.com',
        password: 'SecurePassword123',
      });

      const setCookies = res.headers['set-cookie'] as unknown as string[];
      expect(setCookies).toBeDefined();
      const authCookieHeader = setCookies.find((c) => c.startsWith(`${AUTH_COOKIE_NAME}=`));
      const csrfCookieHeader = setCookies.find((c) => c.startsWith(`${CSRF_COOKIE_NAME}=`));

      expect(authCookieHeader).toBeDefined();
      expect(authCookieHeader).toContain('HttpOnly');
      expect(csrfCookieHeader).toBeDefined();
      expect(res.body.data.token).toBeUndefined();
    });

    it('AUTH-016: Admin provisioned via Phase 1 bootstrap can authenticate', async () => {
      await seedAdmin(prisma, {
        name: 'Bootstrapped Admin',
        email: 'admin@bootstrap.local',
        password: 'AdminBootstrapPassword123',
      });

      const res = await request(app).post('/api/auth/login').send({
        email: 'admin@bootstrap.local',
        password: 'AdminBootstrapPassword123',
      });

      expect(res.status).toBe(200);
      expect(res.body.data.user.role).toBe('ADMIN');
      expect(res.body.data.user.permissions).toContain('events:create');
    });
  });

  describe('Token, Middleware & /api/auth/me (AUTH-017..AUTH-024)', () => {
    let userId: string;
    let authCookie: string;

    beforeEach(async () => {
      const regRes = await request(app).post('/api/auth/register').send({
        name: 'Me User',
        email: 'me@example.com',
        password: 'SecurePassword123',
      });
      userId = regRes.body.data.user.id;

      const loginRes = await request(app).post('/api/auth/login').send({
        email: 'me@example.com',
        password: 'SecurePassword123',
      });
      authCookie = `${AUTH_COOKIE_NAME}=${extractCookieValue(loginRes.headers['set-cookie'], AUTH_COOKIE_NAME)}`;
    });

    it('AUTH-017: Missing token returns 401', async () => {
      const res = await request(app).get('/api/auth/me');
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('AUTH-018: Malformed token returns 401', async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Cookie', [`${AUTH_COOKIE_NAME}=not-a-jwt`]);
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('AUTH-019: Invalid signature returns 401', async () => {
      const forgedToken = jwt.sign({ sub: userId, jti: 'forged' }, 'wrong-secret-key-1234567890');
      const res = await request(app)
        .get('/api/auth/me')
        .set('Cookie', [`${AUTH_COOKIE_NAME}=${forgedToken}`]);
      expect(res.status).toBe(401);
    });

    it('AUTH-020: Expired token returns 401', async () => {
      const expiredToken = jwt.sign(
        { sub: userId, jti: 'expired' },
        process.env.JWT_SECRET as string,
        { expiresIn: -10 }
      );
      const res = await request(app)
        .get('/api/auth/me')
        .set('Cookie', [`${AUTH_COOKIE_NAME}=${expiredToken}`]);
      expect(res.status).toBe(401);
    });

    it('AUTH-021: Deleted user token is rejected with 401', async () => {
      await prisma.user.delete({ where: { id: userId } });

      const res = await request(app).get('/api/auth/me').set('Cookie', [authCookie]);
      expect(res.status).toBe(401);
    });

    it('AUTH-022 & AUTH-023: Authenticated request receives identity and DB-loaded permissions', async () => {
      const res = await request(app).get('/api/auth/me').set('Cookie', [authCookie]);

      expect(res.status).toBe(200);
      expect(res.body.data.user).toMatchObject({
        id: userId,
        name: 'Me User',
        email: 'me@example.com',
        role: 'CUSTOMER',
      });
      expect(res.body.data.user.permissions).toContain('bookings:create');
    });

    it('AUTH-024: Database permission changes take effect immediately without a new JWT', async () => {
      const customerRole = await prisma.role.findUniqueOrThrow({ where: { name: 'CUSTOMER' } });
      const createPerm = await prisma.permission.findUniqueOrThrow({
        where: { key: 'events:create' },
      });

      await prisma.rolePermission.create({
        data: { roleId: customerRole.id, permissionId: createPerm.id },
      });

      const res = await request(app).get('/api/auth/me').set('Cookie', [authCookie]);
      expect(res.status).toBe(200);
      expect(res.body.data.user.permissions).toContain('events:create');
    });
  });

  describe('Logout (AUTH-025..AUTH-027)', () => {
    it('AUTH-025..AUTH-027: Logout clears cookies and subsequent /api/auth/me fails with 401', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Logout User',
        email: 'logout@example.com',
        password: 'SecurePassword123',
      });

      const agent = request.agent(app);
      const loginRes = await agent.post('/api/auth/login').send({
        email: 'logout@example.com',
        password: 'SecurePassword123',
      });
      const csrfToken = extractCookieValue(loginRes.headers['set-cookie'], CSRF_COOKIE_NAME);

      const logoutRes = await agent.post('/api/auth/logout').set('X-CSRF-Token', csrfToken ?? '');

      expect(logoutRes.status).toBe(200);
      expect(logoutRes.body.success).toBe(true);

      const clearedAuth = extractCookieValue(logoutRes.headers['set-cookie'], AUTH_COOKIE_NAME);
      expect(clearedAuth === null || clearedAuth === '').toBe(true);

      const meAfterLogout = await agent.get('/api/auth/me');
      expect(meAfterLogout.status).toBe(401);
    });
  });

  describe('Profile Update PATCH /api/auth/me (AUTH-028..AUTH-032)', () => {
    it('AUTH-028: Unauthenticated PATCH /api/auth/me returns 401', async () => {
      const res = await request(app).patch('/api/auth/me').send({ name: 'New Name' });
      expect(res.status).toBe(401);
    });

    it('AUTH-029..AUTH-032: Updates name, email, and password with CSRF, uniqueness, and role protection', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Other User',
        email: 'other-profile@example.com',
        password: 'SecurePassword123',
      });

      await request(app).post('/api/auth/register').send({
        name: 'Profile User',
        email: 'profile@example.com',
        password: 'SecurePassword123',
      });

      const agent = request.agent(app);
      const loginRes = await agent.post('/api/auth/login').send({
        email: 'profile@example.com',
        password: 'SecurePassword123',
      });
      const csrfToken = extractCookieValue(loginRes.headers['set-cookie'], CSRF_COOKIE_NAME) ?? '';

      const dupRes = await agent
        .patch('/api/auth/me')
        .set('X-CSRF-Token', csrfToken)
        .send({ name: 'Updated User', email: 'other-profile@example.com' });
      expect(dupRes.status).toBe(409);

      const wrongPassRes = await agent
        .patch('/api/auth/me')
        .set('X-CSRF-Token', csrfToken)
        .send({
          name: 'Updated User',
          currentPassword: 'WrongPassword123',
          newPassword: 'NewSecurePassword123',
        });
      expect(wrongPassRes.status).toBe(401);

      const updateRes = await agent
        .patch('/api/auth/me')
        .set('X-CSRF-Token', csrfToken)
        .send({
          name: 'Updated Profile Name',
          email: 'updated-profile@example.com',
          currentPassword: 'SecurePassword123',
          newPassword: 'NewSecurePassword123',
          role: 'ADMIN',
        });

      expect(updateRes.status).toBe(200);
      expect(updateRes.body.data.user.name).toBe('Updated Profile Name');
      expect(updateRes.body.data.user.email).toBe('updated-profile@example.com');
      expect(updateRes.body.data.user.role).toBe('CUSTOMER');

      const reloginRes = await request(app).post('/api/auth/login').send({
        email: 'updated-profile@example.com',
        password: 'NewSecurePassword123',
      });
      expect(reloginRes.status).toBe(200);
    });
  });
});
