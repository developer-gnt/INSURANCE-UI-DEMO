import apiClient from '../api/axios';
import { DocumentRecord } from '../types';

export const documentService = {
  getAll: async (filters?: { category?: string; status?: string; clientId?: string; policyId?: string; claimId?: string }): Promise<DocumentRecord[]> => {
    const res: any = await apiClient.get('/documents', { params: filters });
    if (res && Array.isArray(res.documents)) return res.documents;
    return Array.isArray(res) ? res : [];
  },

  getById: async (id: string): Promise<DocumentRecord> => {
    return apiClient.get(`/documents/${id}`);
  },

  upload: async (file: File, metadata: Partial<DocumentRecord>): Promise<DocumentRecord> => {
    const formData = new FormData();
    formData.append('file', file);
    if (metadata.title) formData.append('title', metadata.title);
    if (metadata.category) formData.append('category', metadata.category);
    if (metadata.clientId) formData.append('clientId', metadata.clientId);
    if (metadata.policyId) formData.append('policyId', metadata.policyId);
    if (metadata.claimId) formData.append('claimId', metadata.claimId);
    if (metadata.notes) formData.append('notes', metadata.notes);
    if (metadata.isClientVisible !== undefined) formData.append('isClientVisible', String(metadata.isClientVisible));

    return apiClient.post('/documents/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },

  verify: async (id: string, status: string, notes?: string): Promise<DocumentRecord> => {
    return apiClient.patch(`/documents/${id}/verify`, { status, notes });
  },

  delete: async (id: string): Promise<{ success: boolean; message: string }> => {
    return apiClient.delete(`/documents/${id}`);
  },

  getFileBlob: async (id: string): Promise<Blob> => {
    return apiClient.get(`/documents/${id}/file`, { responseType: 'blob' });
  },

  getFileUrl: (id: string): string => {
    const token = localStorage.getItem('insadv_auth_token');
    const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:5645/api/v1';
    return `${baseUrl}/documents/${id}/file${token ? `?token=${encodeURIComponent(token)}` : ''}`;
  },

  downloadFile: async (id: string, fileName?: string): Promise<void> => {
    const blob: Blob = await apiClient.get(`/documents/${id}/file`, { responseType: 'blob' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName || 'document';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },
};

export default documentService;
