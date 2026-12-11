import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';
import { seedAdmin } from './seedAdmin';
import { seedDevEvents } from './seedDevEvents';
import { seedRbac } from './seedRbac';

dotenv.config();

const prisma = new PrismaClient();

async function main(): Promise<void> {
  await seedRbac(prisma);
  const adminResult = await seedAdmin(prisma);

  if (adminResult.email) {
    console.log(
      adminResult.created
        ? `Bootstrapped initial ADMIN user: ${adminResult.email}`
        : `ADMIN user already exists (password preserved): ${adminResult.email}`
    );
  } else {
    console.log('ADMIN_EMAIL / ADMIN_PASSWORD not set; skipping admin bootstrap.');
  }

  if (process.env.SEED_DEV_DATA === 'true' && process.env.NODE_ENV !== 'production') {
    await seedDevEvents(prisma);
    console.log('Seeded development-only sample events.');
  }
}

main()
  .catch((error: unknown) => {
    console.error('Database seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
