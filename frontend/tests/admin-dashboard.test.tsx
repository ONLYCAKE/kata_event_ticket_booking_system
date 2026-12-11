import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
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
      put: vi.fn(),
      delete: vi.fn(),
    },
  };
});

const mockedGet = vi.mocked(apiClient.get);
const mockedPost = vi.mocked(apiClient.post);
const mockedPut = vi.mocked(apiClient.put);
const mockedDelete = vi.mocked(apiClient.delete);

const ADMIN_USER = {
  id: 'admin-1',
  name: 'System Admin',
  email: 'admin@example.com',
  role: 'ADMIN',
  permissions: [
    'events:read',
    'events:search',
    'events:create',
    'events:update',
    'events:delete',
    'events:add_seats',
  ],
};

const CUSTOMER_USER = {
  id: 'cust-1',
  name: 'Regular Customer',
  email: 'cust@example.com',
  role: 'CUSTOMER',
  permissions: ['events:read', 'events:search', 'bookings:create', 'bookings:read_own'],
};

const SAMPLE_EVENT = {
  id: 'evt-1',
  eventCode: 'CONCERT-2027-01',
  name: 'Admin Rock Fest',
  venue: 'Ahmedabad Arena',
  category: 'CONCERT',
  startsAt: '2027-08-15T18:30:00.000Z',
  ticketPrice: '1200.00',
  availableSeats: 100,
};

function renderAdminAt(path: string) {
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

describe('Admin Dashboard & Event Management Tests (ADM-001..ADM-034)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('ADM-001 & ADM-002 & ADM-031: Authorized Admin accesses /admin while Customer is redirected to /403', async () => {
    mockedGet.mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({ data: { success: true, data: { user: CUSTOMER_USER } } });
      }
      return Promise.resolve({
        data: { success: true, data: [], meta: { page: 1, limit: 5, total: 0, totalPages: 0 } },
      });
    });

    renderAdminAt('/admin');
    expect(await screen.findByRole('heading', { name: /access denied/i })).toBeInTheDocument();

    mockedGet.mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({ data: { success: true, data: { user: ADMIN_USER } } });
      }
      return Promise.resolve({
        data: {
          success: true,
          data: [SAMPLE_EVENT],
          meta: { page: 1, limit: 5, total: 1, totalPages: 1 },
        },
      });
    });

    renderAdminAt('/admin');
    expect(await screen.findByRole('heading', { name: /admin dashboard/i })).toBeInTheDocument();
    expect(await screen.findByText('Admin Rock Fest')).toBeInTheDocument();
  });

  it('ADM-003..ADM-011: Admin Events loads, searches, filters, and hides unauthorized actions', async () => {
    const readOnlyEditor = {
      ...ADMIN_USER,
      permissions: ['events:read', 'events:update'],
    };

    mockedGet.mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({ data: { success: true, data: { user: readOnlyEditor } } });
      }
      if (url === '/events/search') {
        return Promise.resolve({
          data: {
            success: true,
            data: [SAMPLE_EVENT],
            meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
          },
        });
      }
      return Promise.resolve({ data: { success: true, data: [] } });
    });

    renderAdminAt('/admin/events');

    expect(await screen.findByRole('heading', { name: /manage events/i })).toBeInTheDocument();
    expect((await screen.findAllByText('Admin Rock Fest')).length).toBeGreaterThan(0);

    expect(screen.queryByRole('button', { name: /delete/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /create event/i })).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/search events/i), { target: { value: 'Rock' } });
    await waitFor(() => {
      expect(mockedGet).toHaveBeenCalledWith(
        '/events/search',
        expect.objectContaining({
          params: expect.objectContaining({ name: 'Rock' }),
        })
      );
    });
  });

  it('ADM-012..ADM-017: Create Event validates fields, submits valid payload, and displays API errors', async () => {
    mockedGet.mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({ data: { success: true, data: { user: ADMIN_USER } } });
      }
      return Promise.resolve({
        data: { success: true, data: [], meta: { page: 1, limit: 10, total: 0, totalPages: 0 } },
      });
    });

    mockedPost.mockRejectedValueOnce({
      isAxiosError: true,
      response: {
        status: 409,
        data: {
          success: false,
          message: 'An event with this event code already exists.',
          error: { code: 'EVENT_CODE_ALREADY_EXISTS' },
        },
      },
    });

    renderAdminAt('/admin/events');

    expect(await screen.findByRole('heading', { name: /manage events/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /create event/i }));
    const dialog = await screen.findByRole('dialog');
    const currentYear = new Date().getUTCFullYear();
    const codeInput = within(dialog).getByLabelText(/event code/i) as HTMLInputElement;
    expect(codeInput).toHaveAttribute('readonly');
    expect(codeInput.value).toBe(`CONCERT-${currentYear}-0001`);

    fireEvent.click(within(dialog).getByRole('button', { name: /^create event$/i }));
    expect(await within(dialog).findByText(/event name is required/i)).toBeInTheDocument();

    fireEvent.change(within(dialog).getByLabelText(/event name/i), {
      target: { value: 'Jazz Night' },
    });
    fireEvent.change(within(dialog).getByLabelText(/venue/i), { target: { value: 'Main Hall' } });
    fireEvent.change(within(dialog).getByLabelText(/event date/i), {
      target: { value: '2027-09-10' },
    });
    fireEvent.change(within(dialog).getByLabelText(/event time/i), { target: { value: '19:30' } });
    fireEvent.change(within(dialog).getByLabelText(/ticket price/i), {
      target: { value: '850.00' },
    });
    fireEvent.change(within(dialog).getByLabelText(/available seats/i), {
      target: { value: '200' },
    });

    fireEvent.click(within(dialog).getByRole('button', { name: /^create event$/i }));
    expect(
      await within(dialog).findByText(/an event with this event code already exists/i)
    ).toBeInTheDocument();

    mockedPost.mockResolvedValueOnce({
      data: { success: true, data: { event: SAMPLE_EVENT } },
    });

    fireEvent.click(within(dialog).getByRole('button', { name: /^create event$/i }));
    await waitFor(() => {
      expect(mockedPost).toHaveBeenCalledWith(
        '/events',
        expect.objectContaining({
          eventCode: `CONCERT-${currentYear}-0001`,
          name: 'Jazz Night',
          availableSeats: 200,
        })
      );
    });
  });

  it('ADM-018..ADM-021: Edit Event loads existing values, populates form, and submits PUT update', async () => {
    mockedGet.mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({ data: { success: true, data: { user: ADMIN_USER } } });
      }
      if (url === '/events/evt-1') {
        return Promise.resolve({ data: { success: true, data: { event: SAMPLE_EVENT } } });
      }
      return Promise.resolve({
        data: { success: true, data: [], meta: { page: 1, limit: 10, total: 0, totalPages: 0 } },
      });
    });

    mockedPut.mockResolvedValueOnce({
      data: { success: true, data: { event: { ...SAMPLE_EVENT, name: 'Updated Rock Fest' } } },
    });

    renderAdminAt('/admin/events/evt-1/edit');

    expect(await screen.findByDisplayValue('Admin Rock Fest')).toBeInTheDocument();
    expect(screen.getByLabelText(/available seats/i)).toBeDisabled();

    fireEvent.change(screen.getByLabelText(/event name/i), {
      target: { value: 'Updated Rock Fest' },
    });
    fireEvent.click(screen.getByRole('button', { name: /save changes/i }));

    await waitFor(() => {
      expect(mockedPut).toHaveBeenCalledWith(
        '/events/evt-1',
        expect.objectContaining({ name: 'Updated Rock Fest' })
      );
    });
  });

  it('ADM-022..ADM-030: Delete confirmation & Add Seats validation and atomic API update', async () => {
    let seats = 100;
    mockedGet.mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({ data: { success: true, data: { user: ADMIN_USER } } });
      }
      return Promise.resolve({
        data: {
          success: true,
          data: [{ ...SAMPLE_EVENT, availableSeats: seats }],
          meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
        },
      });
    });

    mockedPost.mockImplementation((url) => {
      if (url === '/events/evt-1/add-seats') {
        seats = 150;
        return Promise.resolve({
          data: {
            success: true,
            data: { event: { id: 'evt-1', name: 'Admin Rock Fest', availableSeats: 150 } },
          },
        });
      }
      return Promise.resolve({ data: { success: true } });
    });

    mockedDelete.mockRejectedValueOnce({
      isAxiosError: true,
      response: {
        status: 409,
        data: {
          success: false,
          message: 'This event cannot be deleted because booking records exist.',
          error: { code: 'EVENT_HAS_BOOKINGS' },
        },
      },
    });

    renderAdminAt('/admin/events');

    const addSeatsBtn = await screen.findByRole('button', {
      name: /add seats to admin rock fest/i,
    });
    fireEvent.click(addSeatsBtn);

    const dialog = await screen.findByRole('dialog');
    const seatsInput = within(dialog).getByLabelText(/additional seats/i);
    fireEvent.change(seatsInput, { target: { value: '0' } });
    fireEvent.click(within(dialog).getByRole('button', { name: /^add seats$/i }));
    expect(await within(dialog).findByText(/must add at least 1 seat/i)).toBeInTheDocument();

    fireEvent.change(seatsInput, { target: { value: '2.5' } });
    fireEvent.click(within(dialog).getByRole('button', { name: /^add seats$/i }));
    expect(await within(dialog).findByText(/whole number/i)).toBeInTheDocument();

    fireEvent.change(seatsInput, { target: { value: '50' } });
    fireEvent.click(within(dialog).getByRole('button', { name: /^add seats$/i }));

    await waitFor(() => {
      expect(mockedPost).toHaveBeenCalledWith('/events/evt-1/add-seats', { seats: 50 });
    });

    const deleteBtn = await screen.findByRole('button', { name: /delete admin rock fest/i });
    fireEvent.click(deleteBtn);
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /confirm delete/i }));
    expect(
      await screen.findByText(/this event cannot be deleted because booking records exist/i)
    ).toBeInTheDocument();
  });

  it('Auto-generates sequential read-only Event code per Category in Create Event', async () => {
    const currentYear = new Date().getUTCFullYear();
    mockedGet.mockImplementation((url, config) => {
      if (url === '/auth/me') {
        return Promise.resolve({ data: { success: true, data: { user: ADMIN_USER } } });
      }
      if (
        url === '/events/search' &&
        (config?.params as { category?: string } | undefined)?.category === 'CONCERT'
      ) {
        return Promise.resolve({
          data: {
            success: true,
            data: [{ ...SAMPLE_EVENT, eventCode: `CONCERT-${currentYear}-0001` }],
            meta: { page: 1, limit: 100, total: 1, totalPages: 1 },
          },
        });
      }
      return Promise.resolve({
        data: { success: true, data: [], meta: { page: 1, limit: 100, total: 0, totalPages: 0 } },
      });
    });

    renderAdminAt('/admin/events');

    expect(await screen.findByRole('heading', { name: /manage events/i })).toBeInTheDocument();

    const collapseBtn = screen.getByRole('button', { name: /collapse sidebar/i });
    fireEvent.click(collapseBtn);
    expect(screen.getByRole('button', { name: /expand sidebar/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /create event/i }));
    const dialog = await screen.findByRole('dialog');

    const codeInput = within(dialog).getByLabelText(/event code/i) as HTMLInputElement;
    expect(codeInput).toHaveAttribute('readonly');
    await waitFor(() => {
      expect(codeInput.value).toBe(`CONCERT-${currentYear}-0002`);
    });

    fireEvent.change(within(dialog).getByLabelText(/category/i), { target: { value: 'THEATRE' } });
    await waitFor(() => {
      expect(codeInput.value).toBe(`THEATRE-${currentYear}-0001`);
    });

    const priceInput = within(dialog).getByLabelText(/ticket price/i) as HTMLInputElement;
    fireEvent.change(priceInput, { target: { value: 'abc1250.55xyz' } });
    expect(priceInput.value).toBe('1250.55');

    const countryButton = within(dialog).getByLabelText(/country/i);
    const stateButton = within(dialog).getByLabelText(/state/i);
    const cityButton = within(dialog).getByLabelText(/city/i);
    expect(stateButton).toBeDisabled();
    expect(cityButton).toBeDisabled();

    fireEvent.click(countryButton);
    const listbox = within(dialog).getByRole('listbox', { name: /country/i });
    expect(within(listbox).getAllByRole('option')).toHaveLength(10);

    fireEvent.change(within(dialog).getByLabelText(/search country/i), {
      target: { value: 'India' },
    });
    fireEvent.click(within(listbox).getByRole('option', { name: 'India' }));
    expect(stateButton).not.toBeDisabled();

    fireEvent.click(stateButton);
    const stateListbox = within(dialog).getByRole('listbox', { name: /state/i });
    fireEvent.change(within(dialog).getByLabelText(/search state/i), {
      target: { value: 'Gujarat' },
    });
    fireEvent.click(within(stateListbox).getByRole('option', { name: 'Gujarat' }));
    expect(cityButton).not.toBeDisabled();
  });
});
