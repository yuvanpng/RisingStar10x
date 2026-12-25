import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, AtSign, Award, Lock, Mail, User, UserCheck } from 'lucide-react';
import { AuthLayout } from '../../layouts/AuthLayout';
import { authService } from '../../services/authService';
import { useLanguage } from '../../context/LanguageContext';
import type { ApiErrorPayload, CoachApItem } from '../../types';
import axios from 'axios';

export function SignupPage() {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [form, setForm] = useState({
    fullName: '',
    username: '',
    email: '',
    coachName: '',
    apName: '',
    password: '',
    confirmPassword: '',
    acceptTerms: false
  });
  const [coaches, setCoaches] = useState<CoachApItem[]>([]);
  const [aps, setAps] = useState<CoachApItem[]>([]);
  const [optionsLoading, setOptionsLoading] = useState(true);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    authService
      .getRegistrationOptions()
      .then((res) => {
        setCoaches(res.coaches);
        setAps(res.aps);
      })
      .catch(() => {
        setError(t('auth.signup.optionsLoadError'));
      })
      .finally(() => setOptionsLoading(false));
  }, [t]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setFieldErrors({});
    const errors: Record<string, string> = {};
    if (form.username.trim().length < 3 || !/^[a-zA-Z0-9._-]+$/.test(form.username.trim())) {
      errors.username = t('auth.signup.usernameError');
    }
    if (!form.coachName) {
      errors.coachName = t('auth.signup.coachRequired');
    }
    if (!form.apName) {
      errors.apName = t('auth.signup.apRequired');
    }
    if (form.password.length < 8 || !/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).+$/.test(form.password)) {
      errors.password = t('auth.signup.passwordError');
    }
    if (form.password !== form.confirmPassword) {
      errors.confirmPassword = t('auth.signup.passwordMismatch');
    }
    if (!form.acceptTerms) {
      errors.acceptTerms = t('auth.signup.termsRequired');
    }
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    setLoading(true);
    try {
      await authService.signup(form);
      const normalizedEmail = form.email.trim().toLowerCase();
      localStorage.setItem('rs10x_pending_verify_email', normalizedEmail);
      sessionStorage.removeItem('rs10x_pending_verify_otp');
      navigate(`/verify-email?email=${encodeURIComponent(normalizedEmail)}`, { replace: true });
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.data) {
        const data = err.response.data as ApiErrorPayload;
        setError(data.message || t('auth.signup.errorFallback'));
        if (data.fieldErrors) setFieldErrors(data.fieldErrors);
      } else {
        setError(t('auth.signup.errorFallback'));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout title={t('auth.signup.title')} subtitle={t('auth.signup.subtitle')}>
      <form onSubmit={handleSubmit} className="space-y-3.5">
        {error && (
          <div className="rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">{t('auth.signup.fullName')}</label>
          <div className="relative">
            <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              required
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              placeholder={t('auth.signup.fullNamePlaceholder')}
              className="w-full rounded-2xl border border-slate-200 bg-slate-50/60 pl-10 pr-4 py-2.5 text-sm focus:border-emerald-500 focus:bg-white focus:outline-none"
            />
          </div>
          {fieldErrors.fullName && <p className="mt-1 text-xs text-rose-600">{fieldErrors.fullName}</p>}
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">{t('auth.signup.username')}</label>
          <div className="relative">
            <AtSign className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              required
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              placeholder={t('auth.signup.usernamePlaceholder')}
              className="w-full rounded-2xl border border-slate-200 bg-slate-50/60 pl-10 pr-4 py-2.5 text-sm focus:border-emerald-500 focus:bg-white focus:outline-none"
            />
          </div>
          {fieldErrors.username && <p className="mt-1 text-xs text-rose-600">{fieldErrors.username}</p>}
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">{t('auth.signup.email')}</label>
          <div className="relative">
            <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder={t('auth.signup.emailPlaceholder')}
              className="w-full rounded-2xl border border-slate-200 bg-slate-50/60 pl-10 pr-4 py-2.5 text-sm focus:border-emerald-500 focus:bg-white focus:outline-none"
            />
          </div>
          {fieldErrors.email && <p className="mt-1 text-xs text-rose-600">{fieldErrors.email}</p>}
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">{t('auth.signup.coach')}</label>
          <div className="relative">
            <UserCheck className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              required
              disabled={optionsLoading}
              value={form.coachName}
              onChange={(e) => setForm({ ...form, coachName: e.target.value })}
              className="w-full rounded-2xl border border-slate-200 bg-slate-50/60 pl-10 pr-4 py-2.5 text-sm focus:border-emerald-500 focus:bg-white focus:outline-none disabled:opacity-60"
            >
              <option value="">
                {optionsLoading
                  ? t('auth.signup.loadingCoaches')
                  : coaches.length === 0
                    ? t('auth.signup.noCoaches')
                    : t('auth.signup.selectCoach')}
              </option>
              {coaches.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          {fieldErrors.coachName && <p className="mt-1 text-xs text-rose-600">{fieldErrors.coachName}</p>}
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">{t('auth.signup.ap')}</label>
          <div className="relative">
            <Award className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              required
              disabled={optionsLoading}
              value={form.apName}
              onChange={(e) => setForm({ ...form, apName: e.target.value })}
              className="w-full rounded-2xl border border-slate-200 bg-slate-50/60 pl-10 pr-4 py-2.5 text-sm focus:border-emerald-500 focus:bg-white focus:outline-none disabled:opacity-60"
            >
              <option value="">
                {optionsLoading
                  ? t('auth.signup.loadingAps')
                  : aps.length === 0
                    ? t('auth.signup.noAps')
                    : t('auth.signup.selectAp')}
              </option>
              {aps.map((a) => (
                <option key={a.id} value={a.name}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>
          {fieldErrors.apName && <p className="mt-1 text-xs text-rose-600">{fieldErrors.apName}</p>}
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">{t('auth.signup.password')}</label>
          <div className="relative">
            <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="password"
              required
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder={t('auth.signup.passwordPlaceholder')}
              className="w-full rounded-2xl border border-slate-200 bg-slate-50/60 pl-10 pr-4 py-2.5 text-sm focus:border-emerald-500 focus:bg-white focus:outline-none"
            />
          </div>
          {fieldErrors.password && <p className="mt-1 text-xs text-rose-600">{fieldErrors.password}</p>}
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">{t('auth.signup.confirmPassword')}</label>
          <div className="relative">
            <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="password"
              required
              value={form.confirmPassword}
              onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
              placeholder={t('auth.signup.confirmPlaceholder')}
              className="w-full rounded-2xl border border-slate-200 bg-slate-50/60 pl-10 pr-4 py-2.5 text-sm focus:border-emerald-500 focus:bg-white focus:outline-none"
            />
          </div>
          {fieldErrors.confirmPassword && <p className="mt-1 text-xs text-rose-600">{fieldErrors.confirmPassword}</p>}
        </div>

        <label className="flex items-start gap-2.5 pt-1 text-xs text-slate-600 cursor-pointer">
          <input
            type="checkbox"
            checked={form.acceptTerms}
            onChange={(e) => setForm({ ...form, acceptTerms: e.target.checked })}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
          />
          <span>{t('auth.signup.termsText')}</span>
        </label>
        {fieldErrors.acceptTerms && <p className="text-xs text-rose-600">{fieldErrors.acceptTerms}</p>}

        <motion.button
          whileTap={{ scale: 0.98 }}
          type="submit"
          disabled={loading}
          className="w-full flex items-center justify-center gap-2 wellness-btn-primary py-3.5 text-sm disabled:opacity-60"
        >
          {loading ? t('auth.signup.submitting') : t('auth.signup.submit')}
          {!loading && <ArrowRight className="w-4 h-4" />}
        </motion.button>
      </form>

      <p className="mt-5 text-center text-sm text-slate-600">
        {t('auth.signup.alreadyMember')}{' '}
        <Link to="/login" className="font-semibold text-emerald-700 hover:underline">
          {t('auth.signup.signIn')}
        </Link>
      </p>
    </AuthLayout>
  );
}
