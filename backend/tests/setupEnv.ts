import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../.env.test') });

if (process.env.TEST_DATABASE_URL) {
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
}

if (!process.env.DATABASE_URL || process.env.DATABASE_URL.includes('event_booking_dev')) {
  throw new Error(
    'Refusing to run tests: DATABASE_URL must point to the isolated test database (event_booking_test), not event_booking_dev.'
  );
}
