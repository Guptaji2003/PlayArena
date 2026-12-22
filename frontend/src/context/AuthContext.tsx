import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { fetchMeApi, loginApi, registerApi } from '../api/auth';
import {
  clearStoredToken,
  getStoredToken,
  setStoredToken,
  setUnauthorizedListener,
} from '../api/client';
import { Role, User } from '../types/models';

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  sessionExpired: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: {
    name: string;
    email: string;
    password: string;
    role: Extract<Role, 'PLAYER' | 'ORGANIZER'>;
  }) => Promise<User>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  setUser: React.Dispatch<React.SetStateAction<User | null>>;
  clearSessionExpired: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [sessionExpired, setSessionExpired] = useState(false);

  const handleSessionExpired = useCallback(() => {
    clearStoredToken();
    setUser(null);
    setSessionExpired(true);
  }, []);

  useEffect(() => {
    setUnauthorizedListener(handleSessionExpired);
    return () => setUnauthorizedListener(null);
  }, [handleSessionExpired]);

  const refreshUser = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setIsLoading(false);
      return;
    }

    try {
      const currentUser = await fetchMeApi();
      setUser(currentUser);
      setSessionExpired(false);
    } catch {
      clearStoredToken();
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const login = useCallback(async (email: string, password: string): Promise<User> => {
    const result = await loginApi({ email, password });
    setStoredToken(result.token);
    setUser(result.user);
    setSessionExpired(false);
    return result.user;
  }, []);

  const register = useCallback(
    async (payload: {
      name: string;
      email: string;
      password: string;
      role: Extract<Role, 'PLAYER' | 'ORGANIZER'>;
    }): Promise<User> => {
      const result = await registerApi(payload);
      setStoredToken(result.token);
      setUser(result.user);
      setSessionExpired(false);
      return result.user;
    },
    []
  );

  const logout = useCallback(() => {
    clearStoredToken();
    setUser(null);
    setSessionExpired(false);
  }, []);

  const clearSessionExpired = useCallback(() => {
    setSessionExpired(false);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        sessionExpired,
        login,
        register,
        logout,
        refreshUser,
        setUser,
        clearSessionExpired,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}

