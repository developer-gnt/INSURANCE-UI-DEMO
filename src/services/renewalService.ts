import apiClient from '../api/axios';
import { RenewalRecord, RenewalComparisonRecord } from '../types';

export const normalizeRenewal = (raw: any): RenewalRecord => ({
  id: raw.id,
  policyId: raw.policyId || raw.policy_id || raw.policy?.id || '',
  policyNumber: raw.policyNumber || raw.policy_number || raw.policy?.policyNumber || '',
  clientId: raw.clientId || raw.client_id || raw.client?.id || '',
  insurerId: raw.insurerId || raw.insurer_id || raw.insurer?.id || '',
  category: raw.category || raw.policy?.category || 'Health',
  expiryDate: raw.expiryDate || raw.expiry_date || raw.policy?.expiryDate || '',
  previousPremium: Number(raw.previousPremium || raw.previous_premium || raw.policy?.totalPremium || raw.policy?.premium || 0),
  renewalPremium: Number(raw.renewalPremium || raw.renewal_premium || raw.policy?.totalPremium || raw.policy?.premium || 0),
  status: raw.status || 'Upcoming',
  assignedStaffId: raw.assignedStaffId || raw.assigned_staff_id || raw.policy?.assignedStaffId || 'staff-2',
  reminderStage: raw.reminderStage || raw.reminder_stage || '60 Days',
  lastFollowUpDate: raw.lastFollowUpDate || raw.last_follow_up_date || '',
  followUpNotes: raw.followUpNotes || raw.follow_up_notes || '',
});

export const renewalService = {
  getAll: async (status?: string, daysWindow?: number): Promise<RenewalRecord[]> => {
    const res: any = await apiClient.get('/renewals', { params: { status, daysWindow } });
    const list = res && Array.isArray(res.renewals) ? res.renewals : Array.isArray(res) ? res : [];
    return list.map(normalizeRenewal);
  },

  getById: async (id: string): Promise<RenewalRecord> => {
    const raw = await apiClient.get(`/renewals/${id}`);
    return normalizeRenewal(raw);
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
