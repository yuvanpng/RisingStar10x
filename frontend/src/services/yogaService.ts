import { apiClient } from './apiClient';
import type { PageResponse, YogaLogItem, YogaTodayResponse, YogaWeekdayTitleItem } from '../types';

export const yogaService = {
  async getToday(): Promise<YogaTodayResponse> {
    const { data } = await apiClient.get<YogaTodayResponse>('/yoga/today');
    return data;
  },

  async completeSession(sessionDate: string): Promise<YogaLogItem> {
    const { data } = await apiClient.post<YogaLogItem>('/yoga/logs', { sessionDate });
    return data;
  },

  async getHistory(page = 0, size = 15): Promise<PageResponse<YogaLogItem>> {
    const { data } = await apiClient.get<PageResponse<YogaLogItem>>('/yoga/logs', {
      params: { page, size }
    });
    return data;
  },

  async getScheduleTitles(): Promise<YogaWeekdayTitleItem[]> {
    const { data } = await apiClient.get<YogaWeekdayTitleItem[]>('/yoga/schedules');
    return data;
  }
};
