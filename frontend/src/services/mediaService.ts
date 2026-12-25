import { apiClient } from './apiClient';

export interface UploadedImageResponse {
  id: string;
  url: string;
  originalFilename: string;
  contentType: string;
  sizeBytes: number;
}

export const mediaService = {
  async uploadImage(file: File): Promise<UploadedImageResponse> {
    const formData = new FormData();
    formData.append('file', file);
    const { data } = await apiClient.post<UploadedImageResponse>('/admin/media/images', formData, {
      headers: {
        'Content-Type': undefined
      }
    });
    return data;
  }
};
