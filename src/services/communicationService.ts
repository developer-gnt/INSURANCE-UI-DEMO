import apiClient from '../api/axios';
import { CommunicationRecord } from '../types';

export const communicationService = {
  getAll: async (filters?: { clientId?: string; policyId?: string; channel?: string }): Promise<CommunicationRecord[]> => {
    return apiClient.get('/communications', { params: filters });
  },

  create: async (data: Partial<CommunicationRecord>): Promise<CommunicationRecord> => {
    return apiClient.post('/communications', data);
  },
};

export default communicationService;
