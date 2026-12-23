import { apiClient } from './apiClient';
import type { SessionFeedbackItem, SessionFeedbackType } from '../types';

export const feedbackService = {
  async submitFeedback(payload: {
    sessionType: SessionFeedbackType;
    referenceId: string;
    sessionTitle: string;
    rating: number;
    feedbackText?: string;
  }): Promise<SessionFeedbackItem> {
    const { data } = await apiClient.post<SessionFeedbackItem>('/feedback', payload);
    return data;
  }
};
