import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Users } from 'lucide-react';
import axios from 'axios';
import { adminService } from '../../services/adminService';
import type { ApiErrorPayload, CoachApItem, CoachApType } from '../../types';

export function AdminCoachesApsSection() {
  const [coaches, setCoaches] = useState<CoachApItem[]>([]);
  const [aps, setAps] = useState<CoachApItem[]>([]);
  const [coachName, setCoachName] = useState('');
  const [apName, setApName] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await adminService.getCoachesAndAps();
      setCoaches(data.coaches);
      setAps(data.aps);
    } catch {
      setError('Unable to load coaches and APs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleAdd = async (e: React.FormEvent, type: CoachApType) => {
    e.preventDefault();
    const rawName = type === 'COACH' ? coachName : apName;
    const trimmed = rawName.trim();
    if (!trimmed) return;

    setBusy(true);
    setError('');
    setFeedback('');
    try {
      await adminService.createCoachOrAp(type, trimmed);
      if (type === 'COACH') setCoachName('');
      else setApName('');
      setFeedback(`${type === 'COACH' ? 'Coach' : 'AP'} "${trimmed}" added.`);
      await load();
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.data) {
        setError((err.response.data as ApiErrorPayload).message || 'Unable to add entry.');
      } else {
        setError('Unable to add entry.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (item: CoachApItem) => {
    setBusy(true);
    setError('');
    setFeedback('');
    try {
      await adminService.deleteCoachOrAp(item.id);
      setFeedback(`${item.type === 'COACH' ? 'Coach' : 'AP'} "${item.name}" removed.`);
      await load();
    } catch {
      setError('Unable to remove entry.');
    } finally {
      setBusy(false);
    }
  };

  const renderColumn = (
    title: string,
    type: CoachApType,
    items: CoachApItem[],
    inputValue: string,
    setInputValue: (val: string) => void,
    placeholder: string
  ) => (
    <div className="wellness-card p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-emerald-700" />
          <h3 className="font-display font-bold text-sm text-[#111315]">{title}</h3>
        </div>
        <span className="rounded-full bg-[#F2F4EE] px-2.5 py-0.5 text-xs font-semibold text-slate-600">
          {items.length}
        </span>
      </div>

      <form onSubmit={(e) => handleAdd(e, type)} className="flex gap-2">
        <input
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          placeholder={placeholder}
          maxLength={120}
          className="wellness-input flex-1 bg-white border border-slate-200 text-sm"
        />
        <button
          type="submit"
          disabled={busy || !inputValue.trim()}
          className="wellness-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5 shrink-0 disabled:opacity-50"
        >
          <Plus className="w-3.5 h-3.5" /> Add
        </button>
      </form>

      {loading ? (
        <div className="h-24 rounded-2xl bg-slate-100 animate-pulse" />
      ) : items.length === 0 ? (
        <p className="text-xs text-slate-500 py-4 text-center bg-[#F7F8F5] rounded-2xl">
          No {title.toLowerCase()} added yet.
        </p>
      ) : (
        <ul className="space-y-2 max-h-80 overflow-y-auto pr-1">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between rounded-2xl bg-[#F7F8F5] px-3.5 py-2.5 text-sm"
            >
              <span className="font-medium text-[#111315]">{item.name}</span>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleDelete(item)}
                aria-label={`Delete ${item.name}`}
                className="p-1.5 rounded-full text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );

  return (
    <div className="space-y-4">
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
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {renderColumn('Coaches', 'COACH', coaches, coachName, setCoachName, 'Enter coach name')}
        {renderColumn('APs', 'AP', aps, apName, setApName, 'Enter AP name')}
      </div>
    </div>
  );
}
