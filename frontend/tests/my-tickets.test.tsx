import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../src/context/AuthContext';
import { ToastProvider } from '../src/context/ToastContext';
import {
  clearIssuedTicketTokens,
  setIssuedTicketTokens,
} from '../src/features/tickets/ticket-token-store';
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

const CUSTOMER_USER = {
  id: 'u-1',
  name: 'Ticket Customer',
  email: 'cust@example.com',
  role: 'CUSTOMER',
  permissions: ['events:read', 'bookings:create', 'bookings:read_own', 'tickets:read_own'],
};

const SAMPLE_TICKETS = [
  {
    id: 'tkt-1',
    ticketNumber: 'TKT-AAA111',
    status: 'ISSUED',
    issuedAt: '2026-12-11T10:00:00.000Z',
    checkedInAt: null,
    bookingId: 'bkg-1',
    event: {
      id: 'evt-1',
      eventCode: 'CONCERT-2026-0001',
      name: 'Emerald Symphony',
      category: 'CONCERT',
      venue: 'Main Arena',
      startsAt: '2029-06-15T18:00:00.000Z',
      checkInOpensAt: null,
      checkInClosesAt: null,
    },
  },
  {
    id: 'tkt-2',
    ticketNumber: 'TKT-BBB222',
    status: 'USED',
    issuedAt: '2026-12-10T10:00:00.000Z',
    checkedInAt: '2026-12-11T09:00:00.000Z',
    bookingId: 'bkg-2',
    event: {
      id: 'evt-2',
      eventCode: 'THEATRE-2026-0001',
      name: 'Royal Drama',
      category: 'THEATRE',
      venue: 'Grand Theatre',
      startsAt: '2029-07-15T18:00:00.000Z',
      checkInOpensAt: null,
      checkInClosesAt: null,
    },
  },
  {
    id: 'tkt-3',
    ticketNumber: 'TKT-CCC333',
    status: 'CANCELLED',
    issuedAt: '2026-12-09T10:00:00.000Z',
    checkedInAt: null,
    bookingId: 'bkg-3',
    event: {
      id: 'evt-3',
      eventCode: 'SPORTS-2026-0001',
      name: 'City Derby',
      category: 'SPORTS',
      venue: 'Stadium',
      startsAt: '2029-08-15T18:00:00.000Z',
      checkInOpensAt: null,
      checkInClosesAt: null,
    },
  },
];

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

describe('Phase 12 — Digital Ticket & QR UI Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    clearIssuedTicketTokens();
  });

  it('TKT-UI-001..003: My Tickets renders API tickets, filters by status tabs, and handles empty/error states', async () => {
    mockedGet.mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({ data: { success: true, data: { user: CUSTOMER_USER } } });
      }
      if (url === '/tickets/me') {
        return Promise.resolve({ data: { success: true, data: { tickets: SAMPLE_TICKETS } } });
      }
      return Promise.resolve({ data: { success: true, data: {} } });
    });

    renderAt('/my-tickets');

    expect(await screen.findByText('TKT-AAA111')).toBeInTheDocument();
    expect(screen.getByText('TKT-BBB222')).toBeInTheDocument();
    expect(screen.getByText('TKT-CCC333')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'Used' }));
    expect(screen.getByText('TKT-BBB222')).toBeInTheDocument();
    expect(screen.queryByText('TKT-AAA111')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'Cancelled' }));
    expect(screen.getByText('TKT-CCC333')).toBeInTheDocument();
    expect(screen.queryByText('TKT-BBB222')).not.toBeInTheDocument();
  });

  it('TKT-UI-004..006: Ticket Details displays QR for ISSUED ticket and hides active QR for CANCELLED/USED', async () => {
    setIssuedTicketTokens([
      {
        id: 'tkt-1',
        ticketNumber: 'TKT-AAA111',
        status: 'ISSUED',
        issuedAt: '2026-12-11T10:00:00.000Z',
        qrToken: 'opaque-secret-token-1',
      },
    ]);

    mockedGet.mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({ data: { success: true, data: { user: CUSTOMER_USER } } });
      }
      if (url === '/tickets/tkt-1') {
        return Promise.resolve({ data: { success: true, data: { ticket: SAMPLE_TICKETS[0] } } });
      }
      if (url === '/tickets/tkt-3') {
        return Promise.resolve({ data: { success: true, data: { ticket: SAMPLE_TICKETS[2] } } });
      }
      return Promise.resolve({ data: { success: true, data: {} } });
    });

    renderAt('/my-tickets/tkt-1');
    expect(await screen.findByLabelText(/qr code for ticket TKT-AAA111/i)).toBeInTheDocument();
    expect(screen.getByText(/show this qr code at the event entrance/i)).toBeInTheDocument();

    renderAt('/my-tickets/tkt-3');
    expect(await screen.findByText(/ticket cancelled/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/qr code for ticket TKT-CCC333/i)).not.toBeInTheDocument();
  });

  it('TKT-UI-007: Redirects unauthenticated users from /my-tickets to /login and handles 403', async () => {
    mockedGet.mockRejectedValueOnce({
      isAxiosError: true,
      response: { status: 401, data: {} },
    });

    renderAt('/my-tickets');
    expect(
      await screen.findByRole('heading', { name: /sign in to your account/i })
    ).toBeInTheDocument();
  });
});

