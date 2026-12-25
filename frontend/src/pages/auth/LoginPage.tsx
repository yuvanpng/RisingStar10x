import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { AuthLayout } from '../../layouts/AuthLayout';
import { authService } from '../../services/authService';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import type { ApiErrorPayload } from '../../types';
import axios from 'axios';

export function LoginPage() {
  const navigate = useNavigate();
  const { loginSuccess } = useAuth();
  const { t } = useLanguage();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const performLogin = async (id: string, pass: string) => {
    setError('');
    setLoading(true);
    try {
      const res = await authService.login(id, pass);
      loginSuccess(res.accessToken, res.user);
      if (res.user.roles.includes('ROLE_ADMIN')) {
        navigate('/admin');
      } else if (res.user.accountStatus === 'ACTIVE') {
        navigate('/dashboard');
      } else {
        navigate('/membership');
      }
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.data) {
        const data = err.response.data as ApiErrorPayload;
        if (data.error === 'EMAIL_NOT_VERIFIED') {
          const trimmedId = id.trim();
          if (trimmedId.includes('@')) {
            const normalizedEmail = trimmedId.toLowerCase();
            localStorage.setItem('rs10x_pending_verify_email', normalizedEmail);
            navigate(`/verify-email?email=${encodeURIComponent(normalizedEmail)}&from=login`);
          } else {
            navigate('/verify-email?from=login');
          }
          return;
        }
        setError(data.message || t('auth.login.errorFallback'));
      } else {
        setError(t('auth.login.errorFallback'));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    performLogin(identifier, password);
  };

  return (
    <AuthLayout title={t('auth.login.title')} subtitle={t('auth.login.subtitle')}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700"
          >
            <p>{error}</p>
          </motion.div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-500 mb-1.5">
            {t('auth.login.emailOrUsername')}
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              required
              autoComplete="username"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder={t('auth.login.emailOrUsernamePlaceholder')}
              className="wellness-input pl-11"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-xs font-semibold text-slate-500">{t('auth.login.password')}</label>
            <Link to="/forgot-password" className="text-xs font-semibold text-slate-700 hover:underline">
              {t('auth.login.forgotPassword')}
            </Link>
          </div>
          <div className="relative">
            <Lock className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type={showPass ? 'text' : 'password'}
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="wellness-input pl-11 pr-11"
            />
            <button
              type="button"
              onClick={() => setShowPass(!showPass)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              aria-label="Toggle password visibility"
            >
              {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <motion.button
          whileTap={{ scale: 0.98 }}
          type="submit"
          disabled={loading}
          className="w-full flex items-center justify-center gap-2 wellness-btn-primary py-3.5 text-sm disabled:opacity-60"
        >
          {loading ? t('auth.login.signingIn') : t('auth.login.signIn')}
          {!loading && <ArrowRight className="w-4 h-4" />}
        </motion.button>
      </form>

      <p className="mt-5 text-center text-sm text-slate-500">
        {t('auth.login.newHere')}{' '}
        <Link to="/signup" className="font-semibold text-[#111315] hover:underline">
          {t('auth.login.createAccount')}
        </Link>
      </p>
    </AuthLayout>
  );
}
