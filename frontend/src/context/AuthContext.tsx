import { ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { clearIssuedTicketTokens } from '../features/tickets/ticket-token-store';
import { apiClient, extractApiError, setCsrfToken } from '../services/api-client';
import { ApiSuccessResponse, AuthUser } from '../types/api.types';
import {
  AuthContext,
  LoginCredentials,
  RegisterPayload,
  UpdateProfilePayload,
} from './auth-context';

const AUTH_CHANNEL_NAME = 'eventpulse_auth_sync';

function getAuthWebSocketUrl(): string {
  const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
  const origin = apiBase.replace(/\/api\/?$/, '');
  return `${origin.replace(/^http/i, 'ws')}/ws`;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const channelRef = useRef<BroadcastChannel | null>(null);

  const refreshUser = useCallback(async () => {
    setIsLoading(true);
    setSessionError(null);
    try {
      const response = await apiClient.get<
        ApiSuccessResponse<{ user: AuthUser; csrfToken?: string | null }>
      >('/auth/me');
      setCsrfToken(response.data.data.csrfToken ?? null);
      setUser(response.data.data.user);
    } catch (err) {
      const parsed = extractApiError(err);
      if (parsed.status === 401) {
        setCsrfToken(null);
      setUser(null);
      } else {
        setSessionError(parsed.message);
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  // Same-browser tab synchronization via BroadcastChannel
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const channel = new BroadcastChannel(AUTH_CHANNEL_NAME);
    channelRef.current = channel;

    channel.onmessage = (event: MessageEvent<{ type?: string }>) => {
      if (event.data?.type === 'AUTH_LOGOUT') {
        clearIssuedTicketTokens();
        setCsrfToken(null);
      setUser(null);
        setSessionError(null);
      } else if (event.data?.type === 'AUTH_LOGIN' || event.data?.type === 'AUTH_UPDATED') {
        void refreshUser();
      }
    };

    return () => {
      channel.close();
      channelRef.current = null;
    };
  }, [refreshUser]);

  // Real-time WebSocket session synchronization across tabs & browser windows
  useEffect(() => {
    if (!user || typeof WebSocket === 'undefined' || import.meta.env.VITEST) {
      return;
    }

    let isDisposed = false;
    const ws = new WebSocket(getAuthWebSocketUrl());

    ws.onmessage = (event: MessageEvent<string>) => {
      if (isDisposed) return;
      try {
        const parsed = JSON.parse(event.data) as { type?: string };
        if (parsed.type === 'AUTH_LOGOUT') {
          clearIssuedTicketTokens();
          setCsrfToken(null);
      setUser(null);
          setSessionError(null);
        } else if (parsed.type === 'AUTH_UPDATED') {
          void refreshUser();
        }
      } catch {
        // Ignore malformed non-JSON messages
      }
    };

    return () => {
      isDisposed = true;
      if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
        ws.close();
      }
    };
  }, [user, refreshUser]);

  const login = useCallback(async (credentials: LoginCredentials): Promise<AuthUser> => {
    const response = await apiClient.post<
      ApiSuccessResponse<{ user: AuthUser; csrfToken?: string | null }>
    >('/auth/login', credentials);
    const loggedInUser = response.data.data.user;
    setCsrfToken(response.data.data.csrfToken ?? null);
    setUser(loggedInUser);
    setSessionError(null);
    channelRef.current?.postMessage({ type: 'AUTH_LOGIN' });
    return loggedInUser;
  }, []);

  const register = useCallback(async (payload: RegisterPayload): Promise<void> => {
    await apiClient.post('/auth/register', payload);
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    try {
      await apiClient.post('/auth/logout');
    } finally {
      clearIssuedTicketTokens();
      setCsrfToken(null);
      setUser(null);
      channelRef.current?.postMessage({ type: 'AUTH_LOGOUT' });
    }
  }, []);

  const updateProfile = useCallback(async (payload: UpdateProfilePayload): Promise<AuthUser> => {
    const response = await apiClient.patch<ApiSuccessResponse<{ user: AuthUser }>>(
      '/auth/me',
      payload
    );
    const updatedUser = response.data.data.user;
    setUser(updatedUser);
    channelRef.current?.postMessage({ type: 'AUTH_UPDATED' });
    return updatedUser;
  }, []);

  const hasPermission = useCallback(
    (permission: string) => Boolean(user?.permissions.includes(permission)),
    [user]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        sessionError,
        login,
        register,
        logout,
        refreshUser,
        updateProfile,
        hasPermission,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
