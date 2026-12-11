import { PrismaClient } from '@prisma/client';

export const ROLES = {
  ADMIN: 'ADMIN',
  CUSTOMER: 'CUSTOMER',
} as const;

export const PERMISSION_DEFINITIONS = [
  { key: 'events:read', description: 'View upcoming events' },
  { key: 'events:search', description: 'Search and filter events' },
  { key: 'events:create', description: 'Create events' },
  { key: 'events:update', description: 'Update event details' },
  { key: 'events:delete', description: 'Delete events' },
  { key: 'events:add_seats', description: 'Add seats to events' },
  { key: 'bookings:create', description: 'Book event tickets' },
  { key: 'bookings:read_own', description: 'View own bookings' },
  { key: 'bookings:cancel_own', description: 'Cancel own bookings' },
  { key: 'tickets:read_own', description: 'View own digital tickets' },
  { key: 'tickets:verify', description: 'Verify ticket QR codes' },
  { key: 'tickets:check_in', description: 'Check in valid tickets' },
  { key: 'customers:read', description: 'List and search customer accounts' },
  { key: 'customers:view', description: 'View customer profile, booking, and ticket history' },
  { key: 'customers:update_status', description: 'Suspend or reactivate customer accounts' },
  { key: 'customers:resend_verification', description: 'Resend verification email to unverified customers' },
] as const;

export const ROLE_PERMISSION_MATRIX: Record<string, readonly string[]> = {
  [ROLES.ADMIN]: [
    'events:read',
    'events:search',
    'events:create',
    'events:update',
    'events:delete',
    'events:add_seats',
    'bookings:create',
    'bookings:read_own',
    'bookings:cancel_own',
    'tickets:read_own',
    'tickets:verify',
    'tickets:check_in',
    'customers:read',
    'customers:view',
    'customers:update_status',
    'customers:resend_verification',
  ],
  [ROLES.CUSTOMER]: [
    'events:read',
    'events:search',
    'bookings:create',
    'bookings:read_own',
    'bookings:cancel_own',
    'tickets:read_own',
  ],
};

export async function seedRbac(prisma: PrismaClient): Promise<void> {
  const roleDescriptions: Record<string, string> = {
    [ROLES.ADMIN]: 'Administrative operations',
    [ROLES.CUSTOMER]: 'Customer-facing operations',
  };

  const roleMap = new Map<string, string>();
  for (const roleName of Object.values(ROLES)) {
    const role = await prisma.role.upsert({
      where: { name: roleName },
      update: { description: roleDescriptions[roleName] },
      create: {
        name: roleName,
        description: roleDescriptions[roleName],
      },
    });
    roleMap.set(roleName, role.id);
  }

  const permissionMap = new Map<string, string>();
  for (const perm of PERMISSION_DEFINITIONS) {
    const permission = await prisma.permission.upsert({
      where: { key: perm.key },
      update: { description: perm.description },
      create: {
        key: perm.key,
        description: perm.description,
      },
    });
    permissionMap.set(perm.key, permission.id);
  }

  for (const [roleName, permissionKeys] of Object.entries(ROLE_PERMISSION_MATRIX)) {
    const roleId = roleMap.get(roleName);
    if (!roleId) {
      throw new Error(`Role "${roleName}" was not found during RBAC seeding.`);
    }

    for (const permissionKey of permissionKeys) {
      const permissionId = permissionMap.get(permissionKey);
      if (!permissionId) {
        throw new Error(`Permission "${permissionKey}" was not found during RBAC seeding.`);
      }

      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: {
            roleId,
            permissionId,
          },
        },
        update: {},
        create: {
          roleId,
          permissionId,
        },
      });
    }
  }
}
