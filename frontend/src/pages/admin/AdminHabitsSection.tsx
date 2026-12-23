import React, { useEffect, useState } from 'react';
import { CalendarDays, Edit3, PauseCircle, PlayCircle, Plus, Save, Trash2, X } from 'lucide-react';
import { adminService } from '../../services/adminService';
import type { HabitAdminItem, HabitOccurrenceType } from '../../types';

const DAY_BUTTONS = [
  { day: 1, label: 'Mon', short: 'M' },
  { day: 2, label: 'Tue', short: 'T' },
  { day: 3, label: 'Wed', short: 'W' },
  { day: 4, label: 'Thu', short: 'T' },
  { day: 5, label: 'Fri', short: 'F' },
  { day: 6, label: 'Sat', short: 'S' },
  { day: 7, label: 'Sun', short: 'S' }
];

interface HabitFormState {
  id?: string;
  title: string;
  description: string;
  occurrenceType: HabitOccurrenceType;
  specificDays: number[];
  targetPerWeek: number;
  displayOrder: number;
  active: boolean;
}

const DEFAULT_FORM: HabitFormState = {
  title: '',
  description: '',
  occurrenceType: 'SPECIFIC_DAYS',
  specificDays: [1, 2, 3, 4, 5, 6, 7],
  targetPerWeek: 3,
  displayOrder: 0,
  active: true
};

export function AdminHabitsSection() {
  const [habits, setHabits] = useState<HabitAdminItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<HabitFormState>(DEFAULT_FORM);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const load = () => {
    setLoading(true);
    setError('');
    adminService
      .getHabits()
      .then(setHabits)
      .catch(() => setError('Unable to load habits.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setForm({ ...DEFAULT_FORM, displayOrder: habits.length + 1 });
    setShowForm(true);
    setError('');
    setFeedback('');
  };

  const openEdit = (h: HabitAdminItem) => {
    setForm({
      id: h.id,
      title: h.title,
      description: h.description || '',
      occurrenceType: h.occurrenceType,
      specificDays: h.specificDays.length > 0 ? h.specificDays : [1, 2, 3, 4, 5, 6, 7],
      targetPerWeek: h.targetPerWeek || 3,
      displayOrder: h.displayOrder,
      active: h.active
    });
    setShowForm(true);
    setError('');
    setFeedback('');
  };

  const toggleDay = (day: number) => {
    setForm((prev) => {
      const exists = prev.specificDays.includes(day);
      const next = exists
        ? prev.specificDays.filter((d) => d !== day)
        : [...prev.specificDays, day].sort((a, b) => a - b);
      return { ...prev, specificDays: next };
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.occurrenceType === 'SPECIFIC_DAYS' && form.specificDays.length === 0) {
      setError('Select at least one day of the week.');
      return;
    }

    setSaving(true);
    setError('');
    setFeedback('');
    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim() || undefined,
        occurrenceType: form.occurrenceType,
        specificDays: form.occurrenceType === 'SPECIFIC_DAYS' ? form.specificDays : undefined,
        targetPerWeek: form.occurrenceType === 'TIMES_PER_WEEK' ? form.targetPerWeek : undefined,
        displayOrder: form.displayOrder,
        active: form.active
      };

      if (form.id) {
        await adminService.updateHabit(form.id, payload);
        setFeedback('Habit updated for all users.');
      } else {
        await adminService.createHabit(payload);
        setFeedback('Habit added to Today’s Plan for all users.');
      }
      setShowForm(false);
      setForm(DEFAULT_FORM);
      load();
    } catch {
      setError('Failed to save habit.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (h: HabitAdminItem) => {
    setError('');
    setFeedback('');
    try {
      await adminService.updateHabit(h.id, {
        title: h.title,
        description: h.description || undefined,
        occurrenceType: h.occurrenceType,
        specificDays: h.occurrenceType === 'SPECIFIC_DAYS' ? h.specificDays : undefined,
        targetPerWeek: h.occurrenceType === 'TIMES_PER_WEEK' ? h.targetPerWeek || 3 : undefined,
        displayOrder: h.displayOrder,
        active: !h.active
      });
      setFeedback(`Habit "${h.title}" ${!h.active ? 'activated' : 'paused'}.`);
      load();
    } catch {
      setError('Failed to update habit status.');
    }
  };

  const handleDelete = async (h: HabitAdminItem) => {
    if (!window.confirm(`Delete habit "${h.title}"? This removes it and its logs for all users.`)) {
      return;
    }
    setError('');
    setFeedback('');
    try {
      await adminService.deleteHabit(h.id);
      setFeedback(`Habit "${h.title}" deleted.`);
      load();
    } catch {
      setError('Failed to delete habit.');
    }
  };

  const formatOccurrence = (h: HabitAdminItem) => {
    if (h.occurrenceType === 'TIMES_PER_WEEK') {
      return `${h.targetPerWeek ?? 1} ${h.targetPerWeek === 1 ? 'day' : 'days'} / week`;
    }
    if (h.specificDays.length === 7) return 'Every day';
    return h.specificDays
      .map((d) => DAY_BUTTONS.find((b) => b.day === d)?.label || '')
      .filter(Boolean)
      .join(', ');
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display font-bold text-base text-[#111315]">Common Habit Tracker</h2>
          <p className="text-xs text-slate-500">
            Habits managed here appear in every user&apos;s Today&apos;s Plan checklist.
          </p>
        </div>
        {!showForm && (
          <button
            type="button"
            onClick={openCreate}
            className="wellness-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" /> Add Habit
          </button>
        )}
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
        <form onSubmit={handleSave} className="wellness-card p-5 space-y-3.5">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-sm text-[#111315]">
              {form.id ? 'Edit Habit' : 'New Common Habit'}
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              aria-label="Close form"
              className="text-slate-400 hover:text-slate-600"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <input
            type="text"
            required
            maxLength={160}
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="wellness-input"
            placeholder="Habit title (e.g., Hydrate 3L Water)"
          />

          <input
            type="text"
            maxLength={400}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="wellness-input"
            placeholder="Short guidance or subtitle (optional)"
          />

          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-600">Occurrence Schedule</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setForm({ ...form, occurrenceType: 'SPECIFIC_DAYS' })}
                className={`rounded-2xl py-2.5 px-3 text-xs font-bold border transition ${
                  form.occurrenceType === 'SPECIFIC_DAYS'
                    ? 'bg-[#111315] text-white border-[#111315]'
                    : 'bg-[#F7F8F5] text-slate-600 border-slate-200'
                }`}
              >
                Specific Days
              </button>
              <button
                type="button"
                onClick={() => setForm({ ...form, occurrenceType: 'TIMES_PER_WEEK' })}
                className={`rounded-2xl py-2.5 px-3 text-xs font-bold border transition ${
                  form.occurrenceType === 'TIMES_PER_WEEK'
                    ? 'bg-[#111315] text-white border-[#111315]'
                    : 'bg-[#F7F8F5] text-slate-600 border-slate-200'
                }`}
              >
                Days Per Week
              </button>
            </div>
          </div>

          {form.occurrenceType === 'SPECIFIC_DAYS' ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">Select days</span>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, specificDays: [1, 2, 3, 4, 5, 6, 7] })}
                  className="text-[11px] font-bold text-emerald-700 hover:underline"
                >
                  Every day
                </button>
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {DAY_BUTTONS.map((b) => {
                  const selected = form.specificDays.includes(b.day);
                  return (
                    <button
                      key={b.day}
                      type="button"
                      onClick={() => toggleDay(b.day)}
                      className={`py-2 rounded-xl text-xs font-bold transition border ${
                        selected
                          ? 'bg-lime-500 text-white border-lime-500 shadow-sm'
                          : 'bg-white text-slate-600 border-slate-200'
                      }`}
                    >
                      {b.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-500">
                Target days per week (Mon–Sun)
              </label>
              <div className="grid grid-cols-7 gap-1.5">
                {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setForm({ ...form, targetPerWeek: n })}
                    className={`py-2 rounded-xl text-xs font-bold transition border ${
                      form.targetPerWeek === n
                        ? 'bg-lime-500 text-white border-lime-500 shadow-sm'
                        : 'bg-white text-slate-600 border-slate-200'
                    }`}
                  >
                    {n}x
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center justify-between gap-3 pt-1">
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-600">
              Order:
              <input
                type="number"
                min={0}
                value={form.displayOrder}
                onChange={(e) => setForm({ ...form, displayOrder: Number(e.target.value) || 0 })}
                className="wellness-input w-20 py-1.5"
              />
            </label>
            <button
              type="submit"
              disabled={saving}
              className="wellness-btn-primary px-5 py-2.5 text-xs inline-flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" /> {saving ? 'Saving...' : 'Save Habit'}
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
      ) : habits.length === 0 ? (
        <div className="wellness-card p-8 text-center text-sm text-slate-500">
          No habits configured yet. Click &ldquo;Add Habit&rdquo; to create one for all users.
        </div>
      ) : (
        <div className="space-y-2.5">
          {habits.map((h) => (
            <div
              key={h.id}
              className={`wellness-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                !h.active ? 'opacity-65' : ''
              }`}
            >
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-display font-bold text-sm text-[#111315]">{h.title}</span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#E9F5D0] text-lime-950 px-2.5 py-0.5 text-[11px] font-bold">
                    <CalendarDays className="w-3 h-3" /> {formatOccurrence(h)}
                  </span>
                  {!h.active && (
                    <span className="rounded-full bg-slate-200 text-slate-600 px-2 py-0.5 text-[10px] font-bold">
                      Paused
                    </span>
                  )}
                </div>
                {h.description && <p className="text-xs text-slate-500">{h.description}</p>}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleToggleActive(h)}
                  className="rounded-full bg-[#F2F4EE] hover:bg-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 inline-flex items-center gap-1"
                  title={h.active ? 'Pause habit' : 'Activate habit'}
                >
                  {h.active ? <PauseCircle className="w-3.5 h-3.5" /> : <PlayCircle className="w-3.5 h-3.5" />}
                  {h.active ? 'Pause' : 'Resume'}
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(h)}
                  className="rounded-full bg-[#F2F4EE] hover:bg-slate-200 px-3 py-1.5 text-xs font-semibold text-[#111315] inline-flex items-center gap-1"
                >
                  <Edit3 className="w-3.5 h-3.5" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(h)}
                  className="rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
