import { apiClient } from './apiClient';
import type { Membership, PageResponse, ReactivationRequest } from '../types';

export const membershipService = {
  async getCurrent(): Promise<Membership | null> {
    const { data } = await apiClient.get<Membership | null>('/membership/me');
    return data;
  },

  async getHistory(page = 0, size = 10): Promise<PageResponse<Membership>> {
    const { data } = await apiClient.get<PageResponse<Membership>>('/membership/history', {
      params: { page, size }
    });
    return data;
  },

  async submitReactivation(userNote?: string): Promise<ReactivationRequest> {
    const { data } = await apiClient.post<ReactivationRequest>('/membership/reactivation', { userNote });
    return data;
  },

  async getReactivationStatus(): Promise<ReactivationRequest | null> {
    const { data } = await apiClient.get<ReactivationRequest | null>('/membership/reactivation/status');
    return data;
  }
};
