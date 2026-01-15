'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { debugLocalStorage, clearAuthStorage } from '@/utils/storage-debug';

function setCookie(name: string, value: string, days: number = 7) {
  const expires = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toUTCString();
  document.cookie = `${name}=${value}; expires=${expires}; path=/; SameSite=Lax`;
}

function deleteCookie(name: string) {
  document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
}

interface User {
  id: string;
  email: string;
  name: string;
  role: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string) => Promise<void>;
  logout: () => void;
  updateUser: (user: User) => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    debugLocalStorage();
    
    const savedToken = localStorage.getItem('token');
    const savedUser = localStorage.getItem('user');

    if (savedToken && savedUser) {
      try {
        setToken(savedToken);
        const parsedUser = JSON.parse(savedUser);
        if (parsedUser && typeof parsedUser === 'object' && parsedUser.id) {
          setUser(parsedUser);
        } else {
          console.error('Invalid user data structure:', parsedUser);
          clearAuthStorage();
        }
      } catch (error) {
        console.error('Error parsing saved user:', error);
        clearAuthStorage();
      }
    }
    setIsLoading(false);
  }, []);

  const login = async (email: string, password: string) => {
    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || `Login failed (${response.status})`);
    }

    const data = await response.json();
    if (!data.access_token || !data.user) {
      throw new Error('Invalid response from server');
    }
    
    setToken(data.access_token);
    setUser(data.user);
    try {
      localStorage.setItem('token', data.access_token);
      localStorage.setItem('user', JSON.stringify(data.user));
      setCookie('token', data.access_token, 7);
    } catch (error) {
      console.error('Error saving to localStorage:', error);
      throw new Error('Failed to save authentication data');
    }

    // Redirect to dashboard after successful login
    window.location.href = '/dashboard';
  };

  const register = async (email: string, password: string, name: string) => {
    console.log('Starting registration for:', email);
    
    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password, name }),
    });

    console.log('Registration response status:', response.status);

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || `Registration failed (${response.status})`);
    }

    const data = await response.json();
    console.log('Registration response data:', data);
    
    if (!data.access_token || !data.user) {
      throw new Error('Invalid response from server');
    }
    
    console.log('Setting auth state...');
    setToken(data.access_token);
    setUser(data.user);
    
    try {
      console.log('Saving to localStorage...');
      localStorage.setItem('token', data.access_token);
      localStorage.setItem('user', JSON.stringify(data.user));
      setCookie('token', data.access_token, 7);
      console.log('Successfully saved to localStorage');
    } catch (error) {
      console.error('Error saving to localStorage:', error);
      throw new Error('Failed to save authentication data');
    }

    // Redirect to dashboard after successful registration
    window.location.href = '/dashboard';
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    try {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      deleteCookie('token');
    } catch (error) {
      console.error('Error clearing localStorage:', error);
    }
    window.location.href = '/';
  };

  const updateUser = (updatedUser: User) => {
    setUser(updatedUser);
    try {
      localStorage.setItem('user', JSON.stringify(updatedUser));
    } catch (error) {
      console.error('Error updating user in localStorage:', error);
    }
  };

  return (
    <AuthContext.Provider value={{ user, token, login, register, logout, updateUser, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}