import apiClient from '../api/axios';
import { Client, FamilyMember } from '../types';

export const clientService = {
  getAll: async (filters?: { search?: string; status?: string; kycStatus?: string }): Promise<Client[]> => {
    const res: any = await apiClient.get('/clients', { params: filters });
    if (res && Array.isArray(res.clients)) {
      return res.clients;
    }
    return Array.isArray(res) ? res : [];
  },

  getById: async (id: string): Promise<Client> => {
    const res: any = await apiClient.get(`/clients/${id}`);
    if (!res) return res;
    if (Array.isArray(res.familyMembers)) {
      res.familyMembers = res.familyMembers.map((fm: any) => ({
        ...fm,
        primaryClientId: fm.primaryClientId || fm.primary_client_id,
        familyGroupId: fm.familyGroupId || fm.family_group_id,
        kycStatus: fm.kycStatus || fm.kyc_status || 'Pending',
        isPrimaryClient: fm.isPrimaryClient ?? fm.is_primary_client ?? false,
        medicalNotes: fm.medicalNotes || fm.medical_notes || '',
      }));
    }
    if (Array.isArray(res.documents)) {
      res.documents = res.documents.map((d: any) => ({
        ...d,
        fileName: d.fileName || d.file_name,
        fileType: d.fileType || d.file_type,
        fileSizeKB: d.fileSizeKB || d.file_size_kb || d.fileSizeKb || 0,
        uploadedAt: d.uploadedAt || d.uploaded_at,
        isClientVisible: d.isClientVisible ?? d.is_client_visible ?? true,
        clientId: d.clientId || d.client_id,
      }));
    }
    return res;
  },

  create: async (data: Partial<Client>): Promise<Client> => {
    // Strip frontend-only synthetic ids if not a valid UUID so backend creates proper relational IDs
    const payload = { ...data };
    if (payload.familyGroupId && payload.familyGroupId.startsWith('fam-')) {
      delete payload.familyGroupId;
    }
    delete payload.id;
    delete (payload as any).createdAt;

    return apiClient.post('/clients', payload);
  },

  update: async (id: string, data: Partial<Client>): Promise<Client> => {
    return apiClient.patch(`/clients/${id}`, data);
  },

  delete: async (id: string): Promise<{ success: boolean; message: string }> => {
    return apiClient.delete(`/clients/${id}`);
  },

  // Family Members
  getFamilyMembers: async (clientId?: string): Promise<FamilyMember[]> => {
    return apiClient.get('/family-members', { params: { clientId } });
  },

  addFamilyMember: async (data: Partial<FamilyMember>): Promise<FamilyMember> => {
    const payload = { ...data };
    delete payload.id;
    delete (payload as any).createdAt;
    if (payload.familyGroupId && !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(payload.familyGroupId)) {
      delete payload.familyGroupId;
    }
    // PostgreSQL enum compatibility: map Brother/Sister to Sibling if needed
    if (payload.relationship === 'Brother' || payload.relationship === 'Sister') {
      (payload as any).relationship = 'Sibling';
    }
    if (!payload.email || !payload.email.trim()) {
      delete payload.email;
    }
    if (!payload.phone || !payload.phone.trim()) {
      delete payload.phone;
    }
    if (!payload.dob) {
      delete payload.dob;
    }
    return apiClient.post('/family-members', payload);
  },

  updateFamilyMember: async (id: string, data: Partial<FamilyMember>): Promise<FamilyMember> => {
    const payload = { ...data };
    delete (payload as any).id;
    delete (payload as any).createdAt;
    delete (payload as any).isPrimaryClient;
    delete (payload as any).promotedClientId;
    if (payload.relationship === 'Brother' || payload.relationship === 'Sister') {
      (payload as any).relationship = 'Sibling';
    }
    if (!payload.email || !payload.email.trim()) {
      delete payload.email;
    }
    if (!payload.phone || !payload.phone.trim()) {
      delete payload.phone;
    }
    if (!payload.dob) {
      delete payload.dob;
    }
    return apiClient.patch(`/family-members/${id}`, payload);
  },

  deleteFamilyMember: async (id: string): Promise<{ success: boolean; message: string }> => {
    return apiClient.delete(`/family-members/${id}`);
  },

  promoteFamilyMember: async (id: string): Promise<{ success: boolean; newClient: Client }> => {
    return apiClient.post(`/family-members/${id}/promote`);
  },
};

export default clientService;
