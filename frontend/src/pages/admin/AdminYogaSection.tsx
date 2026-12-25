import React, { useEffect, useState } from 'react';
import { Edit3, Save, X } from 'lucide-react';
import { adminService } from '../../services/adminService';
import { ThumbnailField } from '../../components/admin/ThumbnailField';
import { resolveMediaUrl } from '../../utils/mediaUrl';
import type { MediaType, YogaScheduleItem } from '../../types';

const WEEKDAYS = ['', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export function AdminYogaSection() {
  const [schedules, setSchedules] = useState<YogaScheduleItem[]>([]);
  const [editing, setEditing] = useState<YogaScheduleItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const load = () => {
    setLoading(true);
    setError('');
    adminService
      .getYogaSchedules()
      .then(setSchedules)
      .catch(() => setError('Unable to load Yoga schedules.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setError('');
    setFeedback('');
    try {
      await adminService.updateYogaSchedule(editing.weekday, {
        title: editing.title,
        description: editing.description,
        educationalText: editing.educationalText,
        mediaType: editing.mediaType,
        thumbnailUrl: editing.thumbnailUrl,
        videoUrl: editing.videoUrl?.trim() || undefined
      });
      setEditing(null);
      setFeedback('Yoga schedule updated.');
      load();
    } catch {
      setError('Failed to update Yoga schedule.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-3">
      {feedback && (
        <div className="rounded-2xl bg-[#E9F5D0] border border-lime-300 px-4 py-2.5 text-xs font-semibold text-lime-950">
          {feedback}
        </div>
      )}
      {error && (
        <div className="rounded-2xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-xs font-semibold text-rose-700">
          {error}
        </div>
      )}
      {editing && (
        <form onSubmit={handleSave} className="wellness-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-sm text-[#111315]">
              Edit {WEEKDAYS[editing.weekday]} Yoga
            </h3>
            <button type="button" onClick={() => setEditing(null)} aria-label="Close editor" className="text-slate-400">
              <X className="w-4 h-4" />
            </button>
          </div>
          <input
            type="text"
            required
            value={editing.title}
            onChange={(e) => setEditing({ ...editing, title: e.target.value })}
            className="wellness-input"
            placeholder="Session title"
          />
          <input
            type="text"
            required
            value={editing.description}
            onChange={(e) => setEditing({ ...editing, description: e.target.value })}
            className="wellness-input"
            placeholder="Short description"
          />
          <textarea
            rows={2}
            required
            value={editing.educationalText}
            onChange={(e) => setEditing({ ...editing, educationalText: e.target.value })}
            className="wellness-input"
            placeholder="Guidance instructions"
          />
          <div className="grid grid-cols-1 gap-2.5">
            <select
              value={editing.mediaType}
              onChange={(e) => setEditing({ ...editing, mediaType: e.target.value as MediaType })}
              className="wellness-input"
            >
              <option value="IMAGE_PLACEHOLDER">Image Placeholder</option>
              <option value="VIDEO">Video</option>
            </select>
            <ThumbnailField
              value={editing.thumbnailUrl}
              onChange={(nextUrl) => setEditing({ ...editing, thumbnailUrl: nextUrl })}
              placeholder="Thumbnail / placeholder image URL or upload"
            />
          </div>
          {editing.mediaType === 'VIDEO' && (
            <input
              type="url"
              value={editing.videoUrl || ''}
              onChange={(e) => setEditing({ ...editing, videoUrl: e.target.value })}
              className="wellness-input"
              placeholder="Video URL (YouTube or MP4)"
            />
          )}
          <button type="submit" disabled={saving} className="wellness-btn-primary px-5 py-2.5 text-xs inline-flex items-center gap-1.5 disabled:opacity-60">
            <Save className="w-3.5 h-3.5" /> {saving ? 'Saving...' : 'Save Schedule'}
          </button>
        </form>
      )}

      {loading ? (
        <div className="space-y-2.5">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 rounded-[24px] bg-slate-200/70 animate-pulse" />
          ))}
        </div>
      ) : (
        schedules.map((s) => (
        <div key={s.id} className="wellness-card p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img src={resolveMediaUrl(s.thumbnailUrl)} alt={s.title} className="h-12 w-16 rounded-xl object-cover shrink-0" />
            <div className="min-w-0">
              <span className="text-[10px] font-bold uppercase tracking-wider text-lime-800 bg-lime-100 px-2 py-0.5 rounded-full">
                {WEEKDAYS[s.weekday]}
              </span>
              <p className="font-bold text-sm text-[#111315] truncate mt-1">{s.title}</p>
              <p className="text-xs text-slate-500 truncate">{s.description}</p>
            </div>
          </div>
          <button
            onClick={() => setEditing(s)}
            className="p-2 rounded-full bg-[#F2F4EE] hover:bg-lime-100 text-slate-700 shrink-0"
            aria-label="Edit schedule"
          >
            <Edit3 className="w-4 h-4" />
          </button>
        </div>
        ))
      )}
    </div>
  );
}
