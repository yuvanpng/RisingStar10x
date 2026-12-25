import { apiClient } from './apiClient';
import type {
  CategoryEntity,
  ContentItemDetail,
  ContentItemSummary,
  MediaType,
  PageResponse,
  PublicationStatus
} from '../types';

export interface CreateCategoryPayload extends UpdateCategoryPayload {
  slug?: string;
  moduleType: 'STATIC' | 'MASTERY';
}

export interface UpdateCategoryPayload {
  name: string;
  description: string;
  thumbnailUrl: string;
  accentColor: string;
  displayOrder: number;
  locked: boolean;
}

export interface UpsertContentPayload {
  categoryId: string;
  title: string;
  shortDescription: string;
  detailedDescription: string;
  educationalText: string;
  mediaType: MediaType;
  thumbnailUrl: string;
  videoUrl?: string;
  supportingResources?: string;
  displayOrder: number;
  publicationStatus: PublicationStatus;
}

export const contentService = {
  async getCategoryContent(slug: string, page = 0, size = 20): Promise<PageResponse<ContentItemSummary>> {
    const { data } = await apiClient.get<PageResponse<ContentItemSummary>>(`/categories/${slug}/content`, {
      params: { page, size }
    });
    return data;
  },

  async getContentDetail(contentId: string): Promise<ContentItemDetail> {
    const { data } = await apiClient.get<ContentItemDetail>(`/content/${contentId}`);
    return data;
  },

  // Admin
  async getAdminCategories(): Promise<CategoryEntity[]> {
    const { data } = await apiClient.get<CategoryEntity[]>('/admin/content/categories');
    return data;
  },

  async createCategory(payload: CreateCategoryPayload): Promise<CategoryEntity> {
    const { data } = await apiClient.post<CategoryEntity>('/admin/content/categories', payload);
    return data;
  },

  async updateCategory(categoryId: string, payload: UpdateCategoryPayload): Promise<CategoryEntity> {
    const { data } = await apiClient.put<CategoryEntity>(`/admin/content/categories/${categoryId}`, payload);
    return data;
  },

  async setCategoryLock(categoryId: string, locked: boolean): Promise<CategoryEntity> {
    const { data } = await apiClient.patch<CategoryEntity>(`/admin/content/categories/${categoryId}/lock`, { locked });
    return data;
  },

  async deleteCategory(categoryId: string): Promise<void> {
    await apiClient.delete(`/admin/content/categories/${categoryId}`);
  },

  async getAdminContent(categoryId?: string, status?: PublicationStatus, page = 0, size = 30): Promise<PageResponse<ContentItemDetail>> {
    const { data } = await apiClient.get<PageResponse<ContentItemDetail>>('/admin/content', {
      params: { categoryId: categoryId || undefined, status, page, size }
    });
    return data;
  },

  async createContent(payload: UpsertContentPayload): Promise<ContentItemDetail> {
    const { data } = await apiClient.post<ContentItemDetail>('/admin/content', payload);
    return data;
  },

  async updateContent(contentId: string, payload: UpsertContentPayload): Promise<ContentItemDetail> {
    const { data } = await apiClient.put<ContentItemDetail>(`/admin/content/${contentId}`, payload);
    return data;
  },

  async archiveContent(contentId: string): Promise<void> {
    await apiClient.delete(`/admin/content/${contentId}`);
  }
};
