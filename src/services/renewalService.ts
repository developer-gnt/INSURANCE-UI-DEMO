import apiClient from '../api/axios';
import { RenewalRecord, RenewalComparisonRecord } from '../types';

export const renewalService = {
  getAll: async (status?: string, daysWindow?: number): Promise<RenewalRecord[]> => {
    const res: any = await apiClient.get('/renewals', { params: { status, daysWindow } });
    if (res && Array.isArray(res.renewals)) return res.renewals;
    return Array.isArray(res) ? res : [];
  },

  getById: async (id: string): Promise<RenewalRecord> => {
    return apiClient.get(`/renewals/${id}`);
  },

  update: async (id: string, data: Partial<RenewalRecord>): Promise<RenewalRecord> => {
    return apiClient.patch(`/renewals/${id}`, data);
  },

  complete: async (
    id: string,
    data: { newExpiryDate: string; updatedPremium: number; paymentReference?: string; notes?: string },
  ): Promise<{ success: boolean; message: string; renewal: RenewalRecord }> => {
    return apiClient.post(`/renewals/${id}/complete`, data);
  },

  requestCallback: async (id: string, preferredTime?: string, notes?: string): Promise<{ success: boolean; message: string }> => {
    return apiClient.post(`/renewals/${id}/request-callback`, { preferredTime, notes });
  },

  // Renewal Comparisons
  getComparisons: async (filters?: { batchName?: string; outcome?: string; reviewStatus?: string }): Promise<RenewalComparisonRecord[]> => {
    const res: any = await apiClient.get('/renewal-comparisons', { params: filters });
    if (res && Array.isArray(res.comparisons)) return res.comparisons;
    return Array.isArray(res) ? res : [];
  },

  importComparisonCsv: async (batchName: string, insurerName: string, file: File): Promise<{ success: boolean; message: string; records: RenewalComparisonRecord[] }> => {
    const formData = new FormData();
    formData.append('batchName', batchName);
    formData.append('insurerName', insurerName);
    formData.append('file', file);

    return apiClient.post('/renewal-comparisons/import', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },

  resolveComparison: async (
    id: string,
    data: { reviewStatus: string; resolutionNotes: string },
  ): Promise<RenewalComparisonRecord> => {
    return apiClient.patch(`/renewal-comparisons/${id}`, data);
  },
};

export default renewalService;
