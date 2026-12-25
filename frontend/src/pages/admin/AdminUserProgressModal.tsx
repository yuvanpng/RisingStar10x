import React, { useEffect, useState } from 'react';
import { Bell, Calendar, CheckCircle2, Edit3, Save, Send, X } from 'lucide-react';
import axios from 'axios';
import { adminService } from '../../services/adminService';
import { useAuth } from '../../context/AuthContext';
import { StatusBadge } from '../../components/common/StatusBadge';
import type { AdminUserProgress, ApiErrorPayload, CoachApItem } from '../../types';

export function AdminUserProgressModal({
  userId,
  onClose,
  onUpdated
}: {
  userId: string;
  onClose: () => void;
  onUpdated: () => void;
}) {
  const { user: currentAdmin } = useAuth();
  const [data, setData] = useState<AdminUserProgress | null>(null);
  const [coaches, setCoaches] = useState<CoachApItem[]>([]);
  const [aps, setAps] = useState<CoachApItem[]>([]);
  const [editingProfile, setEditingProfile] = useState(false);
  const [editFullName, setEditFullName] = useState('');
  const [editCoachName, setEditCoachName] = useState('');
  const [editApName, setEditApName] = useState('');
  const [editRoles, setEditRoles] = useState<string[]>(['ROLE_USER']);
  const [daysInput, setDaysInput] = useState('30');
  const [notifTitle, setNotifTitle] = useState('');
  const [notifMsg, setNotifMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const parsedDays = Math.min(30, Math.max(1, Number(daysInput) || 1));

  const load = () => {
    setError('');
    adminService
      .getUserProgress(userId)
      .then((res) => {
        setData(res);
        setEditFullName(res.profile.fullName);
        setEditCoachName(res.profile.coachName || '');
        setEditApName(res.profile.apName || '');
        setEditRoles(res.profile.roles.length > 0 ? res.profile.roles : ['ROLE_USER']);
      })
      .catch(() => setError('Unable to load user details.'));
  };

  useEffect(() => {
    load();
    adminService
      .getCoachesAndAps()
      .then((res) => {
        setCoaches(res.coaches);
        setAps(res.aps);
      })
      .catch(() => {
        // Non-blocking if options fail to load
      });
  }, [userId]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleToggleRole = (role: string) => {
    if (currentAdmin?.id === userId && role === 'ROLE_ADMIN') {
      return;
    }
    setEditRoles((prev) => {
      if (prev.includes(role)) {
        if (prev.length === 1) return prev;
        return prev.filter((r) => r !== role);
      }
      return [...prev, role];
    });
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback('');
    setError('');
    try {
      await adminService.updateUser(userId, {
        fullName: editFullName.trim(),
        coachName: editCoachName.trim() || null,
        apName: editApName.trim() || null,
        roles: editRoles
      });
      setEditingProfile(false);
      setFeedback('User details and roles updated.');
      load();
      onUpdated();
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.data) {
        setError((err.response.data as ApiErrorPayload).message || 'Failed to update user.');
      } else {
        setError('Failed to update user.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleGrant = async () => {
    setBusy(true);
    setFeedback('');
    setError('');
    try {
      await adminService.grantMembership(userId, parsedDays, `Granted ${parsedDays}d by admin`);
      setFeedback(`Granted ${parsedDays} days membership.`);
      load();
      onUpdated();
    } catch {
      setError('Failed to grant membership.');
    } finally {
      setBusy(false);
    }
  };

  const handleSendNotif = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback('');
    setError('');
    try {
      await adminService.sendNotification(userId, notifTitle.trim(), notifMsg.trim());
      setNotifTitle('');
      setNotifMsg('');
      setFeedback('Notification sent.');
    } catch {
      setError('Failed to send notification.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="User Details and Progress"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-t-[32px] sm:rounded-[32px] bg-[#F7F8F5] p-5 sm:p-6 space-y-4 shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display font-extrabold text-lg text-[#111315]">User Details &amp; Progress</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="h-9 w-9 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-600"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div className="rounded-2xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-xs font-semibold text-rose-700">
            {error}
          </div>
        )}

        {!data ? (
          <div className="h-40 rounded-3xl bg-slate-200/70 animate-pulse" />
        ) : (
          <>
            {feedback && (
              <div className="rounded-2xl bg-[#E9F5D0] border border-lime-300 px-4 py-2.5 text-xs font-semibold text-lime-950">
                {feedback}
              </div>
            )}

            <div className="wellness-card p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-bold text-[#111315]">{data.profile.fullName}</p>
                  <p className="text-xs text-slate-500">
                    {data.profile.email}{data.profile.username ? ` • @${data.profile.username}` : ''}{data.profile.mobileNumber ? ` • ${data.profile.mobileNumber}` : ''}
                  </p>
                  {(data.profile.coachName || data.profile.apName) && (
                    <p className="text-xs text-emerald-700 font-medium mt-0.5">
                      {data.profile.coachName ? `Coach: ${data.profile.coachName}` : ''}
                      {data.profile.coachName && data.profile.apName ? ' • ' : ''}
                      {data.profile.apName ? `AP: ${data.profile.apName}` : ''}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-1.5 mt-1.5">
                    {data.profile.roles.map((role) => (
                      <span
                        key={role}
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          role === 'ROLE_ADMIN'
                            ? 'bg-[#111315] text-lime-300'
                            : 'bg-[#F2F4EE] text-slate-700'
                        }`}
                      >
                        {role.replace('ROLE_', '')}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <StatusBadge status={data.profile.accountStatus} />
                  <button
                    type="button"
                    onClick={() => setEditingProfile((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-full bg-[#F2F4EE] hover:bg-lime-100 px-3 py-1 text-[11px] font-semibold text-[#111315] transition"
                  >
                    <Edit3 className="w-3 h-3" /> {editingProfile ? 'Cancel' : 'Edit Profile'}
                  </button>
                </div>
              </div>

              {editingProfile && (
                <form onSubmit={handleSaveProfile} className="pt-3 border-t border-slate-100 space-y-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">Full Name</label>
                    <input
                      type="text"
                      required
                      maxLength={120}
                      value={editFullName}
                      onChange={(e) => setEditFullName(e.target.value)}
                      className="wellness-input py-2 text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">Coach</label>
                      <select
                        value={editCoachName}
                        onChange={(e) => setEditCoachName(e.target.value)}
                        className="wellness-input py-2 text-xs"
                      >
                        <option value="">-- None --</option>
                        {data.profile.coachName &&
                          !coaches.some((c) => c.name.toLowerCase() === data.profile.coachName?.toLowerCase()) && (
                            <option value={data.profile.coachName}>{data.profile.coachName}</option>
                          )}
                        {coaches.map((c) => (
                          <option key={c.id} value={c.name}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">AP</label>
                      <select
                        value={editApName}
                        onChange={(e) => setEditApName(e.target.value)}
                        className="wellness-input py-2 text-xs"
                      >
                        <option value="">-- None --</option>
                        {data.profile.apName &&
                          !aps.some((a) => a.name.toLowerCase() === data.profile.apName?.toLowerCase()) && (
                            <option value={data.profile.apName}>{data.profile.apName}</option>
                          )}
                        {aps.map((a) => (
                          <option key={a.id} value={a.name}>
                            {a.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">Roles</label>
                    <div className="flex flex-wrap gap-2">
                      {(['ROLE_USER', 'ROLE_ADMIN'] as const).map((role) => {
                        const checked = editRoles.includes(role);
                        const lockedSelfAdmin = currentAdmin?.id === userId && role === 'ROLE_ADMIN';
                        return (
                          <label
                            key={role}
                            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold border cursor-pointer ${
                              checked
                                ? 'bg-[#111315] text-white border-[#111315]'
                                : 'bg-white text-slate-700 border-slate-200'
                            } ${lockedSelfAdmin ? 'opacity-70 cursor-not-allowed' : ''}`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={lockedSelfAdmin}
                              onChange={() => handleToggleRole(role)}
                              className="sr-only"
                            />
                            {role.replace('ROLE_', '')}
                          </label>
                        );
                      })}
                    </div>
                  </div>
                  <div className="flex justify-end pt-1">
                    <button
                      type="submit"
                      disabled={busy}
                      className="wellness-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5 disabled:opacity-60"
                    >
                      <Save className="w-3.5 h-3.5" /> Save Changes
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* Grant / Extend Membership (<= 30 days) */}
            <div className="wellness-card p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-[#111315]">
                <Calendar className="w-4 h-4 text-lime-600" />
                Grant New Membership Period (Max 30 days)
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={daysInput}
                  onChange={(e) => setDaysInput(e.target.value)}
                  className="wellness-input w-24"
                />
                <button
                  disabled={busy}
                  onClick={handleGrant}
                  className="flex-1 wellness-btn-primary py-2.5 text-xs"
                >
                  Grant {parsedDays} Days
                </button>
              </div>
            </div>

            {/* Habit Tracker Progress */}
            <div className="wellness-card p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-sm text-[#111315]">Habit Tracker (This Week)</h3>
                <span className="text-[11px] font-semibold text-slate-400">Mon – Sun</span>
              </div>
              {(!data.habitProgress || data.habitProgress.length === 0) ? (
                <p className="text-xs text-slate-500">No active habits configured.</p>
              ) : (
                <div className="space-y-2.5">
                  {data.habitProgress.map((h) => {
                    const dayLabels = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
                    return (
                      <div key={h.habitId} className="rounded-2xl bg-[#F2F4EE] p-3 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-xs text-[#111315] truncate">{h.title}</span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="text-[11px] font-bold text-slate-700 tabular-nums">
                              {h.completedThisWeek}/{h.weeklyTarget}
                            </span>
                            {h.scheduledToday && (
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                  h.completedToday
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-amber-100 text-amber-800'
                                }`}
                              >
                                {h.completedToday ? 'Done today' : 'Pending today'}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="grid grid-cols-7 gap-1">
                          {dayLabels.map((lbl, idx) => {
                            const done = h.weekDayStatuses?.[idx] ?? false;
                            return (
                              <div
                                key={idx}
                                className={`h-6 rounded-lg flex items-center justify-center text-[10px] font-bold ${
                                  done
                                    ? 'bg-emerald-500 text-white'
                                    : 'bg-white text-slate-400 border border-slate-200/70'
                                }`}
                              >
                                {lbl}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Mastery Progress */}
            <div className="wellness-card p-4 space-y-2.5">
              <h3 className="font-display font-bold text-sm text-[#111315]">Mastery Progress</h3>
              {data.masteryProgress.length === 0 ? (
                <p className="text-xs text-slate-500">No active mastery progress available.</p>
              ) : (
                data.masteryProgress.map((c) => (
                  <div key={c.id} className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold">
                      <span>{c.title}</span>
                      <span>
                        {c.completedSessions}/{c.totalSessions} ({c.progressPercent}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[#EAECE6] overflow-hidden">
                      <div className="h-full bg-lime-500" style={{ width: `${c.progressPercent}%` }} />
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Recent Yoga Logs */}
            <div className="wellness-card p-4 space-y-2">
              <h3 className="font-display font-bold text-sm text-[#111315]">Recent Yoga Logs</h3>
              {data.recentYogaLogs.length === 0 ? (
                <p className="text-xs text-slate-500">No Yoga completions logged yet.</p>
              ) : (
                data.recentYogaLogs.map((l) => (
                  <div key={l.id} className="flex items-center justify-between text-xs bg-[#F2F4EE] rounded-xl px-3 py-2">
                    <span className="font-semibold text-[#111315]">{l.title}</span>
                    <span className="inline-flex items-center gap-1 text-lime-800 font-bold">
                      <CheckCircle2 className="w-3.5 h-3.5" /> {l.sessionDate}
                    </span>
                  </div>
                ))
              )}
            </div>

            {/* Send Notification */}
            <form onSubmit={handleSendNotif} className="wellness-card p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-[#111315]">
                <Bell className="w-4 h-4 text-amber-500" />
                Send In-App Notification
              </div>
              <input
                type="text"
                required
                value={notifTitle}
                onChange={(e) => setNotifTitle(e.target.value)}
                placeholder="Notification title"
                className="wellness-input"
              />
              <textarea
                rows={2}
                required
                value={notifMsg}
                onChange={(e) => setNotifMsg(e.target.value)}
                placeholder="Message..."
                className="wellness-input"
              />
              <button
                type="submit"
                disabled={busy}
                className="w-full wellness-btn-primary py-2.5 text-xs flex items-center justify-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" /> Send Notification
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
