import { apiClient } from './apiClient';
import type { AuthResponse, CoachApOptionsResponse, UserProfile } from '../types';

export interface SignupPayload {
  fullName: string;
  username: string;
  email: string;
  coachName: string;
  apName: string;
  password: string;
  confirmPassword: string;
  acceptTerms: boolean;
}

export const authService = {
  async getRegistrationOptions(): Promise<CoachApOptionsResponse> {
    const { data } = await apiClient.get<CoachApOptionsResponse>('/auth/coaches-aps');
    return data;
  },

  async signup(payload: SignupPayload): Promise<UserProfile> {
    const { data } = await apiClient.post<UserProfile>('/auth/signup', payload);
    return data;
  },

  async verifyEmail(email: string, otp: string): Promise<UserProfile> {
    const { data } = await apiClient.post<UserProfile>('/auth/verify-email', { email, otp });
    return data;
  },

  async resendVerification(email: string): Promise<{ message: string }> {
    const { data } = await apiClient.post<{ message: string }>('/auth/resend-verification', { email });
    return data;
  },

  async login(identifier: string, password: string): Promise<AuthResponse> {
    const { data } = await apiClient.post<AuthResponse>('/auth/login', { identifier, password });
    return data;
  },

  async forgotPassword(identifier: string): Promise<{ message: string }> {
    const { data } = await apiClient.post<{ message: string }>('/auth/forgot-password', { identifier });
    return data;
  },

  async resetPassword(token: string, newPassword: string, confirmPassword: string): Promise<{ message: string }> {
    const { data } = await apiClient.post<{ message: string }>('/auth/reset-password', {
      token,
      newPassword,
      confirmPassword
    });
    return data;
  },

  async getMe(): Promise<UserProfile> {
    const { data } = await apiClient.get<UserProfile>('/users/me');
    return data;
  },

  async updateProfile(fullName: string): Promise<UserProfile> {
    const { data } = await apiClient.put<UserProfile>('/users/me/profile', { fullName });
    return data;
  },

  async logout(): Promise<void> {
    await apiClient.post('/auth/logout');
  }
};
