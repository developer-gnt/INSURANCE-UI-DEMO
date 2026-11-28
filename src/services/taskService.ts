import apiClient from '../api/axios';
import { TaskItem } from '../types';

export const taskService = {
  getAll: async (filters?: { status?: string; priority?: string; category?: string }): Promise<TaskItem[]> => {
    const res: any = await apiClient.get('/tasks', { params: filters });
    if (res && Array.isArray(res.tasks)) return res.tasks;
    return Array.isArray(res) ? res : [];
  },

  getById: async (id: string): Promise<TaskItem> => {
    return apiClient.get(`/tasks/${id}`);
  },

  create: async (data: Partial<TaskItem>): Promise<TaskItem> => {
    return apiClient.post('/tasks', data);
  },

  update: async (id: string, data: Partial<TaskItem>): Promise<TaskItem> => {
    return apiClient.patch(`/tasks/${id}`, data);
  },

  delete: async (id: string): Promise<{ success: boolean; message: string }> => {
    return apiClient.delete(`/tasks/${id}`);
  },
};

export default taskService;
