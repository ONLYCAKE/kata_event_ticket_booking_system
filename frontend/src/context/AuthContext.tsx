import { ReactNode, useCallback, useEffect, useState } from 'react';
import { apiClient, extractApiError } from '../services/api-client';
import { ApiSuccessResponse, AuthUser } from '../types/api.types';
import { AuthContext, LoginCredentials, RegisterPayload } from './auth-context';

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
