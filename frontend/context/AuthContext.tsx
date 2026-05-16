'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { authApi } from '@/lib/api';
import { getToken, setToken, removeToken } from '@/lib/auth';

interface User {
  id?: number;
  name?: string;
  email: string;
  target_role?: string;
  resume_path?: string;
  resumeUrl?: string;
  signedUrl?: string;
  onboarding_completed?: boolean;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (data: FormData) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      const token = getToken();
      if (token) {
        try {
          const { data } = await authApi.getMe();
          setUser(data);
        } catch {
          removeToken();
        }
      }
      setLoading(false);
    };

    checkAuth();
  }, []);

  const login = async (email: string, password: string) => {
    const { data } = await authApi.login(email, password);
    setToken(data.token);
    try {
      await refreshUser();
    } catch {
      setUser({ email });
    }
  };

  const signup = async (formData: FormData) => {
    const { data } = await authApi.signup(formData);
    setToken(data.token);
    try {
      await refreshUser();
    } catch {
      const email = formData.get('email') as string;
      setUser({ email });
    }
  };

  const logout = () => {
    removeToken();
    setUser(null);
  };

  const refreshUser = async () => {
    try {
      const { data } = await authApi.getMe();
      setUser(data);
    } catch {
      removeToken();
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, signup, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};
