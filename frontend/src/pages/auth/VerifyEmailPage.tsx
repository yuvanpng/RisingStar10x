import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, KeyRound, Mail } from 'lucide-react';
import { AuthLayout } from '../../layouts/AuthLayout';
import { authService } from '../../services/authService';
import axios from 'axios';
import type { ApiErrorPayload } from '../../types';

const PENDING_EMAIL_KEY = 'rs10x_pending_verify_email';
const PENDING_OTP_KEY = 'rs10x_pending_verify_otp';

export function VerifyEmailPage() {
  const [params, setParams] = useSearchParams();
  const initialEmail = params.get('email') || localStorage.getItem(PENDING_EMAIL_KEY) || '';
  const fromLogin = params.get('from') === 'login';

  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState(() => sessionStorage.getItem(PENDING_OTP_KEY) || '');
  const [status, setStatus] = useState<'idle' | 'success'>('idle');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [resendMsg, setResendMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    const trimmed = email.trim().toLowerCase();
    if (trimmed) {
      localStorage.setItem(PENDING_EMAIL_KEY, trimmed);
      if (params.get('email') !== trimmed) {
        const next = new URLSearchParams(params);
        next.set('email', trimmed);
        setParams(next, { replace: true });
      }
    }
  }, [email, params, setParams]);

  const handleOtpChange = (val: string) => {
    const digits = val.replace(/\D/g, '');
    setOtp(digits);
    sessionStorage.setItem(PENDING_OTP_KEY, digits);
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setResendMsg('');
    if (!/^[0-9]{6}$/.test(otp.trim())) {
      setError('Enter the 6-digit OTP sent to your email.');
      return;
    }
    setLoading(true);
    try {
      await authService.verifyEmail(email.trim(), otp.trim());
      localStorage.removeItem(PENDING_EMAIL_KEY);
      sessionStorage.removeItem(PENDING_OTP_KEY);
      setStatus('success');
      setMessage('Your email is verified! An administrator will review and activate your 30-day membership.');
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.data) {
        setError((err.response.data as ApiErrorPayload).message || 'OTP verification failed.');
      } else {
        setError('Verification failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setError('');
    setResendMsg('');
    if (!email.trim()) {
      setError('Enter your registered email address to resend the OTP.');
      return;
    }
    setResending(true);
    try {
      const res = await authService.resendVerification(email.trim());
      setResendMsg(res.message);
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.data) {
        setError((err.response.data as ApiErrorPayload).message || 'Could not send verification OTP.');
      } else {
        setError('Network error. Please try again.');
      }
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthLayout title="Email Verification" subtitle="Enter the 6-digit OTP sent to your Gmail">
      {status === 'success' ? (
        <div className="py-4 text-center space-y-4">
          <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
          <p className="text-sm text-slate-700">{message}</p>
          <Link
            to="/login"
            className="inline-flex w-full items-center justify-center rounded-2xl bg-emerald-600 text-white font-semibold py-3.5 text-sm hover:bg-emerald-700 transition"
          >
            Continue to Sign In
          </Link>
        </div>
      ) : (
        <form onSubmit={handleVerify} className="space-y-3.5">
          {fromLogin && !error && !resendMsg && (
            <div className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-800">
              Your email is not verified yet. Enter the 6-digit verification code sent to your email, or click Resend OTP to receive a new one.
            </div>
          )}
          {error && (
            <div className="rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}
          {resendMsg && (
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800">
              {resendMsg}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@gmail.com"
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 pl-10 pr-4 py-3 text-sm focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">6-Digit OTP</label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                value={otp}
                onChange={(e) => handleOtpChange(e.target.value)}
                placeholder="123456"
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 pl-10 pr-4 py-3 text-sm tracking-[0.25em] font-semibold focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-2xl bg-emerald-600 text-white font-semibold py-3 text-sm hover:bg-emerald-700 disabled:opacity-60 transition"
          >
            {loading ? 'Verifying...' : 'Verify OTP'}
          </button>

          <button
            type="button"
            onClick={handleResend}
            disabled={resending}
            className="w-full rounded-2xl bg-slate-900 text-white font-semibold py-3 text-sm hover:bg-slate-800 disabled:opacity-60 transition"
          >
            {resending ? 'Sending OTP...' : 'Resend OTP'}
          </button>

          <p className="pt-2 text-center text-sm text-slate-600">
            <Link to="/login" className="font-semibold text-emerald-700 hover:underline">
              Back to Sign In
            </Link>
          </p>
        </form>
      )}
    </AuthLayout>
  );
}
