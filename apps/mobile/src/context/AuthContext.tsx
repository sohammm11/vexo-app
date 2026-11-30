import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { apiClient, getStoredToken, setStoredToken, removeStoredToken } from '../lib/api';

export interface User {
  id: string;
  username: string;
  email: string;
  avatarUrl?: string;
  cluster: string;
  matchScore: number;
  bio?: string;
  savedListings?: string[];
  createdAt?: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  error: string | null;
  login: (token: string, user: User) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setTokenState] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCurrentUser = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const storedToken = await getStoredToken();
      if (!storedToken) {
        setUser(null);
        setTokenState(null);
        setIsLoading(false);
        return;
      }

      setTokenState(storedToken);
      const res = await apiClient<User>('/api/me');
      if (res.success && res.data) {
        setUser(res.data);
      } else {
        // Token might be invalid or expired
        await removeStoredToken();
        setUser(null);
        setTokenState(null);
        if (res.error) {
          setError(res.error);
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to fetch user';
      setError(msg);
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCurrentUser();
  }, []);

  const login = async (newToken: string, newUser: User) => {
    await setStoredToken(newToken);
    setTokenState(newToken);
    setUser(newUser);
    setError(null);
  };

  const logout = async () => {
    await removeStoredToken();
    setTokenState(null);
    setUser(null);
    setError(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        error,
        login,
        logout,
        refreshUser: fetchCurrentUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

