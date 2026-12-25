import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Award, Clock, Download, Eye, Lock, Sparkles, X } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import {
  downloadCertificate,
  formatCertificateDate,
  renderCertificateToDataUrl,
  type CertificateFormat,
  type CertificateParams
} from '../../utils/certificateGenerator';

export const CERTIFICATE_DOWNLOAD_WINDOW_MS = 2 * 24 * 60 * 60 * 1000; // 2 days

function getDownloadWindowStatus(completedAt: string | null | undefined, nowMs: number) {
  if (!completedAt) {
    return { isExpired: false, expiresAtMs: null as number | null, remainingLabel: null as string | null };
  }
  const completedMs = new Date(completedAt).getTime();
  if (!Number.isFinite(completedMs)) {
    return { isExpired: false, expiresAtMs: null as number | null, remainingLabel: null as string | null };
  }
  const expiresAtMs = completedMs + CERTIFICATE_DOWNLOAD_WINDOW_MS;
  const remainingMs = expiresAtMs - nowMs;
  if (remainingMs <= 0) {
    return { isExpired: true, expiresAtMs, remainingLabel: null as string | null };
  }
  const totalMinutes = Math.ceil(remainingMs / 60000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;

  let remainingLabel: string;
  if (days > 0) {
    remainingLabel = `${days}d ${hours}h left`;
  } else if (hours > 0) {
    remainingLabel = `${hours}h ${minutes}m left`;
  } else {
    remainingLabel = `${minutes}m left`;
  }

  return { isExpired: false, expiresAtMs, remainingLabel };
}

interface CertificateCardProps {
  unlocked: boolean;
  progressCurrent: number;
  progressTarget: number;
  lockedTitle: string;
  lockedHint: string;
  certificateParams: CertificateParams;
  filenameBase: string;
  completedAt?: string | null;
}

export function CertificateCard({
  unlocked,
  progressCurrent,
  progressTarget,
  lockedTitle,
  lockedHint,
  certificateParams,
  filenameBase,
  completedAt
}: CertificateCardProps) {
  const { t } = useLanguage();
  const [busyFormat, setBusyFormat] = useState<CertificateFormat | 'preview' | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [autoDownloadedNotice, setAutoDownloadedNotice] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const autoDownloadAttemptedRef = useRef<string | null>(null);

  const safeTarget = Math.max(1, progressTarget);
  const pct = Math.min(100, Math.round((progressCurrent * 100) / safeTarget));
  const { isExpired, expiresAtMs, remainingLabel } = getDownloadWindowStatus(completedAt, nowMs);

  useEffect(() => {
    if (!unlocked || isExpired || expiresAtMs === null) return;
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 60000);
    return () => window.clearInterval(interval);
  }, [unlocked, isExpired, expiresAtMs]);

  useEffect(() => {
    if (!unlocked || isExpired) return;
    const certId = certificateParams.certificateId;
    if (!certId || autoDownloadAttemptedRef.current === certId) return;

    const storageKey = `rs10x_cert_autodownloaded_${certId}`;
    try {
      if (window.localStorage.getItem(storageKey)) {
        autoDownloadAttemptedRef.current = certId;
        return;
      }
    } catch {
      // Ignore storage read errors
    }

    autoDownloadAttemptedRef.current = certId;
    try {
      window.localStorage.setItem(storageKey, new Date().toISOString());
    } catch {
      // Ignore storage write errors
    }

    downloadCertificate(certificateParams, 'png', filenameBase)
      .then(() => {
        setAutoDownloadedNotice(true);
      })
      .catch(() => {
        // Allow manual retry if auto-download failed
        try {
          window.localStorage.removeItem(storageKey);
        } catch {
          // Ignore storage errors
        }
      });
  }, [unlocked, isExpired, certificateParams, filenameBase]);

  const handleDownload = async (format: CertificateFormat) => {
    if (isExpired) return;
    setBusyFormat(format);
    setError('');
    try {
      await downloadCertificate(certificateParams, format, filenameBase);
    } catch {
      setError(t('cert.generateError'));
    } finally {
      setBusyFormat(null);
    }
  };

  const handlePreview = async () => {
    if (isExpired) return;
    setBusyFormat('preview');
    setError('');
    try {
      const url = await renderCertificateToDataUrl(certificateParams, 'png');
      setPreviewUrl(url);
    } catch {
      setError(t('cert.previewError'));
    } finally {
      setBusyFormat(null);
    }
  };

  if (!unlocked) {
    return (
      <section className="wellness-card p-5 space-y-3 bg-white/80">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                {t('cert.title')}
              </p>
              <h3 className="font-display font-bold text-sm text-[#111315]">{lockedTitle}</h3>
            </div>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-bold text-slate-600">
            {progressCurrent} / {safeTarget}
          </span>
        </div>

        <p className="text-xs text-slate-500 leading-relaxed">{lockedHint}</p>

        <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
          <div
            className="h-full rounded-full bg-lime-500 transition-all duration-500"
            style={{ width: `${pct}%` }}
          />
        </div>
      </section>
    );
  }

  return (
    <>
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className={`rounded-[28px] border p-5 space-y-4 shadow-sm ${
          isExpired
            ? 'bg-slate-50 border-slate-200'
            : 'bg-gradient-to-br from-[#E2F3BD] via-[#F2F9E4] to-white border-lime-300/80'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`h-12 w-12 rounded-2xl flex items-center justify-center shrink-0 shadow-sm ${
                isExpired ? 'bg-slate-200 text-slate-500' : 'bg-[#111315] text-lime-300'
              }`}
            >
              <Award className="w-6 h-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                    isExpired ? 'bg-slate-200 text-slate-600' : 'bg-white/90 text-lime-900'
                  }`}
                >
                  {isExpired ? (
                    <>
                      <Clock className="w-3 h-3 text-slate-500" /> {t('cert.expired')}
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3 h-3 text-lime-600" /> {t('cert.unlocked')}
                    </>
                  )}
                </span>
                {!isExpired && remainingLabel && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100/90 px-2.5 py-0.5 text-[10px] font-bold text-amber-900">
                    <Clock className="w-3 h-3" /> {remainingLabel}
                  </span>
                )}
              </div>
              <h3 className="mt-1 font-display text-base font-extrabold text-[#111315]">
                {certificateParams.programTitle}
              </h3>
              <p className="text-xs text-slate-600">
                {t('cert.awardedTo')}<span className="font-semibold text-[#111315]">{certificateParams.recipientName}</span>
              </p>
            </div>
          </div>
        </div>

        {autoDownloadedNotice && !isExpired && (
          <div className="rounded-xl bg-white/90 border border-lime-300 px-3 py-2 text-xs font-medium text-lime-950">
            {expiresAtMs !== null
              ? t('cert.autoDownloaded2d')
              : t('cert.autoDownloadedAnytime')}
          </div>
        )}

        {error && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
            {error}
          </div>
        )}

        {isExpired ? (
          <div className="rounded-2xl bg-white border border-slate-200 px-3.5 py-3 text-xs text-slate-600 leading-relaxed">
            {t('cert.expiredNotice')}
            <span className="font-semibold text-[#111315]">
              {expiresAtMs !== null ? formatCertificateDate(new Date(expiresAtMs).toISOString()) : 'completion + 2 days'}
            </span>
            .
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={busyFormat !== null}
              onClick={handlePreview}
              className="flex-1 min-w-[120px] rounded-full bg-white border border-slate-200 px-4 py-2.5 text-xs font-bold text-[#111315] hover:bg-slate-50 transition flex items-center justify-center gap-1.5 disabled:opacity-60"
            >
              <Eye className="w-3.5 h-3.5" />
              {busyFormat === 'preview' ? t('cert.rendering') : t('cert.preview')}
            </button>

            <button
              type="button"
              disabled={busyFormat !== null}
              onClick={() => handleDownload('png')}
              className="flex-1 min-w-[130px] wellness-btn-primary px-4 py-2.5 text-xs flex items-center justify-center gap-1.5 disabled:opacity-60"
            >
              <Download className="w-3.5 h-3.5 text-lime-300" />
              {busyFormat === 'png' ? t('cert.downloading') : t('cert.downloadPng')}
            </button>

            <button
              type="button"
              disabled={busyFormat !== null}
              onClick={() => handleDownload('jpeg')}
              className="flex-1 min-w-[130px] rounded-full bg-[#14532D] text-white px-4 py-2.5 text-xs font-bold hover:bg-[#166534] transition flex items-center justify-center gap-1.5 disabled:opacity-60"
            >
              <Download className="w-3.5 h-3.5 text-lime-300" />
              {busyFormat === 'jpeg' ? t('cert.downloading') : t('cert.downloadJpeg')}
            </button>
          </div>
        )}
      </motion.section>

      {previewUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPreviewUrl(null)}
        >
          <div
            className="bg-white rounded-[28px] max-w-3xl w-full p-4 sm:p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  {t('cert.previewHeader')}
                </p>
                <h4 className="font-display font-bold text-base text-[#111315]">
                  {certificateParams.programTitle}
                </h4>
              </div>
              <button
                type="button"
                aria-label={t('common.close')}
                onClick={() => setPreviewUrl(null)}
                className="h-9 w-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-50">
              <img
                src={previewUrl}
                alt={`${certificateParams.programTitle} Certificate`}
                className="w-full h-auto block"
              />
            </div>

            <div className="flex flex-wrap justify-end gap-2.5">
              <button
                type="button"
                disabled={busyFormat !== null}
                onClick={() => handleDownload('png')}
                className="wellness-btn-primary px-5 py-2.5 text-xs flex items-center gap-1.5 disabled:opacity-60"
              >
                <Download className="w-3.5 h-3.5 text-lime-300" />
                {busyFormat === 'png' ? t('cert.downloading') : t('cert.downloadPng')}
              </button>
              <button
                type="button"
                disabled={busyFormat !== null}
                onClick={() => handleDownload('jpeg')}
                className="rounded-full bg-[#14532D] text-white px-5 py-2.5 text-xs font-bold hover:bg-[#166534] transition flex items-center gap-1.5 disabled:opacity-60"
              >
                <Download className="w-3.5 h-3.5 text-lime-300" />
                {busyFormat === 'jpeg' ? t('cert.downloading') : t('cert.downloadJpeg')}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
