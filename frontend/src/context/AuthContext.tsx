import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import axios from 'axios';
import { authService } from '../services/authService';
import type { UserProfile } from '../types';

interface AuthContextValue {
  user: UserProfile | null;
  token: string | null;
  isLoading: boolean;
  isAdmin: boolean;
  isActiveMember: boolean;
  loginSuccess: (token: string, user: UserProfile) => void;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('rs10x_token'));
  const [user, setUser] = useState<UserProfile | null>(() => {
    const raw = localStorage.getItem('rs10x_user');
    if (!raw) return null;
    try {
      return JSON.parse(raw) as UserProfile;
    } catch {
      localStorage.removeItem('rs10x_user');
      return null;
    }
  });
  const [isLoading, setIsLoading] = useState<boolean>(!!localStorage.getItem('rs10x_token'));

  const refreshUser = useCallback(async () => {
    const storedToken = localStorage.getItem('rs10x_token');
    if (!storedToken) {
      setToken(null);
      setUser(null);
      setIsLoading(false);
      return;
    }
    try {
      const profile = await authService.getMe();
      setUser(profile);
      localStorage.setItem('rs10x_user', JSON.stringify(profile));
    } catch (error) {
      // Only clear session on explicit auth rejection; keep cached session on transient network/server errors
      if (axios.isAxiosError(error) && (error.response?.status === 401 || error.response?.status === 403)) {
        localStorage.removeItem('rs10x_token');
        localStorage.removeItem('rs10x_user');
        setToken(null);
        setUser(null);
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    const handleUnauthorized = () => {
      setToken(null);
      setUser(null);
      setIsLoading(false);
    };
    window.addEventListener('rs10x:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('rs10x:unauthorized', handleUnauthorized);
  }, []);

  const loginSuccess = useCallback((newToken: string, profile: UserProfile) => {
    localStorage.setItem('rs10x_token', newToken);
    localStorage.setItem('rs10x_user', JSON.stringify(profile));
    setToken(newToken);
    setUser(profile);
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      // Ignore network errors on stateless logout
    }
    localStorage.removeItem('rs10x_token');
    localStorage.removeItem('rs10x_user');
    setToken(null);
    setUser(null);
  }, []);

  const isAdmin = !!user?.roles.includes('ROLE_ADMIN');
  const isActiveMember = user?.accountStatus === 'ACTIVE';

  return (
    <AuthContext.Provider
      value={{ user, token, isLoading, isAdmin, isActiveMember, loginSuccess, refreshUser, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
