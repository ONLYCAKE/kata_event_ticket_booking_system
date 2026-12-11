import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../src/context/AuthContext';
import { ToastProvider } from '../src/context/ToastContext';
import { AppRoutes } from '../src/routes/AppRoutes';
import { apiClient } from '../src/services/api-client';

vi.mock('../src/services/api-client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/services/api-client')>();
  return {
    ...actual,
    apiClient: {
      get: vi.fn(),
      post: vi.fn(),
    },
  };
});

const mockedGet = vi.mocked(apiClient.get);
const mockedPost = vi.mocked(apiClient.post);

function renderMyBookings() {
  return render(
    <ToastProvider>
      <AuthProvider>
        <MemoryRouter initialEntries={['/my-bookings']}>
          <AppRoutes />
        </MemoryRouter>
      </AuthProvider>
    </ToastProvider>
  );
}

describe('My Bookings, Cancellation & Responsive Nav Tests (UI-046..UI-060)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('UI-046..UI-052: Displays bookings, hides cancel for CANCELLED, requires confirmation, and refreshes on cancel', async () => {
    let cancelled = false;
    mockedGet.mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({
          data: {
            success: true,
            data: {
              user: {
                id: 'u-1',
                name: 'Customer',
                email: 'c@example.com',
                role: 'CUSTOMER',
                permissions: ['bookings:read_own', 'bookings:cancel_own'],
              },
            },
          },
        });
      }
      return Promise.resolve({
        data: {
          success: true,
          data: [
            {
              id: 'bk-active',
              event: {
                id: 'evt-1',
                eventCode: 'EVT-1',
                name: 'Future Concert',
                venue: 'Main Arena',
                startsAt: '2029-06-15T18:00:00.000Z',
              },
              tickets: 2,
              totalPrice: '1000.00',
              status: cancelled ? 'CANCELLED' : 'CONFIRMED',
              bookedAt: '2027-01-10T10:00:00.000Z',
              cancelledAt: cancelled ? '2027-01-11T10:00:00.000Z' : null,
            },
          ],
          meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
        },
      });
    });

    mockedPost.mockImplementation(() => {
      cancelled = true;
      return Promise.resolve({
        data: {
          success: true,
          data: {
            booking: {
              id: 'bk-active',
              status: 'CANCELLED',
              cancelledAt: '2027-01-11T10:00:00.000Z',
            },
            event: { id: 'evt-1', name: 'Future Concert', availableSeats: 50 },
          },
        },
      });
    });

    renderMyBookings();

    expect(await screen.findByText('Future Concert')).toBeInTheDocument();
    expect(screen.getByText('CONFIRMED')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /cancel booking/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /confirm cancellation/i }));

    await waitFor(() => {
      expect(screen.getByText('CANCELLED')).toBeInTheDocument();
    });
    expect(screen.queryByRole('button', { name: /cancel booking/i })).not.toBeInTheDocument();
  });

  it('UI-053 & UI-058: Shows error toast on failed cancellation and toggles mobile nav', async () => {
    mockedGet.mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({
          data: {
            success: true,
            data: {
              user: {
                id: 'u-1',
                name: 'Customer',
                email: 'c@example.com',
                role: 'CUSTOMER',
                permissions: ['bookings:read_own', 'bookings:cancel_own'],
              },
            },
          },
        });
      }
      return Promise.resolve({
        data: {
          success: true,
          data: [
            {
              id: 'bk-1',
              event: {
                id: 'evt-1',
                eventCode: 'EVT-1',
                name: 'Soon Concert',
                venue: 'Arena',
                startsAt: '2029-06-15T18:00:00.000Z',
              },
              tickets: 1,
              totalPrice: '500.00',
              status: 'CONFIRMED',
              bookedAt: '2027-01-10T10:00:00.000Z',
              cancelledAt: null,
            },
          ],
          meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
        },
      });
    });

    mockedPost.mockRejectedValueOnce({
      isAxiosError: true,
      response: {
        status: 409,
        data: {
          success: false,
          message: 'Event has already started.',
          error: { code: 'EVENT_ALREADY_STARTED' },
        },
      },
    });

    renderMyBookings();

    const menuBtn = await screen.findByRole('button', { name: /toggle navigation menu/i });
    fireEvent.click(menuBtn);
    expect(screen.getByRole('navigation', { name: /mobile navigation/i })).toBeInTheDocument();

    fireEvent.click(await screen.findByRole('button', { name: /cancel booking/i }));
    fireEvent.click(screen.getByRole('button', { name: /confirm cancellation/i }));

    expect(await screen.findByRole('status')).toHaveTextContent('Event has already started.');
  });
});
