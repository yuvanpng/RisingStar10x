import React, { useEffect, useState } from 'react';
import { Archive, Edit3, Plus, Save, X } from 'lucide-react';
import axios from 'axios';
import { contentService } from '../../services/contentService';
import { masteryService } from '../../services/masteryService';
import { ThumbnailField } from '../../components/admin/ThumbnailField';
import { resolveMediaUrl } from '../../utils/mediaUrl';
import type {
  AdminMasterySession,
  ApiErrorPayload,
  CategoryEntity,
  ContentItemDetail,
  MediaType,
  PublicationStatus
} from '../../types';

export function AdminContentSection() {
  const [categories, setCategories] = useState<CategoryEntity[]>([]);
  const [items, setItems] = useState<ContentItemDetail[]>([]);
  const [masterySessions, setMasterySessions] = useState<AdminMasterySession[]>([]);
  const [filterCategoryId, setFilterCategoryId] = useState('');
  const [filterStatus, setFilterStatus] = useState<PublicationStatus | ''>('');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingKind, setEditingKind] = useState<'CONTENT' | 'MASTERY'>('CONTENT');
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    categoryId: '',
    sessionNumber: 1,
    title: '',
    shortDescription: '',
    detailedDescription: '',
    educationalText: '',
    mediaType: 'IMAGE_PLACEHOLDER' as MediaType,
    thumbnailUrl: '',
    videoUrl: '',
    supportingResources: '',
    displayOrder: 1,
    publicationStatus: 'PUBLISHED' as PublicationStatus
  });

  const selectedFilterCategory = categories.find((c) => c.id === filterCategoryId);
  const isMasteryFilter = selectedFilterCategory?.moduleType === 'MASTERY';
  const formCategory = categories.find((c) => c.id === form.categoryId);
  const isMasteryForm = editingId ? editingKind === 'MASTERY' : formCategory?.moduleType === 'MASTERY';

  const loadCategories = async () => {
    try {
      const cats = await contentService.getAdminCategories();
      setCategories(cats);
      if (cats.length > 0 && !form.categoryId) {
        setForm((f) => ({ ...f, categoryId: cats[0].id }));
      }
    } catch {
      // Handled by content load error if backend unreachable
    }
  };

  const loadContent = async () => {
    setLoading(true);
    setError('');
    try {
      if (isMasteryFilter && selectedFilterCategory) {
        const sessions = await masteryService.getAdminSessions(
          selectedFilterCategory.slug,
          filterStatus || undefined
        );
        setMasterySessions(sessions);
        setItems([]);
        setTotalPages(0);
      } else {
        const [contentRes, sessionsRes] = await Promise.all([
          contentService.getAdminContent(
            filterCategoryId || undefined,
            filterStatus || undefined,
            page,
            15
          ),
          !filterCategoryId && page === 0
            ? masteryService.getAdminSessions(undefined, filterStatus || undefined)
            : Promise.resolve([])
        ]);
        setItems(contentRes.content);
        setTotalPages(contentRes.totalPages);
        setMasterySessions(sessionsRes);
      }
    } catch {
      setError('Unable to load content items.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  useEffect(() => {
    loadContent();
  }, [filterCategoryId, filterStatus, page, categories.length]);

  const openCreate = () => {
    const defaultCategoryId = filterCategoryId || categories[0]?.id || '';
    const defaultCat = categories.find((c) => c.id === defaultCategoryId);
    const nextOrder =
      defaultCat?.moduleType === 'MASTERY'
        ? masterySessions.filter((s) => s.courseSlug === defaultCat.slug).length + 1
        : 1;

    setEditingId(null);
    setEditingKind(defaultCat?.moduleType === 'MASTERY' ? 'MASTERY' : 'CONTENT');
    setForm({
      categoryId: defaultCategoryId,
      sessionNumber: nextOrder,
      title: '',
      shortDescription: '',
      detailedDescription: '',
      educationalText: '',
      mediaType: 'IMAGE_PLACEHOLDER',
      thumbnailUrl: 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&w=900&q=80',
      videoUrl: '',
      supportingResources: '',
      displayOrder: nextOrder,
      publicationStatus: 'PUBLISHED'
    });
    setShowForm(true);
    setFeedback('');
    setError('');
  };

  const openEdit = (item: ContentItemDetail) => {
    setEditingId(item.id);
    setEditingKind('CONTENT');
    setForm({
      categoryId: item.categoryId,
      sessionNumber: 1,
      title: item.title,
      shortDescription: item.shortDescription,
      detailedDescription: item.detailedDescription,
      educationalText: item.educationalText,
      mediaType: item.mediaType,
      thumbnailUrl: item.thumbnailUrl,
      videoUrl: item.videoUrl || '',
      supportingResources: item.supportingResources || '',
      displayOrder: item.displayOrder,
      publicationStatus: item.publicationStatus
    });
    setShowForm(true);
    setFeedback('');
    setError('');
  };

  const openEditMasterySession = (session: AdminMasterySession) => {
    const matchingCategory = categories.find((c) => c.slug === session.courseSlug);
    setEditingId(session.id);
    setEditingKind('MASTERY');
    setForm({
      categoryId: matchingCategory?.id || categories[0]?.id || '',
      sessionNumber: session.sessionNumber,
      title: session.title,
      shortDescription: session.description,
      detailedDescription: session.description,
      educationalText: session.educationalText,
      mediaType: session.mediaType,
      thumbnailUrl: session.thumbnailUrl,
      videoUrl: session.videoUrl || '',
      supportingResources: '',
      displayOrder: session.displayOrder,
      publicationStatus: session.publicationStatus
    });
    setShowForm(true);
    setFeedback('');
    setError('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setFeedback('');
    try {
      if (isMasteryForm && formCategory) {
        const masteryPayload = {
          courseSlug: formCategory.slug,
          sessionNumber: form.sessionNumber,
          title: form.title,
          description: form.shortDescription,
          educationalText: form.educationalText,
          mediaType: form.mediaType,
          thumbnailUrl: form.thumbnailUrl,
          videoUrl: form.videoUrl.trim() || undefined,
          displayOrder: form.displayOrder,
          publicationStatus: form.publicationStatus
        };
        if (editingId) {
          await masteryService.updateAdminSession(editingId, masteryPayload);
          setFeedback('Mastery session updated.');
        } else {
          await masteryService.createAdminSession(masteryPayload);
          setFeedback('Mastery session created.');
        }
      } else {
        const payload = {
          ...form,
          videoUrl: form.videoUrl.trim() || undefined,
          supportingResources: form.supportingResources.trim() || undefined
        };
        if (editingId) {
          await contentService.updateContent(editingId, payload);
          setFeedback('Content item updated.');
        } else {
          await contentService.createContent(payload);
          setFeedback('Content item created.');
        }
      }
      setShowForm(false);
      await loadContent();
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.data) {
        setError((err.response.data as ApiErrorPayload).message || 'Failed to save content.');
      } else {
        setError('Failed to save content.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleArchive = async (id: string) => {
    setError('');
    setFeedback('');
    try {
      await contentService.archiveContent(id);
      setFeedback('Content item archived.');
      await loadContent();
    } catch {
      setError('Failed to archive content item.');
    }
  };

  const handleArchiveMasterySession = async (id: string) => {
    setError('');
    setFeedback('');
    try {
      await masteryService.archiveAdminSession(id);
      setFeedback('Mastery session archived.');
      await loadContent();
    } catch {
      setError('Failed to archive mastery session.');
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-col sm:flex-row gap-2 justify-between">
        <div className="flex flex-col sm:flex-row gap-2 flex-1">
          <select
            value={filterCategoryId}
            onChange={(e) => {
              setPage(0);
              setFilterCategoryId(e.target.value);
            }}
            className="wellness-input bg-white border border-slate-200 sm:w-52"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            value={filterStatus}
            onChange={(e) => {
              setPage(0);
              setFilterStatus(e.target.value as PublicationStatus | '');
            }}
            className="wellness-input bg-white border border-slate-200 sm:w-44"
          >
            <option value="">All Statuses</option>
            <option value="PUBLISHED">Published</option>
            <option value="DRAFT">Draft</option>
            <option value="ARCHIVED">Archived</option>
          </select>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="wellness-btn-primary px-4 py-2.5 text-xs inline-flex items-center justify-center gap-1.5"
        >
          <Plus className="w-4 h-4" /> {isMasteryFilter ? 'New Session' : 'New Content'}
        </button>
      </div>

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

      {showForm && (
        <form onSubmit={handleSave} className="wellness-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-sm text-[#111315]">
              {editingId
                ? isMasteryForm
                  ? 'Edit Mastery Session'
                  : 'Edit Content Item'
                : isMasteryForm
                  ? 'Create Mastery Session'
                  : 'Create Content Item'}
            </h3>
            <button type="button" onClick={() => setShowForm(false)} aria-label="Close form" className="text-slate-400">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <select
              required
              disabled={Boolean(editingId)}
              value={form.categoryId}
              onChange={(e) => {
                const nextCatId = e.target.value;
                const nextCat = categories.find((c) => c.id === nextCatId);
                const nextOrder =
                  nextCat?.moduleType === 'MASTERY'
                    ? masterySessions.filter((s) => s.courseSlug === nextCat.slug).length + 1
                    : form.displayOrder;
                setForm({
                  ...form,
                  categoryId: nextCatId,
                  sessionNumber: nextOrder,
                  displayOrder: nextOrder
                });
              }}
              className="wellness-input disabled:opacity-60"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <select
              value={form.publicationStatus}
              onChange={(e) => setForm({ ...form, publicationStatus: e.target.value as PublicationStatus })}
              className="wellness-input"
            >
              <option value="PUBLISHED">Published</option>
              <option value="DRAFT">Draft</option>
              <option value="ARCHIVED">Archived</option>
            </select>
          </div>
          {isMasteryForm && (
            <div className="flex items-center gap-2.5">
              <label className="text-xs font-semibold text-slate-500">Session #</label>
              <input
                type="number"
                min={1}
                required
                value={form.sessionNumber}
                onChange={(e) =>
                  setForm({ ...form, sessionNumber: Math.max(1, Number(e.target.value) || 1) })
                }
                className="wellness-input w-24"
              />
            </div>
          )}
          <input
            type="text"
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="Title"
            className="wellness-input"
          />
          <input
            type="text"
            required
            value={form.shortDescription}
            onChange={(e) => setForm({ ...form, shortDescription: e.target.value })}
            placeholder={isMasteryForm ? 'Session description' : 'Short description'}
            className="wellness-input"
          />
          {!isMasteryForm && (
            <textarea
              rows={2}
              required
              value={form.detailedDescription}
              onChange={(e) => setForm({ ...form, detailedDescription: e.target.value })}
              placeholder="Detailed description"
              className="wellness-input"
            />
          )}
          <textarea
            rows={3}
            required
            value={form.educationalText}
            onChange={(e) => setForm({ ...form, educationalText: e.target.value })}
            placeholder="Educational guide text"
            className="wellness-input"
          />
          {!isMasteryForm && (
            <textarea
              rows={2}
              value={form.supportingResources}
              onChange={(e) => setForm({ ...form, supportingResources: e.target.value })}
              placeholder="Supporting resources (optional links or notes)"
              className="wellness-input"
            />
          )}
          <div className="grid grid-cols-1 gap-2.5">
            <select
              value={form.mediaType}
              onChange={(e) => setForm({ ...form, mediaType: e.target.value as MediaType })}
              className="wellness-input"
            >
              <option value="IMAGE_PLACEHOLDER">Image Placeholder</option>
              <option value="VIDEO">Video</option>
            </select>
            <ThumbnailField
              value={form.thumbnailUrl}
              onChange={(nextUrl) => setForm({ ...form, thumbnailUrl: nextUrl })}
              placeholder="Thumbnail / placeholder image URL or upload"
            />
          </div>
          {form.mediaType === 'VIDEO' && (
            <input
              type="url"
              value={form.videoUrl}
              onChange={(e) => setForm({ ...form, videoUrl: e.target.value })}
              placeholder="Video URL (YouTube or MP4)"
              className="wellness-input"
            />
          )}
          <div className="flex items-center gap-2.5">
            <label className="text-xs font-semibold text-slate-500">Order</label>
            <input
              type="number"
              min={1}
              value={form.displayOrder}
              onChange={(e) => setForm({ ...form, displayOrder: Math.max(1, Number(e.target.value) || 1) })}
              className="wellness-input w-24"
            />
            <button
              type="submit"
              disabled={saving}
              className="ml-auto wellness-btn-primary px-5 py-2.5 text-xs inline-flex items-center gap-1.5 disabled:opacity-60"
            >
              <Save className="w-3.5 h-3.5" /> {saving ? 'Saving...' : 'Save Content'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="space-y-2.5">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 rounded-[24px] bg-slate-200/70 animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 && masterySessions.length === 0 ? (
        <div className="wellness-card p-8 text-center text-sm text-slate-500">No content items found.</div>
      ) : (
        <>
          {masterySessions.map((session) => (
            <div key={session.id} className="wellness-card p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <img src={resolveMediaUrl(session.thumbnailUrl)} alt={session.title} className="h-12 w-16 rounded-xl object-cover shrink-0" />
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-700 bg-[#F2F4EE] px-2 py-0.5 rounded-full">
                      {session.courseTitle} · Session {session.sessionNumber}
                    </span>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-full">
                      {session.publicationStatus}
                    </span>
                  </div>
                  <p className="font-bold text-sm text-[#111315] truncate mt-1">{session.title}</p>
                  <p className="text-xs text-slate-500 truncate">{session.description}</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => openEditMasterySession(session)}
                  className="p-2 rounded-full bg-[#F2F4EE] hover:bg-lime-100 text-slate-700"
                  aria-label="Edit mastery session"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                {session.publicationStatus !== 'ARCHIVED' && (
                  <button
                    type="button"
                    onClick={() => handleArchiveMasterySession(session.id)}
                    className="p-2 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700"
                    aria-label="Archive mastery session"
                  >
                    <Archive className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}

          {items.map((item) => (
            <div key={item.id} className="wellness-card p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <img src={resolveMediaUrl(item.thumbnailUrl)} alt={item.title} className="h-12 w-16 rounded-xl object-cover shrink-0" />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-700 bg-[#F2F4EE] px-2 py-0.5 rounded-full">
                      {item.categoryName}
                    </span>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-full">
                      {item.publicationStatus}
                    </span>
                  </div>
                  <p className="font-bold text-sm text-[#111315] truncate mt-1">{item.title}</p>
                  <p className="text-xs text-slate-500 truncate">{item.shortDescription}</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => openEdit(item)}
                  className="p-2 rounded-full bg-[#F2F4EE] hover:bg-lime-100 text-slate-700"
                  aria-label="Edit content"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                {item.publicationStatus !== 'ARCHIVED' && (
                  <button
                    type="button"
                    onClick={() => handleArchive(item.id)}
                    className="p-2 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700"
                    aria-label="Archive content"
                  >
                    <Archive className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <button
            type="button"
            disabled={page <= 0}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            className="rounded-full bg-white border border-slate-200 px-4 py-2 text-xs font-semibold disabled:opacity-50"
          >
            Previous
          </button>
          <span className="text-xs text-slate-500">
            Page {page + 1} of {totalPages}
          </span>
          <button
            type="button"
            disabled={page + 1 >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="rounded-full bg-white border border-slate-200 px-4 py-2 text-xs font-semibold disabled:opacity-50"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}

