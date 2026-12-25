import { apiClient } from './apiClient';
import type {
  AccountStatus,
  AdminOverview,
  AdminUserProgress,
  AuditLogItem,
  CoachApItem,
  CoachApOptionsResponse,
  CoachApType,
  HabitAdminItem,
  HabitOccurrenceType,
  MediaType,
  Membership,
  PageResponse,
  ReactivationRequest,
  SessionFeedbackItem,
  SessionFeedbackType,
  UserProfile,
  YogaScheduleItem
} from '../types';

export const adminService = {
  async getOverview(): Promise<AdminOverview> {
    const { data } = await apiClient.get<AdminOverview>('/admin/dashboard');
    return data;
  },

  async getReactivations(status?: string, page = 0, size = 20): Promise<PageResponse<ReactivationRequest>> {
    const { data } = await apiClient.get<PageResponse<ReactivationRequest>>('/admin/reactivations', {
      params: { status, page, size }
    });
    return data;
  },

  async reviewReactivation(
    requestId: string,
    decision: 'APPROVED' | 'REJECTED',
    durationDays = 30,
    adminNote = ''
  ): Promise<ReactivationRequest> {
    const { data } = await apiClient.patch<ReactivationRequest>(`/admin/reactivations/${requestId}`, {
      decision,
      durationDays,
      adminNote
    });
    return data;
  },

  async getUsers(search = '', status?: AccountStatus, page = 0, size = 20): Promise<PageResponse<UserProfile>> {
    const { data } = await apiClient.get<PageResponse<UserProfile>>('/admin/users', {
      params: { search: search || undefined, status, page, size }
    });
    return data;
  },

  async updateUser(
    userId: string,
    payload: {
      fullName: string;
      coachName?: string | null;
      apName?: string | null;
      roles: string[];
    }
  ): Promise<UserProfile> {
    const { data } = await apiClient.put<UserProfile>(`/admin/users/${userId}`, payload);
    return data;
  },

  async updateUserStatus(userId: string, status: AccountStatus, reason = ''): Promise<UserProfile> {
    const { data } = await apiClient.patch<UserProfile>(`/admin/users/${userId}/status`, { status, reason });
    return data;
  },

  async deleteUser(userId: string): Promise<void> {
    await apiClient.delete(`/admin/users/${userId}`);
  },

  async getCoachesAndAps(): Promise<CoachApOptionsResponse> {
    const { data } = await apiClient.get<CoachApOptionsResponse>('/admin/coaches-aps');
    return data;
  },

  async createCoachOrAp(type: CoachApType, name: string): Promise<CoachApItem> {
    const { data } = await apiClient.post<CoachApItem>('/admin/coaches-aps', { type, name });
    return data;
  },

  async deleteCoachOrAp(id: string): Promise<void> {
    await apiClient.delete(`/admin/coaches-aps/${id}`);
  },

  async grantMembership(userId: string, durationDays: number, notes = ''): Promise<Membership> {
    const { data } = await apiClient.post<Membership>(`/admin/users/${userId}/membership`, {
      durationDays,
      notes
    });
    return data;
  },

  async getUserProgress(userId: string): Promise<AdminUserProgress> {
    const { data } = await apiClient.get<AdminUserProgress>(`/admin/users/${userId}/progress`);
    return data;
  },

  async sendNotification(userId: string, title: string, message: string): Promise<void> {
    await apiClient.post('/admin/notifications', { userId, title, message });
  },

  async getYogaSchedules(): Promise<YogaScheduleItem[]> {
    const { data } = await apiClient.get<YogaScheduleItem[]>('/admin/yoga/schedules');
    return data;
  },

  async updateYogaSchedule(
    weekday: number,
    payload: {
      title: string;
      description: string;
      educationalText: string;
      mediaType: MediaType;
      thumbnailUrl: string;
      videoUrl?: string;
    }
  ): Promise<YogaScheduleItem> {
    const { data } = await apiClient.put<YogaScheduleItem>(`/admin/yoga/schedules/${weekday}`, payload);
    return data;
  },

  async getAuditLogs(page = 0, size = 25): Promise<PageResponse<AuditLogItem>> {
    const { data } = await apiClient.get<PageResponse<AuditLogItem>>('/admin/audit-logs', {
      params: { page, size }
    });
    return data;
  },

  async getFeedbacks(
    sessionType?: SessionFeedbackType,
    page = 0,
    size = 20
  ): Promise<PageResponse<SessionFeedbackItem>> {
    const { data } = await apiClient.get<PageResponse<SessionFeedbackItem>>('/admin/feedbacks', {
      params: { sessionType: sessionType || undefined, page, size }
    });
    return data;
  },

  async getHabits(): Promise<HabitAdminItem[]> {
    const { data } = await apiClient.get<HabitAdminItem[]>('/admin/habits');
    return data;
  },

  async createHabit(payload: {
    title: string;
    description?: string;
    occurrenceType: HabitOccurrenceType;
    specificDays?: number[];
    targetPerWeek?: number;
    displayOrder?: number;
    active?: boolean;
  }): Promise<HabitAdminItem> {
    const { data } = await apiClient.post<HabitAdminItem>('/admin/habits', payload);
    return data;
  },

  async updateHabit(
    habitId: string,
    payload: {
      title: string;
      description?: string;
      occurrenceType: HabitOccurrenceType;
      specificDays?: number[];
      targetPerWeek?: number;
      displayOrder?: number;
      active?: boolean;
    }
  ): Promise<HabitAdminItem> {
    const { data } = await apiClient.put<HabitAdminItem>(`/admin/habits/${habitId}`, payload);
    return data;
  },

  async deleteHabit(habitId: string): Promise<void> {
    await apiClient.delete(`/admin/habits/${habitId}`);
  }
};
