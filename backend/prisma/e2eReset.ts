import dotenv from 'dotenv';
import path from 'path';
import { PrismaClient } from '@prisma/client';
import { seedAdmin } from './seedAdmin';
import { seedRbac } from './seedRbac';

dotenv.config({ path: path.resolve(__dirname, '../.env.test') });

if (process.env.TEST_DATABASE_URL) {
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
}

if (!process.env.DATABASE_URL || process.env.DATABASE_URL.includes('event_booking_dev')) {
  throw new Error('Refusing to reset E2E database: must point to event_booking_test');
}

const prisma = new PrismaClient();

async function main() {
  await prisma.ticket.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.event.deleteMany();
  await prisma.user.deleteMany();
  await prisma.rolePermission.deleteMany();
  await prisma.permission.deleteMany();
  await prisma.role.deleteMany();

  await seedRbac(prisma);
  await seedAdmin(prisma, {
    name: 'E2E Admin',
    email: 'e2e-admin@example.com',
    password: 'AdminE2EPassword123!',
  });

  console.log('E2E test database reset and seeded.');
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
