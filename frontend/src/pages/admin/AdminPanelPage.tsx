import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Eye, LogOut, Search, Shield, Trash2, UserCheck, UserX, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { adminService } from '../../services/adminService';
import { StatusBadge } from '../../components/common/StatusBadge';
import { AdminUserProgressModal } from './AdminUserProgressModal';
import { AdminYogaSection } from './AdminYogaSection';
import { AdminAuditSection } from './AdminAuditSection';
import { AdminContentSection } from './AdminContentSection';
import { AdminFeedbackSection } from './AdminFeedbackSection';
import { AdminCoachesApsSection } from './AdminCoachesApsSection';
import { AdminHabitsSection } from './AdminHabitsSection';
import axios from 'axios';
import type { AccountStatus, AdminOverview, ApiErrorPayload, ReactivationRequest, UserProfile } from '../../types';

export function AdminPanelPage() {
  const { logout } = useAuth();
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [requests, setRequests] = useState<ReactivationRequest[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<AccountStatus | ''>('');
  const [tab, setTab] = useState<'requests' | 'users' | 'habits' | 'coaches' | 'content' | 'yoga' | 'feedback' | 'audit'>('requests');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);

  const loadAll = async () => {
    setLoading(true);
    setError('');
    try {
      const [ov, reqs, usrs] = await Promise.all([
        adminService.getOverview(),
        adminService.getReactivations('PENDING', 0, 20),
        adminService.getUsers(search, statusFilter || undefined, 0, 30)
      ]);
      setOverview(ov);
      setRequests(reqs.content);
      setUsers(usrs.content);
    } catch {
      setError('Unable to load admin console data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [statusFilter]);

  const handleReview = async (id: string, decision: 'APPROVED' | 'REJECTED') => {
    setBusyId(id);
    setError('');
    setFeedback('');
    try {
      await adminService.reviewReactivation(
        id,
        decision,
        30,
        decision === 'APPROVED' ? 'Approved by admin' : 'Rejected by admin'
      );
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
        <div className="mx-auto max-w-4xl flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-full bg-[#111315] text-lime-300 flex items-center justify-center">
              <Shield className="w-4 h-4" />
            </div>
            <span className="font-display font-bold text-[#111315] tracking-tight">Admin Console</span>
          </div>
          <div className="flex items-center gap-2">
            <Link
              to="/membership"
              className="rounded-full bg-white border border-slate-200 px-3.5 py-2 text-xs font-semibold text-[#111315]"
            >
              Member View
            </Link>
            <button
              onClick={logout}
              className="p-2 rounded-full bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 transition"
              aria-label="Sign out"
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
              { label: 'Total Users', val: overview.totalUsers, bg: 'bg-white' },
              { label: 'Active', val: overview.activeUsers, bg: 'bg-[#E9F5D0]' },
              { label: 'Pending Queue', val: overview.pendingRequests, bg: 'bg-amber-50' },
              { label: 'Completions', val: overview.totalLearningCompletions, bg: 'bg-white' }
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
            { id: 'requests', label: `Approvals (${requests.length})` },
            { id: 'users', label: `Users (${users.length})` },
            { id: 'habits', label: 'Habits' },
            { id: 'coaches', label: 'Coaches & APs' },
            { id: 'content', label: 'Content' },
            { id: 'yoga', label: 'Yoga' },
            { id: 'feedback', label: 'Feedback' },
            { id: 'audit', label: 'Audit' }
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
            {requests.length === 0 ? (
              <div className="wellness-card p-8 text-center text-sm text-slate-500">
                No pending activation or reactivation requests.
              </div>
            ) : (
              requests.map((req) => (
                <motion.div
                  key={req.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="wellness-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[#111315] text-sm">{req.userFullName}</span>
                      <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-900">
                        {req.requestType === 'INITIAL_ACTIVATION' ? 'New Signup' : 'Reactivation'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">{req.userEmail}</p>
                    {req.userNote && (
                      <p className="text-xs text-slate-700 mt-2 bg-[#F2F4EE] rounded-2xl p-3">{req.userNote}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      disabled={busyId === req.id}
                      onClick={() => handleReview(req.id, 'APPROVED')}
                      className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 wellness-btn-primary px-4 py-2.5 text-xs"
                    >
                      <Check className="w-4 h-4" /> Approve 30d
                    </button>
                    <button
                      disabled={busyId === req.id}
                      onClick={() => handleReview(req.id, 'REJECTED')}
                      className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 px-4 py-2.5 text-xs font-semibold transition"
                    >
                      <X className="w-4 h-4" /> Reject
                    </button>
                  </div>
                </motion.div>
              ))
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
                    onKeyDown={(e) => e.key === 'Enter' && loadAll()}
                    placeholder="Search by name, email, or mobile"
                    className="wellness-input bg-white pl-11 border border-slate-200"
                  />
                </div>
                <button
                  type="button"
                  onClick={loadAll}
                  className="wellness-btn-primary px-4 py-2 text-xs shrink-0"
                >
                  Search
                </button>
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as AccountStatus | '')}
                className="wellness-input bg-white border border-slate-200 sm:w-48"
              >
                <option value="">All Statuses</option>
                <option value="ACTIVE">Active</option>
                <option value="PENDING_VERIFICATION">Pending Verification</option>
                <option value="PENDING_APPROVAL">Pending Approval</option>
                <option value="EXPIRED">Expired</option>
                <option value="REACTIVATION_PENDING">Reactivation Pending</option>
                <option value="REJECTED">Rejected</option>
                <option value="DEACTIVATED">Deactivated</option>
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
                      {u.coachName ? `Coach: ${u.coachName}` : ''}
                      {u.coachName && u.apName ? ' • ' : ''}
                      {u.apName ? `AP: ${u.apName}` : ''}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => setSelectedUserId(u.id)}
                    className="inline-flex items-center gap-1 rounded-full bg-[#F2F4EE] hover:bg-lime-100 px-3.5 py-2 text-xs font-semibold text-[#111315] transition"
                  >
                    <Eye className="w-3.5 h-3.5" /> Details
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
                            <UserCheck className="w-4 h-4" /> Activate 30d
                          </>
                        ) : (
                          <>
                            <UserX className="w-4 h-4" /> Deactivate
                          </>
                        )}
                      </button>
                      <button
                        disabled={busyId === u.id}
                        onClick={() => handleDeleteUser(u)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 px-3.5 py-2 text-xs font-semibold transition disabled:opacity-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Delete
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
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
