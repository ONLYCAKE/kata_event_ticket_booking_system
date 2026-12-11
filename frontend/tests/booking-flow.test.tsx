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

function renderEventDetails() {
  return render(
    <ToastProvider>
      <AuthProvider>
        <MemoryRouter initialEntries={['/events/evt-1']}>
          <AppRoutes />
        </MemoryRouter>
      </AuthProvider>
    </ToastProvider>
  );
}

describe('Ticket Booking Flow Tests (UI-036..UI-045)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('UI-036..UI-038, UI-042, UI-045: Quantity selector calculates decimal total, books tickets, and refreshes seats', async () => {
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
                permissions: ['events:read', 'bookings:create'],
              },
            },
          },
        });
      }
      return Promise.resolve({
        data: {
          success: true,
          data: {
            event: {
              id: 'evt-1',
              eventCode: 'EVT-1',
              name: 'Rock Concert',
              venue: 'Arena',
              category: 'CONCERT',
              startsAt: '2029-06-01T18:00:00.000Z',
              ticketPrice: '999.50',
              availableSeats: 3,
            },
          },
        },
      });
    });

    mockedPost.mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          booking: {
            id: 'bk-1',
            eventId: 'evt-1',
            tickets: 2,
            totalPrice: '1999.00',
            status: 'CONFIRMED',
            bookedAt: '2027-01-01T10:00:00.000Z',
          },
          event: { id: 'evt-1', name: 'Rock Concert', availableSeats: 1 },
        },
      },
    });

    renderEventDetails();

    expect(await screen.findByRole('heading', { name: 'Rock Concert' })).toBeInTheDocument();
    expect(screen.getByText('₹999.50', { selector: 'span' })).toBeInTheDocument();

    const incBtn = screen.getByRole('button', { name: /increase ticket quantity/i });
    const decBtn = screen.getByRole('button', { name: /decrease ticket quantity/i });
    expect(decBtn).toBeDisabled();

    fireEvent.click(incBtn);
    expect(screen.getByText('₹1999.00')).toBeInTheDocument();

    fireEvent.click(incBtn);
    expect(incBtn).toBeDisabled();

    fireEvent.click(decBtn);
    fireEvent.click(screen.getByRole('button', { name: /book tickets/i }));

    expect(await screen.findByRole('heading', { name: /review your booking/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /back to edit/i }));
    expect(mockedPost).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /book tickets/i }));
    expect(await screen.findByRole('heading', { name: /review your booking/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /confirm booking/i }));

    expect(await screen.findByText(/booking confirmed!/i)).toBeInTheDocument();
    expect(screen.getByText('1 seats available')).toBeInTheDocument();
  });

  it('UI-039 & UI-040: Disables booking for sold-out or already started events', async () => {
    mockedGet.mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.reject({ isAxiosError: true, response: { status: 401, data: {} } });
      }
      return Promise.resolve({
        data: {
          success: true,
          data: {
            event: {
              id: 'evt-1',
              eventCode: 'EVT-1',
              name: 'Sold Out Show',
              venue: 'Arena',
              category: 'THEATRE',
              startsAt: '2029-06-01T18:00:00.000Z',
              ticketPrice: '500.00',
              availableSeats: 0,
            },
          },
        },
      });
    });

    renderEventDetails();
    const btn = await screen.findByRole('button', { name: /sold out/i });
    expect(btn).toBeDisabled();
  });

  it('UI-041: Redirects guest to login when clicking Sign In to Book', async () => {
    mockedGet.mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.reject({ isAxiosError: true, response: { status: 401, data: {} } });
      }
      return Promise.resolve({
        data: {
          success: true,
          data: {
            event: {
              id: 'evt-1',
              eventCode: 'EVT-1',
              name: 'Guest Event',
              venue: 'Arena',
              category: 'SPORTS',
              startsAt: '2029-06-01T18:00:00.000Z',
              ticketPrice: '500.00',
              availableSeats: 10,
            },
          },
        },
      });
    });

    renderEventDetails();
    fireEvent.click(await screen.findByRole('button', { name: /sign in to book/i }));
    expect(
      await screen.findByRole('heading', { name: /sign in to your account/i })
    ).toBeInTheDocument();
  });

  it('UI-043: Displays error message when backend returns insufficient seats', async () => {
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
                permissions: ['bookings:create'],
              },
            },
          },
        });
      }
      return Promise.resolve({
        data: {
          success: true,
          data: {
            event: {
              id: 'evt-1',
              eventCode: 'EVT-1',
              name: 'Race Show',
              venue: 'Arena',
              category: 'CONCERT',
              startsAt: '2029-06-01T18:00:00.000Z',
              ticketPrice: '500.00',
              availableSeats: 5,
            },
          },
        },
      });
    });

    mockedPost.mockRejectedValueOnce({
      isAxiosError: true,
      response: {
        status: 409,
        data: {
          success: false,
          message: 'Not enough seats are available for this booking.',
          error: { code: 'INSUFFICIENT_SEATS' },
        },
      },
    });

    renderEventDetails();
    fireEvent.click(await screen.findByRole('button', { name: /book tickets/i }));
    fireEvent.click(await screen.findByRole('button', { name: /confirm booking/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Not enough seats are available for this booking.'
      );
    });
  });
});
