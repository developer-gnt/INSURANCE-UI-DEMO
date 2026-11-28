import apiClient from '../api/axios';
import { UserAccount } from '../types';

export interface LoginResponse {
  accessToken: string;
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
    clientId?: string;
    phone?: string;
    language?: 'English' | 'Hindi';
    lastLogin?: string;
  };
}

export const authService = {
  login: async (email: string, password: string): Promise<LoginResponse> => {
    const res = await apiClient.post<any, LoginResponse>('/auth/login', {
      email,
      password,
    });
    return res;
  },

  logout: async (): Promise<void> => {
    try {
      await apiClient.post('/auth/logout');
    } finally {
      localStorage.removeItem('insadv_auth_token');
      localStorage.removeItem('insadv_session_user');
    }
  },

  getMe: async (): Promise<UserAccount> => {
    return apiClient.get('/auth/me');
  },

  updateMe: async (updates: Partial<UserAccount>): Promise<UserAccount> => {
    return apiClient.patch('/auth/me', updates);
  },

  forgotPassword: async (email: string): Promise<{ success: boolean; message: string }> => {
    return apiClient.post('/auth/forgot-password', { email });
  },

  resetPassword: async (token: string, newPassword: string): Promise<{ success: boolean; message: string }> => {
    return apiClient.post('/auth/reset-password', { token, newPassword });
  },
};

export default authService;
