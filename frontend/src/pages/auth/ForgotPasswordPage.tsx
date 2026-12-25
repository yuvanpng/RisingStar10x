import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { AuthLayout } from '../../layouts/AuthLayout';
import { authService } from '../../services/authService';
import { useLanguage } from '../../context/LanguageContext';
import type { ApiErrorPayload } from '../../types';

export function ForgotPasswordPage() {
  const { t } = useLanguage();
  const [identifier, setIdentifier] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage('');
    setError('');
    setLoading(true);
    try {
      const res = await authService.forgotPassword(identifier.trim());
      setMessage(res.message);
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.data) {
        setError((err.response.data as ApiErrorPayload).message || t('auth.forgot.errorFallback'));
      } else {
        setError(t('auth.forgot.errorFallback'));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout title={t('auth.forgot.title')} subtitle={t('auth.forgot.subtitle')}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {message && (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800">
            {message}
          </div>
        )}
        {error && (
          <div className="rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}
        <input
          type="text"
          required
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
          placeholder={t('auth.login.emailOrUsername')}
          className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm focus:border-emerald-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-2xl bg-emerald-600 text-white font-semibold py-3.5 text-sm hover:bg-emerald-700 transition"
        >
          {loading ? t('auth.forgot.submitting') : t('auth.forgot.submit')}
        </button>
      </form>
      <p className="mt-5 text-center text-sm text-slate-600">
        <Link to="/login" className="font-semibold text-emerald-700 hover:underline">
          {t('auth.forgot.backToLogin')}
        </Link>
      </p>
    </AuthLayout>
  );
}
