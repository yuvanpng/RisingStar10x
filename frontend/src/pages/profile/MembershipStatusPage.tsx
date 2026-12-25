import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, Calendar, Clock, LayoutDashboard, LogOut, RefreshCw, ShieldAlert, ShieldCheck, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { authService } from '../../services/authService';
import { membershipService } from '../../services/membershipService';
import { StatusBadge } from '../../components/common/StatusBadge';
import { LanguageSwitcher } from '../../components/common/LanguageSwitcher';
import type { ApiErrorPayload, Membership, ReactivationRequest } from '../../types';
import axios from 'axios';

export function MembershipStatusPage() {
  const { user, isAdmin, logout, refreshUser } = useAuth();
  const { t, locale } = useLanguage();
  const [membership, setMembership] = useState<Membership | null>(null);
  const [history, setHistory] = useState<Membership[]>([]);
  const [latestRequest, setLatestRequest] = useState<ReactivationRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState('');

  const [editingProfile, setEditingProfile] = useState(false);
  const [profileName, setProfileName] = useState(user?.fullName || '');
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [curr, hist, req] = await Promise.all([
        membershipService.getCurrent(),
        membershipService.getHistory(0, 10),
        membershipService.getReactivationStatus()
      ]);
      setMembership(curr);
      setHistory(hist.content);
      setLatestRequest(req);
    } catch {
      setLoadError(t('membership.loadError'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (user) {
      setProfileName(user.fullName);
    }
  }, [user]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg('');
    setProfileErr('');
    const trimmed = profileName.trim();
    if (trimmed.length < 2) {
      setProfileErr(t('membership.nameMinError'));
      return;
    }
    setSavingProfile(true);
    try {
      await authService.updateProfile(trimmed);
      await refreshUser();
      setEditingProfile(false);
      setProfileMsg(t('membership.profileUpdated'));
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.data) {
        setProfileErr((err.response.data as ApiErrorPayload).message || t('membership.profileError'));
      } else {
        setProfileErr(t('membership.profileError'));
      }
    } finally {
      setSavingProfile(false);
    }
  };

  const handleRequestReactivation = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback('');
    try {
      const req = await membershipService.submitReactivation(note);
      setLatestRequest(req);
      setNote('');
      setFeedback(t('membership.requestSubmitted'));
      await refreshUser();
    } catch {
      setFeedback(t('membership.requestError'));
    } finally {
      setSubmitting(false);
    }
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-[#F7F8F5] pb-24">
      <header className="sticky top-0 z-30 bg-[#F7F8F5]/90 backdrop-blur-md px-4 py-4">
        <div className="mx-auto max-w-lg flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-9 w-9 rounded-full bg-lime-200 text-[#111315] flex items-center justify-center font-display font-bold text-sm shrink-0">
              {user.fullName.charAt(0).toUpperCase()}
            </div>
            <span className="font-display font-bold text-[#111315] tracking-tight truncate">{t('membership.title')}</span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {user.accountStatus === 'ACTIVE' && (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#111315] text-white px-3 py-2 text-xs font-semibold"
              >
                <LayoutDashboard className="w-3.5 h-3.5" /> {t('membership.todaysPlan')}
              </Link>
            )}
            {isAdmin && (
              <Link
                to="/admin"
                className="rounded-full bg-white border border-slate-200 px-3 py-2 text-xs font-semibold text-[#111315]"
              >
                {t('membership.admin')}
              </Link>
            )}
            <LanguageSwitcher />
            <button
              onClick={logout}
              className="rounded-full bg-white border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 transition"
              aria-label={t('common.signOut')}
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-lg px-4 pt-2 space-y-4">
        {loading && (
          <div className="space-y-3">
            <div className="h-36 rounded-[32px] bg-slate-200/70 animate-pulse" />
            <div className="h-24 rounded-[28px] bg-slate-200/70 animate-pulse" />
          </div>
        )}
        {loadError && (
          <div className="wellness-card p-4 border-rose-200 bg-rose-50 flex items-center justify-between">
            <p className="text-xs font-semibold text-rose-700">{loadError}</p>
            <button onClick={loadData} className="text-xs font-bold text-rose-800 underline">
              {t('dashboard.retry')}
            </button>
          </div>
        )}
        {/* Hero Card */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-[32px] bg-gradient-to-br from-[#E9F5D0] via-[#F2F7E4] to-white border border-lime-200/70 p-6 shadow-sm"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-slate-500 font-bold">{t('membership.preferredMember')}</p>
              <h1 className="font-display text-2xl font-extrabold text-[#111315] mt-0.5">{user.fullName}</h1>
              <p className="text-xs text-slate-500 mt-0.5">{user.email}</p>
            </div>
            <StatusBadge status={user.accountStatus} />
          </div>

          {user.accountStatus === 'ACTIVE' && membership && (
            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-white/90 p-3.5 border border-lime-200/60">
                <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
                  <Clock className="w-3.5 h-3.5 text-lime-600" /> {t('membership.remaining')}
                </div>
                <p className="mt-1 font-display text-2xl font-extrabold text-[#111315]">
                  {membership.daysRemaining} <span className="text-sm font-semibold text-slate-500">{t('common.days')}</span>
                </p>
              </div>
              <div className="rounded-2xl bg-white/90 p-3.5 border border-lime-200/60">
                <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
                  <Calendar className="w-3.5 h-3.5 text-amber-500" /> {t('membership.validUntil')}
                </div>
                <p className="mt-1.5 text-sm font-bold text-[#111315]">
                  {new Date(membership.expiresAt).toLocaleDateString(locale, {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric'
                  })}
                </p>
              </div>
            </div>
          )}

          <div className="mt-4 pt-3 border-t border-lime-200/60 flex items-center justify-between">
            <span className="text-xs text-slate-600">
              {user.username ? `${t('membership.username')}: @${user.username}` : user.email}
            </span>
            <button
              type="button"
              onClick={() => {
                setEditingProfile(!editingProfile);
                setProfileMsg('');
                setProfileErr('');
              }}
              className="text-xs font-semibold text-emerald-700 hover:underline"
            >
              {editingProfile ? t('common.cancel') : t('membership.editProfile')}
            </button>
          </div>

          {profileMsg && <p className="mt-2 text-xs font-semibold text-emerald-700">{profileMsg}</p>}

          {editingProfile && (
            <form onSubmit={handleSaveProfile} className="mt-3 space-y-2.5">
              {profileErr && <p className="text-xs text-rose-700">{profileErr}</p>}
              <input
                type="text"
                required
                minLength={2}
                maxLength={120}
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                placeholder={t('membership.fullName')}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
              />
              <button
                type="submit"
                disabled={savingProfile}
                className="wellness-btn-primary px-4 py-2 text-xs disabled:opacity-60"
              >
                {savingProfile ? t('common.saving') : t('membership.saveChanges')}
              </button>
            </form>
          )}
        </motion.section>

        {user.accountStatus === 'DEACTIVATED' && (
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="wellness-card p-5 flex items-start gap-3.5 border-slate-300"
          >
            <div className="h-10 w-10 rounded-full bg-slate-100 flex items-center justify-center shrink-0">
              <ShieldAlert className="w-5 h-5 text-slate-700" />
            </div>
            <div>
              <h2 className="font-display font-bold text-[#111315]">{t('membership.deactivatedTitle')}</h2>
              <p className="mt-1 text-sm text-slate-600">
                {t('membership.deactivatedFullDesc')}
              </p>
            </div>
          </motion.div>
        )}

        {(user.accountStatus === 'PENDING_APPROVAL' || user.accountStatus === 'REACTIVATION_PENDING') && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="wellness-card p-5 flex items-start gap-3.5"
          >
            <div className="h-10 w-10 rounded-full bg-sky-100 flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5 text-sky-600" />
            </div>
            <div>
              <h2 className="font-display font-bold text-[#111315]">{t('membership.pendingApprovalTitle')}</h2>
              <p className="mt-1 text-sm text-slate-600">
                {t('membership.reactivationPendingDesc')}
              </p>
            </div>
          </motion.div>
        )}

        {user.accountStatus === 'ACTIVE' && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="wellness-card p-5 flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-lime-100 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5 text-lime-700" />
              </div>
              <div>
                <h2 className="font-display font-bold text-[#111315] text-sm">{t('membership.allCategoriesUnlocked')}</h2>
                <p className="text-xs text-slate-500">{t('membership.jumpBack')}</p>
              </div>
            </div>
            <Link to="/dashboard" className="wellness-btn-primary px-4 py-2 text-xs">
              {t('common.open')}
            </Link>
          </motion.div>
        )}

        {(user.accountStatus === 'EXPIRED' || user.accountStatus === 'REJECTED') && (
          <motion.section
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="wellness-card p-5 space-y-4"
          >
            <div className="flex items-start gap-3">
              <div className="h-10 w-10 rounded-full bg-rose-100 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-rose-600" />
              </div>
              <div>
                <h2 className="font-display font-bold text-[#111315]">
                  {user.accountStatus === 'REJECTED' ? t('membership.rejectedTitle') : t('membership.expiredTitle')}
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  {latestRequest?.adminNote
                    ? t('membership.adminNote', { note: latestRequest.adminNote })
                    : t('membership.expiredDesc')}
                </p>
              </div>
            </div>

            {feedback && (
              <div className="rounded-2xl bg-lime-50 border border-lime-200 px-4 py-3 text-sm text-lime-900">
                {feedback}
              </div>
            )}

            <form onSubmit={handleRequestReactivation} className="space-y-3">
              <textarea
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={t('membership.notePlaceholder')}
                className="wellness-input"
              />
              <motion.button
                whileTap={{ scale: 0.98 }}
                type="submit"
                disabled={submitting}
                className="w-full flex items-center justify-center gap-2 wellness-btn-primary py-3.5 text-sm"
              >
                <RefreshCw className={`w-4 h-4 ${submitting ? 'animate-spin' : ''}`} />
                {submitting ? t('membership.submittingRequest') : t('membership.requestReactivation')}
              </motion.button>
            </form>
          </motion.section>
        )}

        {/* History */}
        <section className="wellness-card p-5">
          <div className="flex items-center gap-2 mb-3">
            <Sparkles className="w-4 h-4 text-lime-600" />
            <h3 className="font-display font-bold text-[#111315] text-base">{t('membership.historyTitle')}</h3>
          </div>
          {history.length === 0 ? (
            <p className="text-sm text-slate-500">{t('membership.noHistory')}</p>
          ) : (
            <div className="space-y-2.5">
              {history.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between rounded-2xl bg-[#F2F4EE] px-4 py-3"
                >
                  <div>
                    <p className="text-xs font-bold text-[#111315]">
                      {new Date(item.startAt).toLocaleDateString(locale)} →{' '}
                      {new Date(item.expiresAt).toLocaleDateString(locale)}
                    </p>
                    {item.notes && <p className="text-xs text-slate-500 mt-0.5">{item.notes}</p>}
                  </div>
                  <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-white text-slate-700">
                    {t(`status.${item.status}`)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
