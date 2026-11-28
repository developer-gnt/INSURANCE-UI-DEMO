import apiClient from '../api/axios';
import { NotificationItem, ActivityLog, SystemSettings } from '../types';

export const systemService = {
  getDashboardStats: async (): Promise<any> => {
    return apiClient.get('/dashboards/stats');
  },

  getNotifications: async (): Promise<NotificationItem[]> => {
    const res: any = await apiClient.get('/notifications');
    if (res && Array.isArray(res.notifications)) return res.notifications;
    return Array.isArray(res) ? res : [];
  },

  markNotificationRead: async (id: string): Promise<{ success: boolean }> => {
    return apiClient.patch(`/notifications/${id}/read`);
  },

  getAuditLogs: async (filters?: { module?: string }): Promise<ActivityLog[]> => {
    const res: any = await apiClient.get('/audit-logs', { params: filters });
    if (res && Array.isArray(res.logs)) return res.logs;
    return Array.isArray(res) ? res : [];
  },

  getSettings: async (): Promise<SystemSettings> => {
    return apiClient.get('/settings');
  },

  updateSettings: async (updates: Partial<SystemSettings>): Promise<SystemSettings> => {
    return apiClient.patch('/settings', updates);
  },

  getReport: async (type: string, startDate?: string, endDate?: string): Promise<any[]> => {
    return apiClient.get(`/reports/${type}`, { params: { startDate, endDate } });
  },
};

export default systemService;
