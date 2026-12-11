import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';
import { seedAdmin } from '../../prisma/seedAdmin';
import {
  PERMISSION_DEFINITIONS,
  ROLE_PERMISSION_MATRIX,
  ROLES,
  seedRbac,
} from '../../prisma/seedRbac';

const prisma = new PrismaClient();

describe('RBAC & Admin Bootstrap Seed Tests', () => {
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

  it('creates both ADMIN and CUSTOMER roles and all 9 required permissions', async () => {
    await seedRbac(prisma);

    const roles = await prisma.role.findMany({ orderBy: { name: 'asc' } });
    expect(roles.map((r) => r.name)).toEqual([ROLES.ADMIN, ROLES.CUSTOMER]);

    const permissions = await prisma.permission.findMany();
    expect(permissions).toHaveLength(PERMISSION_DEFINITIONS.length);
    expect(permissions.map((p) => p.key).sort()).toEqual(
      PERMISSION_DEFINITIONS.map((p) => p.key).sort()
    );
  });

  it('assigns exact approved permissions to ADMIN and CUSTOMER', async () => {
    await seedRbac(prisma);

    const adminRole = await prisma.role.findUniqueOrThrow({
      where: { name: ROLES.ADMIN },
      include: { permissions: { include: { permission: true } } },
    });
    const customerRole = await prisma.role.findUniqueOrThrow({
      where: { name: ROLES.CUSTOMER },
      include: { permissions: { include: { permission: true } } },
    });

    const adminKeys = adminRole.permissions.map((rp) => rp.permission.key).sort();
    const customerKeys = customerRole.permissions.map((rp) => rp.permission.key).sort();

    expect(adminKeys).toEqual([...ROLE_PERMISSION_MATRIX[ROLES.ADMIN]].sort());
    expect(customerKeys).toEqual([...ROLE_PERMISSION_MATRIX[ROLES.CUSTOMER]].sort());
  });

  it('is idempotent and creates no duplicates when run twice', async () => {
    await seedRbac(prisma);
    await seedRbac(prisma);

    const roleCount = await prisma.role.count();
    const permissionCount = await prisma.permission.count();
    const assignmentCount = await prisma.rolePermission.count();

    expect(roleCount).toBe(2);
    expect(permissionCount).toBe(PERMISSION_DEFINITIONS.length);
    expect(assignmentCount).toBe(
      ROLE_PERMISSION_MATRIX[ROLES.ADMIN].length + ROLE_PERMISSION_MATRIX[ROLES.CUSTOMER].length
    );
  });

  it('bootstraps admin with hashed password and does not reset existing admin password on re-run', async () => {
    await seedRbac(prisma);

    const firstResult = await seedAdmin(prisma, {
      name: 'Test Admin',
      email: 'admin@test.local',
      password: 'InitialSecurePassword123!',
    });
    expect(firstResult.created).toBe(true);

    const createdAdmin = await prisma.user.findUniqueOrThrow({
      where: { email: 'admin@test.local' },
      include: { role: true },
    });
    expect(createdAdmin.role.name).toBe(ROLES.ADMIN);
    expect(createdAdmin.passwordHash).not.toBe('InitialSecurePassword123!');
    expect(await bcrypt.compare('InitialSecurePassword123!', createdAdmin.passwordHash)).toBe(true);

    const secondResult = await seedAdmin(prisma, {
      name: 'Test Admin',
      email: 'admin@test.local',
      password: 'DifferentPasswordShouldNotOverwrite!',
    });
    expect(secondResult.created).toBe(false);

    const unchangedAdmin = await prisma.user.findUniqueOrThrow({
      where: { email: 'admin@test.local' },
    });
    expect(unchangedAdmin.passwordHash).toBe(createdAdmin.passwordHash);
    expect(await bcrypt.compare('InitialSecurePassword123!', unchangedAdmin.passwordHash)).toBe(
      true
    );
  });
});
