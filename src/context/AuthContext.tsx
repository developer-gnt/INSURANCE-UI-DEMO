import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { UserAccount, UserRole } from '../types';
import { storageService } from '../services/storageService';
import { authService } from '../services/authService';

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
    const token = localStorage.getItem('insadv_auth_token');

    if (token) {
      // Validate session with live backend
      authService
        .getMe()
        .then((profile: any) => {
          if (profile) {
            const rawRole = (profile.role || '').toLowerCase();
            const normalizedRole: UserRole = rawRole === 'admin' ? 'admin' : 'client';
            const userAccount: UserAccount = {
              id: profile.id,
              name: profile.name,
              email: profile.email,
              password: '',
              role: normalizedRole,
              title: normalizedRole === 'admin' ? 'Principal Advisor' : 'Policyholder',
              phone: profile.phone || '',
              avatarInitials: profile.name
                ? profile.name
                    .split(' ')
                    .map((p: string) => p[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase()
                : 'U',
              clientId: profile.clientId,
              language: profile.language || 'English',
              lastLogin: profile.lastLoginAt || new Date().toISOString(),
            };
            setUser(userAccount);
          } else {
            setUser(null);
            storageService.clearSession();
          }
        })
        .catch(() => {
          // Token expired or invalid
          storageService.clearSession();
          setUser(null);
        })
        .finally(() => {
          setIsLoading(false);
        });
    } else {
      storageService.clearSession();
      setUser(null);
      setIsLoading(false);
    }

    const handleUnauthorized = () => {
      storageService.clearSession();
      setUser(null);
    };
    window.addEventListener('auth:unauthorized', handleUnauthorized);
    return () => {
      window.removeEventListener('auth:unauthorized', handleUnauthorized);
    };
  }, []);

  const login = useCallback(
    async (email: string, password: string, rememberMe = true) => {
      const normalized = email.trim().toLowerCase();

      try {
        const response = await authService.login(normalized, password);
        if (response && response.accessToken) {
          localStorage.setItem('insadv_auth_token', response.accessToken);
          const rawRole = (response.user.role || '').toLowerCase();
          const normalizedRole: UserRole = rawRole === 'admin' ? 'admin' : 'client';

          const userAccount: UserAccount = {
            id: response.user.id,
            name: response.user.name,
            email: response.user.email,
            password: '',
            role: normalizedRole,
            title: normalizedRole === 'admin' ? 'Principal Advisor' : 'Policyholder',
            phone: response.user.phone || '',
            avatarInitials: response.user.name
              ? response.user.name
                  .split(' ')
                  .map((p: string) => p[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase()
              : 'U',
            clientId: response.user.clientId,
            language: response.user.language || 'English',
            lastLogin: response.user.lastLogin || new Date().toISOString(),
          };

          storageService.saveSessionUserId(userAccount.id, rememberMe);
          setUser(userAccount);
          return { success: true, user: userAccount };
        }
        return {
          success: false,
          error: 'Authentication failed. Please verify your email and password.',
        };
      } catch (apiErr: any) {
        const msg = apiErr.response?.data?.message || apiErr.message || 'Invalid email address or password.';
        return {
          success: false,
          error: typeof msg === 'string' ? msg : 'Invalid email address or password.',
        };
      }
    },
    []
  );

  const logout = useCallback(() => {
    authService.logout().catch(() => {});
    storageService.clearSession();
    setUser(null);
  }, []);

  const updateProfileAccount = useCallback(
    (updates: Partial<Pick<UserAccount, 'name' | 'phone' | 'title' | 'language' | 'password'>>) => {
      if (!user) return;

      // Sync with live API
      if (localStorage.getItem('insadv_auth_token')) {
        authService.updateMe(updates).catch((err) => {
          console.warn('Could not sync profile update to backend:', err);
        });
      }

      setUser((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          ...updates,
          avatarInitials: updates.name
            ? updates.name
                .split(' ')
                .map((p) => p[0])
                .join('')
                .slice(0, 2)
                .toUpperCase()
            : prev.avatarInitials,
        };
      });
    },
    [user]
  );

  const resetPasswordByEmail = useCallback((email: string, _newPassword: string) => {
    const normalized = email.trim().toLowerCase();

    authService.forgotPassword(normalized).catch(() => {});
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
