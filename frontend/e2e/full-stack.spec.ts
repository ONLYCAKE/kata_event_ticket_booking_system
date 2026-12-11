import { expect, test } from '@playwright/test';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const screenshotsDir = path.resolve(__dirname, '../../docs/screenshots');

test.describe('Full-Stack E2E Journeys (Real Backend + PostgreSQL)', () => {
  test('E2E-ADMIN-001..007: Admin login, dashboard, create, update, add seats, delete event', async ({
    page,
  }) => {
    page.on('console', (msg) => {
      if (msg.type() === 'error') console.error('[browser error]', msg.text());
    });
    page.on('pageerror', (err) => console.error('[pageerror]', err.message));

    await page.goto('/login');
    await page.getByLabel('Email address').fill('e2e-admin@example.com');
    await page.getByLabel('Password').fill('AdminE2EPassword123!');
    await page.getByRole('button', { name: 'Sign In' }).click();

    await expect(page.getByRole('link', { name: 'Admin Dashboard' })).toBeVisible();
    await page.getByRole('link', { name: 'Admin Dashboard' }).click();

    await expect(page.getByRole('heading', { name: 'Admin Dashboard' })).toBeVisible();
    await page.screenshot({ path: path.join(screenshotsDir, 'admin-dashboard.png'), fullPage: true });

    await page.getByRole('link', { name: 'Create Event' }).first().click();
    await expect(page.getByRole('heading', { name: 'Create Event' })).toBeVisible();
    await page.getByLabel('Event code').fill('E2E-CONCERT-01');
    await page.getByLabel('Category').selectOption('CONCERT');
    await page.getByLabel('Event name').fill('E2E Symphony Night');
    await page.getByLabel('Venue').fill('Ahmedabad Arena');
    await page.getByLabel('Event date').fill('2028-06-15');
    await page.getByLabel('Event time').fill('19:00');
    await page.getByLabel('Ticket price').fill('1200.00');
    await page.getByLabel('Available seats').fill('10');
    await expect(page.getByLabel('Event code')).toHaveValue('E2E-CONCERT-01');
    await page.getByRole('button', { name: 'Create Event' }).click();

    await expect(page.getByRole('heading', { name: 'Manage Events' })).toBeVisible();
    await expect(page.getByText('E2E Symphony Night').first()).toBeVisible();
    await page.screenshot({ path: path.join(screenshotsDir, 'admin-events.png'), fullPage: true });

    // Edit Event
    await page.getByRole('button', { name: 'Edit E2E Symphony Night' }).click();
    await expect(page.getByRole('heading', { name: 'Edit Event' })).toBeVisible();
    await page.getByLabel('Event name').fill('E2E Symphony Gala');
    await page.getByRole('button', { name: 'Save Changes' }).click();
    await expect(page.getByText('E2E Symphony Gala').first()).toBeVisible();

    // Add Seats (+5 => 15)
    await page.getByRole('button', { name: 'Add seats to E2E Symphony Gala' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Additional seats').fill('5');
    await dialog.getByRole('button', { name: 'Add Seats' }).click();
    await expect(page.getByText('15').first()).toBeVisible();

    // Create and Delete a temporary eligible event
    await page.getByRole('link', { name: 'Create Event' }).first().click();
    await page.getByLabel('Event code').fill('E2E-TEMP-DEL');
    await page.getByLabel('Event name').fill('Temp Deletable Event');
    await page.getByLabel('Venue').fill('Temp Hall');
    await page.getByLabel('Event date').fill('2028-07-01');
    await page.getByLabel('Event time').fill('18:00');
    await page.getByLabel('Ticket price').fill('500.00');
    await page.getByLabel('Available seats').fill('20');
    await page.getByRole('button', { name: 'Create Event' }).click();

    await expect(page.getByText('Temp Deletable Event').first()).toBeVisible();
    await page.getByRole('button', { name: 'Delete Temp Deletable Event' }).click();
    await page.getByRole('button', { name: 'Confirm Delete' }).click();
    await expect(page.getByText('Temp Deletable Event')).toHaveCount(0);
  });

  test('E2E-AUTH-001..005, E2E-CUST-001..007 & E2E-DATA-001..004: Customer journey, booking, cancellation, RBAC & isolation', async ({
    page,
  }) => {
    // Protected route redirects guest
    await page.goto('/my-bookings');
    await expect(page.getByRole('heading', { name: 'Sign in to your account' })).toBeVisible();

    // Register Customer A
    await page.goto('/register');
    await page.getByLabel('Full name').fill('Customer E2E');
    await page.getByLabel('Email address').fill('e2e-cust-a@example.com');
    await page.getByLabel(/^Password$/).fill('CustomerE2E123!');
    await page.getByLabel('Confirm password').fill('CustomerE2E123!');
    await page.getByRole('button', { name: 'Create Account' }).click();
    await expect(page.getByRole('heading', { name: 'Sign in to your account' })).toBeVisible();

    // Invalid login
    await page.getByLabel('Email address').fill('e2e-cust-a@example.com');
    await page.getByLabel('Password').fill('WrongPass123!');
    await page.getByRole('button', { name: 'Sign In' }).click();
    await expect(page.getByRole('alert')).toContainText('Invalid email or password');

    // Valid login + reload persistence
    await page.getByLabel('Password').fill('CustomerE2E123!');
    await page.getByRole('button', { name: 'Sign In' }).click();
    await expect(page.getByText('Customer E2E')).toBeVisible();
    await page.reload();
    await expect(page.getByText('Customer E2E')).toBeVisible();

    // Customer blocked from /admin
    await page.goto('/admin');
    await expect(page.getByRole('heading', { name: 'Access Denied' })).toBeVisible();

    // Event discovery & search
    await page.goto('/');
    await expect(page.getByText('E2E Symphony Gala')).toBeVisible();
    await page.screenshot({ path: path.join(screenshotsDir, 'customer-home.png'), fullPage: true });

    await page.goto('/events');
    await page.getByLabel('Event name').fill('Symphony');
    await expect(page.getByText('E2E Symphony Gala')).toBeVisible();

    // Book 3 tickets (15 -> 12 seats)
    await page.getByRole('button', { name: 'View Details' }).first().click();
    await expect(page.getByText('15 seats available')).toBeVisible();
    await page.getByRole('button', { name: 'Increase ticket quantity' }).click();
    await page.getByRole('button', { name: 'Increase ticket quantity' }).click();
    await page.getByRole('button', { name: 'Book Tickets' }).click();

    await expect(page.getByText('Booking Confirmed!')).toBeVisible();
    await expect(page.getByText('12 seats available')).toBeVisible();
    await page.screenshot({ path: path.join(screenshotsDir, 'event-details-booked.png'), fullPage: true });

    // My Bookings & Cancel (12 -> 15 seats)
    await page.getByRole('link', { name: 'View My Bookings' }).click();
    await expect(page.getByRole('heading', { name: 'My Bookings' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'E2E Symphony Gala' })).toBeVisible();
    await expect(page.getByText('CONFIRMED', { exact: true })).toBeVisible();
    await page.screenshot({ path: path.join(screenshotsDir, 'my-bookings.png'), fullPage: true });

    await page.getByRole('button', { name: 'Cancel Booking' }).click();
    await page.getByRole('button', { name: 'Confirm Cancellation' }).click();
    await expect(page.getByText('CANCELLED', { exact: true })).toBeVisible();

    // Verify seats restored to 15
    await page.getByRole('link', { name: 'E2E Symphony Gala' }).click();
    await expect(page.getByText('15 seats available')).toBeVisible();

    // Logout & Register Customer B to verify isolation
    await page.getByRole('button', { name: 'Logout' }).click();
    await page.goto('/register');
    await page.getByLabel('Full name').fill('Customer B');
    await page.getByLabel('Email address').fill('e2e-cust-b@example.com');
    await page.getByLabel(/^Password$/).fill('CustomerE2E123!');
    await page.getByLabel('Confirm password').fill('CustomerE2E123!');
    await page.getByRole('button', { name: 'Create Account' }).click();
    await expect(page.getByRole('heading', { name: 'Sign in to your account' })).toBeVisible();

    await page.getByLabel('Email address').fill('e2e-cust-b@example.com');
    await page.getByLabel('Password').fill('CustomerE2E123!');
    await page.getByRole('button', { name: 'Sign In' }).click();
    await expect(page.getByText('Customer B')).toBeVisible();

    await page.goto('/my-bookings');
    await expect(page.getByText('No bookings yet')).toBeVisible();
  });
});

