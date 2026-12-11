import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { apiClient, extractApiError } from '../services/api-client';
import { ApiSuccessResponse, AuthUser } from '../types/api.types';

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  sessionError: string | null;
  login: (credentials: LoginCredentials) => Promise<AuthUser>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  hasPermission: (permission: string) => boolean;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [sessionError, setSessionError] = useState<string | null>(null);

  const refreshUser = useCallback(async () => {
    setIsLoading(true);
    setSessionError(null);
    try {
      const response = await apiClient.get<ApiSuccessResponse<{ user: AuthUser }>>('/auth/me');
      setUser(response.data.data.user);
    } catch (err) {
      const parsed = extractApiError(err);
      if (parsed.status === 401) {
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

  const login = useCallback(async (credentials: LoginCredentials): Promise<AuthUser> => {
    const response = await apiClient.post<ApiSuccessResponse<{ user: AuthUser }>>(
      '/auth/login',
      credentials
    );
    const loggedInUser = response.data.data.user;
    setUser(loggedInUser);
    setSessionError(null);
    return loggedInUser;
  }, []);

  const register = useCallback(async (payload: RegisterPayload): Promise<void> => {
    await apiClient.post('/auth/register', payload);
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    try {
      await apiClient.post('/auth/logout');
    } finally {
      setUser(null);
    }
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
        hasPermission,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
