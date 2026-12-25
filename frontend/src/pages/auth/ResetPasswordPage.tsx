import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AuthLayout } from '../../layouts/AuthLayout';
import { authService } from '../../services/authService';
import { useLanguage } from '../../context/LanguageContext';
import axios from 'axios';
import type { ApiErrorPayload } from '../../types';

export function ResetPasswordPage() {
  const { t } = useLanguage();
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!token) {
      setError(t('auth.reset.missingToken'));
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(t('auth.reset.mismatch'));
      return;
    }
    setLoading(true);
    try {
      const res = await authService.resetPassword(token, newPassword, confirmPassword);
      setMessage(res.message);
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.data) {
        setError((err.response.data as ApiErrorPayload).message || t('auth.reset.errorFallback'));
      } else {
        setError(t('auth.reset.errorFallback'));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout title={t('auth.reset.title')} subtitle={t('auth.reset.subtitle')}>
      {message ? (
        <div className="space-y-4 text-center">
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800">
            {message}
          </div>
          <Link
            to="/login"
            className="inline-flex w-full items-center justify-center rounded-2xl bg-emerald-600 text-white font-semibold py-3.5 text-sm"
          >
            {t('auth.login.signIn')}
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {!token && (
            <div className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-800">
              {t('auth.reset.missingToken')}{' '}
              <Link to="/forgot-password" className="font-semibold underline">
                {t('auth.reset.requestNewLink')}
              </Link>
            </div>
          )}
          {error && (
            <div className="rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}
          <input
            type="password"
            required
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder={t('auth.reset.newPassword')}
            className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm focus:border-emerald-500 focus:outline-none"
          />
          <input
            type="password"
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder={t('auth.reset.confirmPassword')}
            className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm focus:border-emerald-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading || !token}
            className="w-full rounded-2xl bg-emerald-600 text-white font-semibold py-3.5 text-sm hover:bg-emerald-700 disabled:opacity-50 transition"
          >
            {loading ? t('auth.reset.submitting') : t('auth.reset.submit')}
          </button>
        </form>
      )}
    </AuthLayout>
  );
}
