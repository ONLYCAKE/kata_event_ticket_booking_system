import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../src/context/AuthContext';
import { ToastProvider } from '../src/context/ToastContext';
import { AppRoutes } from '../src/routes/AppRoutes';
import { apiClient } from '../src/services/api-client';

const mockStart = vi.fn();
const mockStop = vi.fn();
const mockClear = vi.fn();

vi.mock('html5-qrcode', () => ({
  Html5Qrcode: vi.fn().mockImplementation(() => ({
    start: mockStart,
    stop: mockStop,
    clear: mockClear,
    isScanning: false,
  })),
}));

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

const ADMIN_USER = {
  id: 'admin-1',
  name: 'Scanner Admin',
  email: 'admin@example.com',
  role: 'ADMIN',
  permissions: ['events:read', 'events:create', 'tickets:verify', 'tickets:check_in'],
};

const CUSTOMER_USER = {
  id: 'cust-1',
  name: 'Customer',
  email: 'cust@example.com',
  role: 'CUSTOMER',
  permissions: ['events:read', 'tickets:read_own'],
};

function renderScanner() {
  return render(
    <ToastProvider>
      <AuthProvider>
        <MemoryRouter initialEntries={['/admin/ticket-scanner']}>
          <AppRoutes />
        </MemoryRouter>
      </AuthProvider>
    </ToastProvider>
  );
}

describe('Phase 13 — Admin Ticket Scanner UI Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('SCAN-UI-001: Blocks unauthorized customer from /admin/ticket-scanner with 403', async () => {
    mockedGet.mockResolvedValue({ data: { success: true, data: { user: CUSTOMER_USER } } });

    renderScanner();
    expect(await screen.findByRole('heading', { name: /access denied/i })).toBeInTheDocument();
  });

  it('SCAN-UI-002..005: Does not request camera on mount, verifies manual token, checks in VALID ticket, and resets on Scan Next', async () => {
    mockedGet.mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({ data: { success: true, data: { user: ADMIN_USER } } });
      }
      if (url === '/events') {
        return Promise.resolve({
          data: {
            success: true,
            data: [
              {
                id: 'evt-1',
                eventCode: 'CONCERT-2026-0001',
                name: 'Emerald Gala',
                venue: 'Main Arena',
                category: 'CONCERT',
                startsAt: '2029-06-15T18:00:00.000Z',
                ticketPrice: '500.00',
                availableSeats: 10,
              },
            ],
            meta: { page: 1, limit: 50, total: 1, totalPages: 1 },
          },
        });
      }
      return Promise.resolve({ data: { success: true, data: {} } });
    });

    mockedPost
      .mockResolvedValueOnce({
        data: {
          success: true,
          data: {
            outcome: 'VALID',
            message: 'Ticket is valid for check-in.',
            ticket: { id: 'tkt-1', ticketNumber: 'TKT-1234', status: 'ISSUED', checkedInAt: null },
            event: {
              id: 'evt-1',
              eventCode: 'CONCERT-2026-0001',
              name: 'Emerald Gala',
              startsAt: '2029-06-15T18:00:00.000Z',
              checkInOpensAt: '2029-06-15T16:00:00.000Z',
              checkInClosesAt: '2029-06-15T18:00:00.000Z',
            },
          },
        },
      })
      .mockResolvedValueOnce({
        data: {
          success: true,
          data: {
            outcome: 'SUCCESS',
            message: 'Ticket checked in successfully.',
            ticket: {
              id: 'tkt-1',
              ticketNumber: 'TKT-1234',
              status: 'USED',
              checkedInAt: '2029-06-15T17:00:00.000Z',
            },
            event: {
              id: 'evt-1',
              eventCode: 'CONCERT-2026-0001',
              name: 'Emerald Gala',
            },
          },
        },
      });

    renderScanner();

    expect(await screen.findByRole('heading', { name: /ticket scanner/i })).toBeInTheDocument();
    expect(mockStart).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText(/manual qr token/i), {
      target: { value: 'opaque-token-123' },
    });
    fireEvent.click(screen.getByRole('button', { name: /verify ticket/i }));

    expect(await screen.findByText('VALID')).toBeInTheDocument();
    const checkInBtn = screen.getByRole('button', { name: /^check in$/i });
    fireEvent.click(checkInBtn);

    expect(await screen.findByText(/check-in successful/i)).toBeInTheDocument();
    expect(screen.getByText('TKT-1234')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /scan next/i }));
    await waitFor(() => {
      expect(screen.queryByText(/check-in successful/i)).not.toBeInTheDocument();
    });
  }, 15000);
});
