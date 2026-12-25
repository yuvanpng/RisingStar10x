const RAW_API_BASE = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/+$/, '');

function extractGoogleDriveFileId(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    if (!parsed.hostname.includes('drive.google.com') && !parsed.hostname.includes('docs.google.com')) {
      return null;
    }
    const fileMatch = parsed.pathname.match(/\/file\/d\/([^/]+)/);
    if (fileMatch?.[1]) {
      return fileMatch[1];
    }
    const idParam = parsed.searchParams.get('id');
    if (idParam) {
      return idParam;
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Normalizes pasted thumbnail inputs (e.g., converts Google Drive share links into direct image URLs).
 */
export function normalizeThumbnailInput(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  const driveId = extractGoogleDriveFileId(trimmed);
  if (driveId) {
    return `https://drive.google.com/thumbnail?id=${encodeURIComponent(driveId)}&sz=w1600`;
  }
  return trimmed;
}

/**
 * Resolves relative `/api/...` media paths against `VITE_API_BASE_URL` and converts Drive share links.
 */
export function resolveMediaUrl(rawUrl?: string | null): string {
  if (!rawUrl) return '';
  const normalized = normalizeThumbnailInput(rawUrl);
  if (!normalized) return '';

  if (normalized.startsWith('/api/')) {
    if (RAW_API_BASE === '/api') {
      return normalized;
    }
    const baseWithoutApi = RAW_API_BASE.endsWith('/api')
      ? RAW_API_BASE.slice(0, -4)
      : RAW_API_BASE;
    return `${baseWithoutApi}${normalized}`;
  }

  return normalized;
}
