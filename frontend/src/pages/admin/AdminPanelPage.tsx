import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Eye, LogOut, Search, Shield, Trash2, UserCheck, UserX, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { adminService } from '../../services/adminService';
import { StatusBadge } from '../../components/common/StatusBadge';
import { LanguageSwitcher } from '../../components/common/LanguageSwitcher';
import { AdminUserProgressModal } from './AdminUserProgressModal';
import { AdminYogaSection } from './AdminYogaSection';
import { AdminAuditSection } from './AdminAuditSection';
import { AdminContentSection } from './AdminContentSection';
import { AdminFeedbackSection } from './AdminFeedbackSection';
import { AdminCoachesApsSection } from './AdminCoachesApsSection';
import { AdminHabitsSection } from './AdminHabitsSection';
import axios from 'axios';
import type {
  AccountStatus,
  AdminOverview,
  ApiErrorPayload,
  ReactivationRequest,
  ReactivationStatus,
  UserProfile
} from '../../types';

export function AdminPanelPage() {
  const { logout } = useAuth();
  const { t, locale } = useLanguage();
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [requests, setRequests] = useState<ReactivationRequest[]>([]);
  const [requestStatusFilter, setRequestStatusFilter] = useState<ReactivationStatus | ''>('PENDING');
  const [requestsPage, setRequestsPage] = useState(0);
  const [requestsTotalPages, setRequestsTotalPages] = useState(0);
  const [reviewDrafts, setReviewDrafts] = useState<Record<string, { days: number; note: string }>>({});

  const [users, setUsers] = useState<UserProfile[]>([]);
  const [usersPage, setUsersPage] = useState(0);
  const [usersTotalPages, setUsersTotalPages] = useState(0);
  const [usersTotalElements, setUsersTotalElements] = useState(0);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<AccountStatus | ''>('');
  const [tab, setTab] = useState<'requests' | 'users' | 'habits' | 'coaches' | 'content' | 'yoga' | 'feedback' | 'audit'>('requests');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);

  const loadOverview = async () => {
    const ov = await adminService.getOverview();
    setOverview(ov);
  };

  const loadRequests = async (pageOverride?: number) => {
    const targetPage = pageOverride ?? requestsPage;
    const reqs = await adminService.getReactivations(
      requestStatusFilter || undefined,
      targetPage,
      20
    );
    setRequests(reqs.content);
    setRequestsTotalPages(reqs.totalPages);
  };

  const loadUsers = async (pageOverride?: number) => {
    const targetPage = pageOverride ?? usersPage;
    const usrs = await adminService.getUsers(search, statusFilter || undefined, targetPage, 20);
    setUsers(usrs.content);
    setUsersTotalPages(usrs.totalPages);
    setUsersTotalElements(usrs.totalElements);
  };

  const loadAll = async () => {
    setLoading(true);
    setError('');
    try {
      await Promise.all([loadOverview(), loadRequests(), loadUsers()]);
    } catch {
      setError('Unable to load admin console data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview().catch(() => setError('Unable to load admin console data.'));
  }, []);

  useEffect(() => {
    setLoading(true);
    setError('');
    loadRequests()
      .catch(() => setError('Unable to load approval requests.'))
      .finally(() => setLoading(false));
  }, [requestStatusFilter, requestsPage]);

  useEffect(() => {
    setLoading(true);
    setError('');
    loadUsers()
      .catch(() => setError('Unable to load users.'))
      .finally(() => setLoading(false));
  }, [statusFilter, usersPage]);

  const handleUserSearch = () => {
    if (usersPage === 0) {
      setLoading(true);
      setError('');
      loadUsers(0)
        .catch(() => setError('Unable to load users.'))
        .finally(() => setLoading(false));
    } else {
      setUsersPage(0);
    }
  };

  const updateReviewDraft = (id: string, patch: Partial<{ days: number; note: string }>) => {
    setReviewDrafts((prev) => {
      const current = prev[id] ?? { days: 30, note: '' };
      return { ...prev, [id]: { ...current, ...patch } };
    });
  };

  const handleReview = async (id: string, decision: 'APPROVED' | 'REJECTED') => {
    setBusyId(id);
    setError('');
    setFeedback('');
    const draft = reviewDrafts[id];
    const durationDays = Math.min(30, Math.max(1, draft?.days ?? 30));
    const adminNote =
      draft?.note?.trim() || (decision === 'APPROVED' ? 'Approved by admin' : 'Rejected by admin');
    try {
      await adminService.reviewReactivation(id, decision, durationDays, adminNote);
      setFeedback(`Request ${decision.toLowerCase()}.`);
      await loadAll();
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.data) {
        setError((err.response.data as ApiErrorPayload).message || 'Action failed.');
      } else {
        setError('Action failed.');
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleUser = async (u: UserProfile) => {
    setBusyId(u.id);
    setError('');
    setFeedback('');
    try {
      const next = u.accountStatus === 'DEACTIVATED' ? 'ACTIVE' : 'DEACTIVATED';
      await adminService.updateUserStatus(u.id, next, 'Updated from Admin Panel');
      setFeedback(`User ${u.fullName} updated to ${next}.`);
      await loadAll();
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.data) {
        setError((err.response.data as ApiErrorPayload).message || 'Unable to update user status.');
      } else {
        setError('Unable to update user status.');
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteUser = async (u: UserProfile) => {
    const confirmed = window.confirm(
      `Delete user "${u.fullName}" (${u.email})? This permanently removes their account so they can sign up again.`
    );
    if (!confirmed) return;

    setBusyId(u.id);
    setError('');
    setFeedback('');
    try {
      await adminService.deleteUser(u.id);
      setFeedback(`User ${u.fullName} deleted. They can sign up again.`);
      await loadAll();
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.data) {
        setError((err.response.data as ApiErrorPayload).message || 'Unable to delete user.');
      } else {
        setError('Unable to delete user.');
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F8F5] pb-20">
      <header className="sticky top-0 z-30 bg-[#F7F8F5]/90 backdrop-blur-md px-4 py-4">
        <div className="mx-auto max-w-4xl flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-9 w-9 rounded-full bg-[#111315] text-lime-300 flex items-center justify-center shrink-0">
              <Shield className="w-4 h-4" />
            </div>
            <span className="font-display font-bold text-[#111315] tracking-tight truncate">{t('admin.title')}</span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <LanguageSwitcher />
            <Link
              to="/membership"
              className="rounded-full bg-white border border-slate-200 px-3.5 py-2 text-xs font-semibold text-[#111315]"
            >
              {t('admin.memberView')}
            </Link>
            <button
              onClick={logout}
              className="p-2 rounded-full bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 transition"
              aria-label={t('common.signOut')}
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 pt-2 space-y-5">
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
        {loading && !overview && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-20 rounded-[24px] bg-slate-200/70 animate-pulse" />
            ))}
          </div>
        )}
        {overview && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: t('admin.kpi.totalUsers'), val: overview.totalUsers, bg: 'bg-white' },
              { label: t('admin.kpi.activeMembers'), val: overview.activeUsers, bg: 'bg-[#E9F5D0]' },
              { label: t('admin.kpi.pendingRequests'), val: overview.pendingRequests, bg: 'bg-amber-50' },
              { label: t('admin.kpi.completions'), val: overview.totalLearningCompletions, bg: 'bg-white' }
            ].map((stat, idx) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.04 }}
                className={`rounded-[24px] ${stat.bg} border border-slate-200/70 p-4 shadow-sm`}
              >
                <p className="text-xs font-semibold text-slate-500">{stat.label}</p>
                <p className="mt-1 font-display text-2xl font-extrabold text-[#111315]">{stat.val}</p>
              </motion.div>
            ))}
          </div>
        )}

        <div className="flex rounded-full bg-[#EAECE6] p-1 overflow-x-auto">
          {[
            { id: 'requests', label: t('admin.tab.approvals', { count: overview?.pendingRequests ?? requests.length }) },
            { id: 'users', label: t('admin.tab.usersCount', { count: usersTotalElements || users.length }) },
            { id: 'habits', label: t('admin.tab.habits') },
            { id: 'coaches', label: t('admin.tab.coaches') },
            { id: 'content', label: t('admin.tab.content') },
            { id: 'yoga', label: t('admin.tab.yoga') },
            { id: 'feedback', label: t('admin.tab.feedback') },
            { id: 'audit', label: t('admin.tab.audit') }
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id as typeof tab)}
              className={`flex-1 rounded-full py-2.5 px-3 text-xs sm:text-sm font-semibold whitespace-nowrap transition ${
                tab === item.id ? 'bg-[#111315] text-white shadow-sm' : 'text-slate-600'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {tab === 'requests' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex rounded-full bg-[#EAECE6] p-1">
                {[
                  { value: 'PENDING', label: t('status.PENDING') },
                  { value: 'APPROVED', label: t('status.APPROVED') },
                  { value: 'REJECTED', label: t('status.REJECTED') },
                  { value: '', label: t('common.all') }
                ].map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => {
                      setRequestsPage(0);
                      setRequestStatusFilter(opt.value as ReactivationStatus | '');
                    }}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      requestStatusFilter === opt.value
                        ? 'bg-[#111315] text-white shadow-sm'
                        : 'text-slate-600'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {requests.length === 0 ? (
              <div className="wellness-card p-8 text-center text-sm text-slate-500">
                {t('admin.users.noRequests')}
              </div>
            ) : (
              requests.map((req) => {
                const draft = reviewDrafts[req.id] ?? { days: 30, note: '' };
                return (
                  <motion.div
                    key={req.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="wellness-card p-4 sm:p-5 space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-[#111315] text-sm">{req.userFullName}</span>
                          <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-900">
                            {req.requestType === 'INITIAL_ACTIVATION' ? t('admin.users.newSignup') : t('admin.requests.reactivation')}
                          </span>
                          {req.status !== 'PENDING' && (
                            <span
                              className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                                req.status === 'APPROVED'
                                  ? 'bg-emerald-100 text-emerald-900'
                                  : 'bg-rose-100 text-rose-800'
                              }`}
                            >
                              {t(`status.${req.status}`)}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {req.userEmail} • {t('admin.requests.requested', { date: new Date(req.createdAt).toLocaleDateString(locale) })}
                        </p>
                        {req.userNote && (
                          <p className="text-xs text-slate-700 mt-2 bg-[#F2F4EE] rounded-2xl p-3">{req.userNote}</p>
                        )}
                        {req.status !== 'PENDING' && (req.adminNote || req.reviewedAt) && (
                          <p className="text-xs text-slate-600 mt-2">
                            {req.adminNote ? t('membership.adminNote', { note: req.adminNote }) : ''}
                            {req.adminNote && req.reviewedAt ? ' • ' : ''}
                            {req.reviewedAt ? t('admin.requests.reviewed', { date: new Date(req.reviewedAt).toLocaleString(locale) }) : ''}
                          </p>
                        )}
                      </div>
                    </div>

                    {req.status === 'PENDING' && (
                      <div className="flex flex-col sm:flex-row sm:items-center gap-2 pt-1 border-t border-slate-100">
                        <div className="flex items-center gap-2 flex-1">
                          <label className="text-[11px] font-semibold text-slate-500 shrink-0">{t('admin.users.daysLabel')}</label>
                          <input
                            type="number"
                            min={1}
                            max={30}
                            value={draft.days}
                            onChange={(e) =>
                              updateReviewDraft(req.id, {
                                days: Math.min(30, Math.max(1, Number(e.target.value) || 1))
                              })
                            }
                            aria-label={t('admin.users.daysLabel')}
                            className="wellness-input w-20 py-2 text-xs"
                          />
                          <input
                            type="text"
                            value={draft.note}
                            onChange={(e) => updateReviewDraft(req.id, { note: e.target.value })}
                            placeholder={t('admin.requests.adminNotePlaceholder')}
                            aria-label={t('admin.requests.adminNotePlaceholder')}
                            className="wellness-input flex-1 py-2 text-xs"
                          />
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            disabled={busyId === req.id}
                            onClick={() => handleReview(req.id, 'APPROVED')}
                            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 wellness-btn-primary px-4 py-2 text-xs"
                          >
                            <Check className="w-4 h-4" /> {t('admin.users.approveDays', { days: draft.days })}
                          </button>
                          <button
                            disabled={busyId === req.id}
                            onClick={() => handleReview(req.id, 'REJECTED')}
                            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 px-4 py-2 text-xs font-semibold transition"
                          >
                            <X className="w-4 h-4" /> {t('admin.requests.reject')}
                          </button>
                        </div>
                      </div>
                    )}
                  </motion.div>
                );
              })
            )}

            {requestsTotalPages > 1 && (
              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  disabled={requestsPage <= 0}
                  onClick={() => setRequestsPage((p) => Math.max(0, p - 1))}
                  className="rounded-full bg-white border border-slate-200 px-4 py-2 text-xs font-semibold disabled:opacity-50"
                >
                  {t('common.previous')}
                </button>
                <span className="text-xs text-slate-500">
                  {t('common.pageOf', { page: requestsPage + 1, total: requestsTotalPages })}
                </span>
                <button
                  type="button"
                  disabled={requestsPage + 1 >= requestsTotalPages}
                  onClick={() => setRequestsPage((p) => p + 1)}
                  className="rounded-full bg-white border border-slate-200 px-4 py-2 text-xs font-semibold disabled:opacity-50"
                >
                  {t('common.next')}
                </button>
              </div>
            )}
          </div>
        )}

        {tab === 'users' && (
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1 flex gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleUserSearch()}
                    placeholder={t('admin.users.searchPlaceholder')}
                    className="wellness-input bg-white pl-11 border border-slate-200"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleUserSearch}
                  className="wellness-btn-primary px-4 py-2 text-xs shrink-0"
                >
                  {t('common.search')}
                </button>
              </div>
              <select
                value={statusFilter}
                onChange={(e) => {
                  setUsersPage(0);
                  setStatusFilter(e.target.value as AccountStatus | '');
                }}
                className="wellness-input bg-white border border-slate-200 sm:w-48"
              >
                <option value="">{t('admin.users.allStatuses')}</option>
                <option value="ACTIVE">{t('status.ACTIVE')}</option>
                <option value="PENDING_VERIFICATION">{t('status.PENDING_VERIFICATION')}</option>
                <option value="PENDING_APPROVAL">{t('status.PENDING_APPROVAL')}</option>
                <option value="EXPIRED">{t('status.EXPIRED')}</option>
                <option value="REACTIVATION_PENDING">{t('status.REACTIVATION_PENDING')}</option>
                <option value="REJECTED">{t('status.REJECTED')}</option>
                <option value="DEACTIVATED">{t('status.DEACTIVATED')}</option>
              </select>
            </div>

            {users.map((u) => (
              <div
                key={u.id}
                className="wellness-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-[#111315] text-sm">{u.fullName}</span>
                    <StatusBadge status={u.accountStatus} />
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {u.email}{u.username ? ` • @${u.username}` : ''}{u.mobileNumber ? ` • ${u.mobileNumber}` : ''}
                  </p>
                  {(u.coachName || u.apName) && (
                    <p className="text-xs text-emerald-700 font-medium mt-0.5">
                      {u.coachName ? `${t('membership.coach')}: ${u.coachName}` : ''}
                      {u.coachName && u.apName ? ' • ' : ''}
                      {u.apName ? `${t('membership.ap')}: ${u.apName}` : ''}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => setSelectedUserId(u.id)}
                    className="inline-flex items-center gap-1 rounded-full bg-[#F2F4EE] hover:bg-lime-100 px-3.5 py-2 text-xs font-semibold text-[#111315] transition"
                  >
                    <Eye className="w-3.5 h-3.5" /> {t('admin.users.details')}
                  </button>
                  {!u.roles.includes('ROLE_ADMIN') && (
                    <>
                      <button
                        disabled={busyId === u.id}
                        onClick={() => handleToggleUser(u)}
                        className={`inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${
                          u.accountStatus === 'DEACTIVATED'
                            ? 'bg-lime-200 text-lime-950'
                            : 'bg-[#F2F4EE] text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {u.accountStatus === 'DEACTIVATED' ? (
                          <>
                            <UserCheck className="w-4 h-4" /> {t('admin.users.activate')}
                          </>
                        ) : (
                          <>
                            <UserX className="w-4 h-4" /> {t('admin.users.deactivate')}
                          </>
                        )}
                      </button>
                      <button
                        disabled={busyId === u.id}
                        onClick={() => handleDeleteUser(u)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 px-3.5 py-2 text-xs font-semibold transition disabled:opacity-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> {t('admin.users.deleteUser')}
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}

            {usersTotalPages > 1 && (
              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  disabled={usersPage <= 0}
                  onClick={() => setUsersPage((p) => Math.max(0, p - 1))}
                  className="rounded-full bg-white border border-slate-200 px-4 py-2 text-xs font-semibold disabled:opacity-50"
                >
                  {t('common.previous')}
                </button>
                <span className="text-xs text-slate-500">
                  {t('common.pageOf', { page: usersPage + 1, total: usersTotalPages })}
                </span>
                <button
                  type="button"
                  disabled={usersPage + 1 >= usersTotalPages}
                  onClick={() => setUsersPage((p) => p + 1)}
                  className="rounded-full bg-white border border-slate-200 px-4 py-2 text-xs font-semibold disabled:opacity-50"
                >
                  {t('common.next')}
                </button>
              </div>
            )}
          </div>
        )}

        {tab === 'habits' && <AdminHabitsSection />}
        {tab === 'coaches' && <AdminCoachesApsSection />}
        {tab === 'content' && <AdminContentSection />}
        {tab === 'yoga' && <AdminYogaSection />}
        {tab === 'feedback' && <AdminFeedbackSection />}
        {tab === 'audit' && <AdminAuditSection />}
      </main>

      {selectedUserId && (
        <AdminUserProgressModal
          userId={selectedUserId}
          onClose={() => setSelectedUserId(null)}
          onUpdated={loadAll}
        />
      )}
    </div>
  );
}
