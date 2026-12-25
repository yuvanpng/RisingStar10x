import { apiClient } from './apiClient';
import type {
  AdminMasterySession,
  CourseProgress,
  MasteryCourseDetail,
  MasteryCourseSummary,
  MasterySessionDetail,
  MediaType,
  PublicationStatus
} from '../types';

export interface UpsertMasterySessionPayload {
  courseSlug: string;
  sessionNumber?: number;
  title: string;
  description: string;
  educationalText: string;
  mediaType: MediaType;
  thumbnailUrl: string;
  videoUrl?: string;
  displayOrder?: number;
  publicationStatus: PublicationStatus;
}

export const masteryService = {
  async listCourses(): Promise<MasteryCourseSummary[]> {
    const { data } = await apiClient.get<MasteryCourseSummary[]>('/mastery');
    return data;
  },

  async getCourseDetail(courseSlug: string): Promise<MasteryCourseDetail> {
    const { data } = await apiClient.get<MasteryCourseDetail>(`/mastery/${courseSlug}`);
    return data;
  },

  async getSessionDetail(courseSlug: string, sessionId: string): Promise<MasterySessionDetail> {
    const { data } = await apiClient.get<MasterySessionDetail>(`/mastery/${courseSlug}/sessions/${sessionId}`);
    return data;
  },

  async completeSession(sessionId: string): Promise<CourseProgress> {
    const { data } = await apiClient.post<CourseProgress>(`/mastery/sessions/${sessionId}/complete`);
    return data;
  },

  // Admin
  async getAdminSessions(courseSlug?: string, status?: PublicationStatus): Promise<AdminMasterySession[]> {
    const { data } = await apiClient.get<AdminMasterySession[]>('/admin/mastery/sessions', {
      params: { courseSlug: courseSlug || undefined, status: status || undefined }
    });
    return data;
  },

  async createAdminSession(payload: UpsertMasterySessionPayload): Promise<AdminMasterySession> {
    const { data } = await apiClient.post<AdminMasterySession>('/admin/mastery/sessions', payload);
    return data;
  },

  async updateAdminSession(sessionId: string, payload: UpsertMasterySessionPayload): Promise<AdminMasterySession> {
    const { data } = await apiClient.put<AdminMasterySession>(`/admin/mastery/sessions/${sessionId}`, payload);
    return data;
  },

  async archiveAdminSession(sessionId: string): Promise<void> {
    await apiClient.delete(`/admin/mastery/sessions/${sessionId}`);
  }
};
