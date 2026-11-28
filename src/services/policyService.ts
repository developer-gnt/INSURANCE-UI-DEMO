import apiClient from '../api/axios';
import { Policy } from '../types';

const normalizePolicy = (p: any): Policy => ({
  ...p,
  totalPremium: Number(p?.totalPremium || p?.premium || 0),
  premium: Number(p?.premium || 0),
  discount: Number(p?.discount || 0),
  gstAmount: Number(p?.gstAmount || p?.taxAmount || 0),
  taxAmount: Number(p?.taxAmount || p?.gstAmount || 0),
  amountPaid: p?.amountPaid !== undefined ? Number(p.amountPaid) : Number(p?.totalPremium || p?.premium || 0),
  outstandingAmount: Number(p?.outstandingAmount || 0),
  sumInsured: Number(p?.sumInsured || 0),
  deductible: Number(p?.deductible || 0),
  coveredMembers: Array.isArray(p?.coveredMembers) ? p.coveredMembers : [],
  addOns: Array.isArray(p?.addOns) ? p.addOns : [],
  endorsements: Array.isArray(p?.endorsements) ? p.endorsements : [],
  periodHistory: Array.isArray(p?.periodHistory) ? p.periodHistory : [],
});

export const policyService = {
  getAll: async (filters?: { category?: string; status?: string; insurerId?: string; clientId?: string }): Promise<Policy[]> => {
    const res: any = await apiClient.get('/policies', { params: filters });
    const list = res && Array.isArray(res.policies) ? res.policies : Array.isArray(res) ? res : [];
    return list.map(normalizePolicy);
  },

  getById: async (id: string): Promise<Policy> => {
    const p: any = await apiClient.get(`/policies/${id}`);
    return normalizePolicy(p);
  },

  create: async (data: Partial<Policy>): Promise<Policy> => {
    return apiClient.post('/policies', data);
  },

  update: async (id: string, data: Partial<Policy>): Promise<Policy> => {
    return apiClient.patch(`/policies/${id}`, data);
  },

  delete: async (id: string): Promise<{ success: boolean; message: string }> => {
    return apiClient.delete(`/policies/${id}`);
  },
};

export default policyService;
