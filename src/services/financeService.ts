import apiClient from '../api/axios';
import { CommissionRecord, FinanceRecord } from '../types';

export const financeService = {
  // Commissions
  getCommissions: async (filters?: { statementMonth?: string; status?: string; insurerId?: string }): Promise<CommissionRecord[]> => {
    return apiClient.get('/commissions', { params: filters });
  },

  reconcileCommission: async (
    id: string,
    receivedAmount: number,
    notes?: string,
  ): Promise<{ success: boolean; commission: CommissionRecord }> => {
    return apiClient.patch(`/commissions/${id}/reconcile`, { receivedAmount, notes });
  },

  // Operational Finance Records
  getFinanceRecords: async (filters?: { type?: string; financialYear?: string }): Promise<FinanceRecord[]> => {
    return apiClient.get('/finance-records', { params: filters });
  },

  getFinanceRecordById: async (id: string): Promise<FinanceRecord> => {
    return apiClient.get(`/finance-records/${id}`);
  },

  createFinanceRecord: async (data: Partial<FinanceRecord>): Promise<FinanceRecord> => {
    return apiClient.post('/finance-records', data);
  },

  updateFinanceRecord: async (id: string, data: Partial<FinanceRecord>): Promise<FinanceRecord> => {
    return apiClient.patch(`/finance-records/${id}`, data);
  },

  deleteFinanceRecord: async (id: string): Promise<{ success: boolean; message: string }> => {
    return apiClient.delete(`/finance-records/${id}`);
  },
};

export default financeService;
