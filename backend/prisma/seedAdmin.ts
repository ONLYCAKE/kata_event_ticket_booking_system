import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';
import { ROLES } from './seedRbac';

const SALT_ROUNDS = 12;

export interface AdminBootstrapConfig {
  name: string;
  email: string;
  password: string;
}

export function getAdminBootstrapConfigFromEnv(): AdminBootstrapConfig | null {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  const name = process.env.ADMIN_NAME?.trim() || 'System Admin';

  if (!email || !password) {
    return null;
  }

  return { name, email, password };
}

export async function seedAdmin(
  prisma: PrismaClient,
  config: AdminBootstrapConfig | null = getAdminBootstrapConfigFromEnv()
): Promise<{ created: boolean; email: string | null }> {
  if (!config) {
    return { created: false, email: null };
  }

  const adminRole = await prisma.role.findUnique({
    where: { name: ROLES.ADMIN },
  });

  if (!adminRole) {
    throw new Error('ADMIN role must be seeded before bootstrapping admin user.');
  }

  const normalizedEmail = config.email.trim().toLowerCase();
  const existingAdmin = await prisma.user.findUnique({
    where: { email: normalizedEmail },
  });

  // Never overwrite an existing admin's password on subsequent seed runs
  if (existingAdmin) {
    if (!existingAdmin.emailVerifiedAt) {
      await prisma.user.update({
        where: { id: existingAdmin.id },
        data: { emailVerifiedAt: new Date() },
      });
    }
    return { created: false, email: existingAdmin.email };
  }

  const passwordHash = await bcrypt.hash(config.password, SALT_ROUNDS);

  await prisma.user.create({
    data: {
      name: config.name,
      email: normalizedEmail,
      passwordHash,
      roleId: adminRole.id,
      emailVerifiedAt: new Date(),
    },
  });

  return { created: true, email: normalizedEmail };
}
