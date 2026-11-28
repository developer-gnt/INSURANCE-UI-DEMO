import apiClient from '../api/axios';
import { ClaimRecord } from '../types';

export const claimService = {
  getAll: async (filters?: { status?: string; claimType?: string; clientId?: string; policyId?: string }): Promise<ClaimRecord[]> => {
    const res: any = await apiClient.get('/claims', { params: filters });
    if (res && Array.isArray(res.claims)) return res.claims;
    return Array.isArray(res) ? res : [];
  },

  getById: async (id: string): Promise<ClaimRecord> => {
    return apiClient.get(`/claims/${id}`);
  },

  create: async (data: Partial<ClaimRecord>): Promise<ClaimRecord> => {
    return apiClient.post('/claims', data);
  },

  update: async (id: string, data: Partial<ClaimRecord>): Promise<ClaimRecord> => {
    return apiClient.patch(`/claims/${id}`, data);
  },

  updateChecklistItem: async (claimId: string, itemId: string, received: boolean): Promise<{ success: boolean }> => {
    return apiClient.patch(`/claims/${claimId}/checklist/${itemId}`, { received });
  },
};

export default claimService;
