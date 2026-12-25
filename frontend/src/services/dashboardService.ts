import { apiClient } from './apiClient';
import type { ToggleHabitResponse, UserDashboardResponse } from '../types';

export const dashboardService = {
  async getDashboard(date?: string): Promise<UserDashboardResponse> {
    const { data } = await apiClient.get<UserDashboardResponse>('/users/me/dashboard', {
      params: date ? { date } : undefined
    });
    return data;
  },

  async toggleHabit(habitId: string): Promise<ToggleHabitResponse> {
    const { data } = await apiClient.post<ToggleHabitResponse>(`/habits/${habitId}/toggle`);
    return data;
  },

  async markNotificationRead(id: string): Promise<void> {
    await apiClient.patch(`/notifications/${id}/read`);
  },

  async markAllNotificationsRead(): Promise<void> {
    await apiClient.patch('/notifications/read-all');
  }
};
