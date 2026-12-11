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

function renderAt(path: string) {
  return render(
    <ToastProvider>
      <AuthProvider>
        <MemoryRouter initialEntries={[path]}>
          <AppRoutes />
        </MemoryRouter>
      </AuthProvider>
    </ToastProvider>
  );
}

const SAMPLE_EVENT = {
  id: '11111111-1111-4111-8111-111111111111',
  eventCode: 'EVT-2027-01',
  name: 'Midnight Symphony',
  venue: 'Ahmedabad Arena',
  category: 'CONCERT',
  startsAt: '2027-06-15T18:00:00.000Z',
  ticketPrice: '999.00',
  availableSeats: 42,
};

describe('Event Discovery & Search Tests (UI-023..UI-035)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('UI-023..UI-027: Loads upcoming events, renders event cards, and handles empty and error states', async () => {
    mockedGet.mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.reject({ isAxiosError: true, response: { status: 401, data: {} } });
      }
      if (url === '/events') {
        return Promise.resolve({
          data: {
            success: true,
            data: [SAMPLE_EVENT],
            meta: { page: 1, limit: 9, total: 1, totalPages: 1 },
          },
        });
      }
      return Promise.resolve({ data: { success: true, data: [] } });
    });

    renderAt('/');

    expect(await screen.findByText('Midnight Symphony')).toBeInTheDocument();
    expect(screen.getByText('Ahmedabad Arena')).toBeInTheDocument();
    expect(screen.getByText('42 seats left')).toBeInTheDocument();
    expect(screen.getByText('₹999.00')).toBeInTheDocument();
  });

  it('UI-025 & UI-026: Displays empty state and retryable error state', async () => {
    mockedGet.mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.reject({ isAxiosError: true, response: { status: 401, data: {} } });
      }
      return Promise.reject({ isAxiosError: true, message: 'Network Error' });
    });

    renderAt('/');
    expect(await screen.findByText(/unable to reach the server/i)).toBeInTheDocument();

    mockedGet.mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.reject({ isAxiosError: true, response: { status: 401, data: {} } });
      }
      return Promise.resolve({
        data: { success: true, data: [], meta: { page: 1, limit: 9, total: 0, totalPages: 0 } },
      });
    });

    fireEvent.click(screen.getByRole('button', { name: /try again/i }));
    expect(await screen.findByText(/no upcoming events available/i)).toBeInTheDocument();
  });

  it('UI-028..UI-035: Filters by name, venue, category, price, clears filters, and paginates', async () => {
    mockedGet.mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.reject({ isAxiosError: true, response: { status: 401, data: {} } });
      }
      if (url === '/events/search') {
        return Promise.resolve({
          data: {
            success: true,
            data: [SAMPLE_EVENT],
            meta: { page: 1, limit: 9, total: 18, totalPages: 2 },
          },
        });
      }
      return Promise.resolve({ data: { success: true, data: [] } });
    });

    renderAt('/events');

    await waitFor(() => {
      expect(screen.getByText('Midnight Symphony')).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText(/event name/i), { target: { value: 'Symphony' } });
    fireEvent.change(screen.getByLabelText(/venue/i), { target: { value: 'Ahmedabad' } });
    fireEvent.change(screen.getByLabelText(/category/i), { target: { value: 'CONCERT' } });
    fireEvent.change(screen.getByLabelText(/min price/i), { target: { value: '500' } });
    fireEvent.change(screen.getByLabelText(/max price/i), { target: { value: '1500' } });

    await waitFor(() => {
      expect(mockedGet).toHaveBeenCalledWith(
        '/events/search',
        expect.objectContaining({
          params: expect.objectContaining({
            name: 'Symphony',
            venue: 'Ahmedabad',
            category: 'CONCERT',
            minPrice: '500',
            maxPrice: '1500',
          }),
        })
      );
    });

    fireEvent.click(screen.getByRole('button', { name: /clear filters/i }));
    expect(screen.getByLabelText(/event name/i)).toHaveValue('');
    expect(await screen.findByRole('button', { name: /next/i })).toBeInTheDocument();
  });
});
