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
      patch: vi.fn(),
    },
  };
});

const mockedGet = vi.mocked(apiClient.get);
const mockedPost = vi.mocked(apiClient.post);
const mockedPatch = vi.mocked(apiClient.patch);

function renderAppAt(initialPath: string) {
  return render(
    <ToastProvider>
      <AuthProvider>
        <MemoryRouter initialEntries={[initialPath]}>
          <AppRoutes />
        </MemoryRouter>
      </AuthProvider>
    </ToastProvider>
  );
}

describe('Authentication & Routing Tests (UI-008..UI-022)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedGet.mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.reject({ isAxiosError: true, response: { status: 401, data: {} } });
      }
      return Promise.resolve({
        data: { success: true, data: [], meta: { page: 1, limit: 9, total: 0, totalPages: 0 } },
      });
    });
  });

  it('UI-008..UI-010 & UI-016: Registration validates required fields, email, password mismatch, and exposes no role selector', async () => {
    renderAppAt('/register');

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /create a customer account/i })
      ).toBeInTheDocument();
    });

    expect(screen.queryByLabelText(/role/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /create account/i }));
    expect(await screen.findByText(/full name is required/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/full name/i), { target: { value: 'Jane Doe' } });
    fireEvent.change(screen.getByLabelText(/email address/i), { target: { value: 'bad-email' } });
    fireEvent.change(screen.getByLabelText(/^password$/i), {
      target: { value: 'StrongPassword123' },
    });
    fireEvent.change(screen.getByLabelText(/confirm password/i), {
      target: { value: 'Mismatch123' },
    });

    fireEvent.click(screen.getByRole('button', { name: /create account/i }));
    expect(await screen.findByText(/please enter a valid email address/i)).toBeInTheDocument();
    expect(await screen.findByText(/passwords do not match/i)).toBeInTheDocument();
  });

  it('UI-011..UI-013: Login validates fields, handles invalid credentials, and updates auth state on success', async () => {
    mockedPost.mockRejectedValueOnce({
      isAxiosError: true,
      response: {
        status: 401,
        data: {
          success: false,
          message: 'Invalid email or password',
          error: { code: 'UNAUTHORIZED' },
        },
      },
    });

    renderAppAt('/login');

    fireEvent.click(await screen.findByRole('button', { name: /sign in/i }));
    expect(await screen.findByText(/please enter a valid email address/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: 'jane@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/password/i), { target: { value: 'Wrong123' } });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByText(/invalid email or password/i)).toBeInTheDocument();

    mockedPost.mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          user: {
            id: 'u-1',
            name: 'Jane Doe',
            email: 'jane@example.com',
            role: 'CUSTOMER',
            permissions: ['events:read', 'bookings:read_own', 'bookings:create'],
          },
        },
      },
    });

    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));
    await waitFor(() => {
      expect(screen.getByText('Jane Doe')).toBeInTheDocument();
    });
  });

  it('UI-014, UI-015, UI-019: Initializes session via /api/auth/me, accesses My Bookings, and logs out', async () => {
    mockedGet.mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({
          data: {
            success: true,
            data: {
              user: {
                id: 'u-1',
                name: 'Jane Doe',
                email: 'jane@example.com',
                role: 'CUSTOMER',
                permissions: ['events:read', 'bookings:read_own'],
              },
            },
          },
        });
      }
      return Promise.resolve({
        data: { success: true, data: [], meta: { page: 1, limit: 10, total: 0, totalPages: 0 } },
      });
    });
    mockedPost.mockResolvedValueOnce({ data: { success: true } });

    renderAppAt('/my-bookings');

    expect(await screen.findByRole('heading', { name: /my bookings/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /open profile menu/i }));
    fireEvent.click(screen.getByRole('menuitem', { name: /logout/i }));
    expect(await screen.findByText(/are you sure you want to log out/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /confirm logout/i }));

    await waitFor(() => {
      expect(mockedPost).toHaveBeenCalledWith('/auth/logout');
    });
  });

  it('UI-017, UI-018, UI-020..UI-022: Protects My Bookings, renders 403 and 404 pages', async () => {
    renderAppAt('/my-bookings');
    expect(
      await screen.findByRole('heading', { name: /sign in to your account/i })
    ).toBeInTheDocument();

    renderAppAt('/403');
    expect(await screen.findByRole('heading', { name: /access denied/i })).toBeInTheDocument();

    renderAppAt('/some-nonexistent-page');
    expect(await screen.findByRole('heading', { name: /page not found/i })).toBeInTheDocument();
  });

  it('Navigates to Profile page from profile icon and updates user details via PATCH /api/auth/me', async () => {
    mockedGet.mockResolvedValue({
      data: {
        success: true,
        data: {
          user: {
            id: 'user-1',
            name: 'Jane Customer',
            email: 'jane@example.com',
            role: 'CUSTOMER',
            permissions: ['events:read', 'bookings:read_own'],
          },
        },
      },
    });

    mockedPatch.mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          user: {
            id: 'user-1',
            name: 'Jane Updated',
            email: 'jane.updated@example.com',
            role: 'CUSTOMER',
            permissions: ['events:read', 'bookings:read_own'],
          },
        },
      },
    });

    renderAppAt('/events');

    const profileMenuBtn = await screen.findByRole('button', { name: /open profile menu/i });
    fireEvent.click(profileMenuBtn);
    expect(screen.getByText('CUSTOMER')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('menuitem', { name: /my profile/i }));

    expect(await screen.findByRole('heading', { name: /my profile/i })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/full name/i), { target: { value: 'Jane Updated' } });
    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: 'jane.updated@example.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: /save changes/i }));

    await waitFor(() => {
      expect(mockedPatch).toHaveBeenCalledWith('/auth/me', {
        name: 'Jane Updated',
        email: 'jane.updated@example.com',
      });
    });

    expect(await screen.findByText('Jane Updated')).toBeInTheDocument();
  });
});
