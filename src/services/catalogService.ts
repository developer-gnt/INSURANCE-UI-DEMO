import apiClient from '../api/axios';
import { Insurer, Product } from '../types';

export const catalogService = {
  // Insurers
  getInsurers: async (search?: string): Promise<Insurer[]> => {
    const res: any = await apiClient.get('/insurers', { params: { search } });
    if (res && Array.isArray(res.insurers)) return res.insurers;
    return Array.isArray(res) ? res : [];
  },

  getInsurerById: async (id: string): Promise<Insurer> => {
    return apiClient.get(`/insurers/${id}`);
  },

  createInsurer: async (data: Partial<Insurer>): Promise<Insurer> => {
    return apiClient.post('/insurers', data);
  },

  updateInsurer: async (id: string, data: Partial<Insurer>): Promise<Insurer> => {
    return apiClient.patch(`/insurers/${id}`, data);
  },

  deleteInsurer: async (id: string): Promise<{ success: boolean; message: string }> => {
    return apiClient.delete(`/insurers/${id}`);
  },

  // Products
  getProducts: async (filters?: { insurerId?: string; category?: string }): Promise<Product[]> => {
    const res: any = await apiClient.get('/products', { params: filters });
    if (res && Array.isArray(res.products)) return res.products;
    return Array.isArray(res) ? res : [];
  },

  getProductById: async (id: string): Promise<Product> => {
    return apiClient.get(`/products/${id}`);
  },

  createProduct: async (data: Partial<Product>): Promise<Product> => {
    return apiClient.post('/products', data);
  },

  updateProduct: async (id: string, data: Partial<Product>): Promise<Product> => {
    return apiClient.patch(`/products/${id}`, data);
  },

  deleteProduct: async (id: string): Promise<{ success: boolean; message: string }> => {
    return apiClient.delete(`/products/${id}`);
  },
};

export default catalogService;
