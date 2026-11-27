import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { UserAccount } from '../types';
import { storageService } from '../services/storageService';

interface AuthContextValue {
  user: UserAccount | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string, rememberMe?: boolean) => Promise<{ success: boolean; error?: string; user?: UserAccount }>;
  logout: () => void;
  updateProfileAccount: (updates: Partial<Pick<UserAccount, 'name' | 'phone' | 'title' | 'language' | 'password'>>) => void;
  resetPasswordByEmail: (email: string, newPassword: string) => { success: boolean; error?: string };
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserAccount | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const savedId = storageService.loadSessionUserId();
    if (savedId) {
      const db = storageService.loadDatabase();
      const found = db.users.find((u) => u.id === savedId) || null;
      setUser(found);
    }
    setIsLoading(false);
  }, []);

  const login = useCallback(
    async (email: string, password: string, rememberMe = true) => {
      // Brief simulated async check for realistic form loading UX
      await new Promise((resolve) => setTimeout(resolve, 260));
      const db = storageService.loadDatabase();
      const normalized = email.trim().toLowerCase();
      const matched = db.users.find(
        (u) => u.email.toLowerCase() === normalized && u.password === password
      );

      if (!matched) {
        return {
          success: false,
          error: 'Invalid email address or password. Please use one of the demo credentials below.',
        };
      }

      const updatedUser: UserAccount = {
        ...matched,
        lastLogin: new Date().toISOString(),
      };
      const updatedDb = {
        ...db,
        users: db.users.map((u) => (u.id === matched.id ? updatedUser : u)),
      };
      storageService.saveDatabase(updatedDb);
      storageService.saveSessionUserId(updatedUser.id, rememberMe);
      setUser(updatedUser);

      return { success: true, user: updatedUser };
    },
    []
  );

  const logout = useCallback(() => {
    storageService.clearSession();
    setUser(null);
  }, []);

  const updateProfileAccount = useCallback(
    (updates: Partial<Pick<UserAccount, 'name' | 'phone' | 'title' | 'language' | 'password'>>) => {
      if (!user) return;
      const db = storageService.loadDatabase();
      const updated: UserAccount = {
        ...user,
        ...updates,
        avatarInitials: updates.name
          ? updates.name
              .split(' ')
              .map((p) => p[0])
              .join('')
              .slice(0, 2)
              .toUpperCase()
          : user.avatarInitials,
      };
      const nextDb = {
        ...db,
        users: db.users.map((u) => (u.id === user.id ? updated : u)),
      };
      storageService.saveDatabase(nextDb);
      setUser(updated);
    },
    [user]
  );

  const resetPasswordByEmail = useCallback((email: string, newPassword: string) => {
    const db = storageService.loadDatabase();
    const normalized = email.trim().toLowerCase();
    const exists = db.users.find((u) => u.email.toLowerCase() === normalized);
    if (!exists) {
      return { success: false, error: 'No demo account found with that email address.' };
    }
    const nextDb = {
      ...db,
      users: db.users.map((u) =>
        u.id === exists.id ? { ...u, password: newPassword } : u
      ),
    };
    storageService.saveDatabase(nextDb);
    return { success: true };
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isLoading,
        login,
        logout,
        updateProfileAccount,
        resetPasswordByEmail,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
