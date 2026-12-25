import React, { useEffect, useRef, useState } from 'react';
import { Image as ImageIcon, Loader2, Upload } from 'lucide-react';
import axios from 'axios';
import { mediaService } from '../../services/mediaService';
import { normalizeThumbnailInput, resolveMediaUrl } from '../../utils/mediaUrl';
import type { ApiErrorPayload } from '../../types';

interface ThumbnailFieldProps {
  value: string;
  onChange: (nextUrl: string) => void;
  placeholder?: string;
  className?: string;
}

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif'
]);

export function ThumbnailField({
  value,
  onChange,
  placeholder = 'Thumbnail URL or upload a picture',
  className = ''
}: ThumbnailFieldProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [previewFailed, setPreviewFailed] = useState(false);

  const previewUrl = resolveMediaUrl(value);

  useEffect(() => {
    setPreviewFailed(false);
  }, [previewUrl]);

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadError('');
    if (!ALLOWED_MIME_TYPES.has(file.type.toLowerCase())) {
      setUploadError('Please choose a JPEG, PNG, WebP, or GIF image.');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setUploadError('Image must be 5 MB or smaller.');
      return;
    }

    setUploading(true);
    try {
      const uploaded = await mediaService.uploadImage(file);
      onChange(uploaded.url);
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.data) {
        setUploadError((err.response.data as ApiErrorPayload).message || 'Image upload failed.');
      } else {
        setUploadError('Image upload failed. Please try again.');
      }
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className={`space-y-2 ${className}`}>
      <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
        <div className="h-14 w-20 rounded-xl overflow-hidden border border-[#111315]/30 bg-[#F2F4EE] flex items-center justify-center shrink-0">
          {previewUrl && !previewFailed ? (
            <img
              src={previewUrl}
              alt="Placeholder preview"
              onError={() => setPreviewFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <ImageIcon className="w-5 h-5 text-slate-400" />
          )}
        </div>

        <div className="flex-1 flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            required
            value={value}
            onChange={(e) => onChange(normalizeThumbnailInput(e.target.value))}
            placeholder={placeholder}
            className="wellness-input flex-1"
          />

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={handleFileSelected}
            className="hidden"
          />

          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="rounded-2xl bg-[#111315] hover:bg-black text-white px-4 py-3 text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 transition disabled:opacity-60"
          >
            {uploading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" /> Uploading...
              </>
            ) : (
              <>
                <Upload className="w-3.5 h-3.5 text-lime-300" /> Upload Picture
              </>
            )}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 px-1">
        <span>Upload JPG, PNG, WebP, GIF (max 5 MB) or paste an image / Google Drive link.</span>
        {previewFailed && value.trim() && (
          <span className="text-amber-700 font-semibold">
            Preview could not load — check that the link is public.
          </span>
        )}
      </div>

      {uploadError && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700">
          {uploadError}
        </div>
      )}
    </div>
  );
}
