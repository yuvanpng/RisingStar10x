import { apiClient } from './apiClient';
import type {
  CourseProgress,
  MasteryCourseDetail,
  MasteryCourseSummary,
  MasterySessionDetail
} from '../types';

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
  }
};
