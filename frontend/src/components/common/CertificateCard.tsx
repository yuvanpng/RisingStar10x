import { useState } from 'react';
import { motion } from 'framer-motion';
import { Award, Download, Eye, Lock, Sparkles, X } from 'lucide-react';
import {
  downloadCertificate,
  renderCertificateToDataUrl,
  type CertificateFormat,
  type CertificateParams
} from '../../utils/certificateGenerator';

interface CertificateCardProps {
  unlocked: boolean;
  progressCurrent: number;
  progressTarget: number;
  lockedTitle: string;
  lockedHint: string;
  certificateParams: CertificateParams;
  filenameBase: string;
}

export function CertificateCard({
  unlocked,
  progressCurrent,
  progressTarget,
  lockedTitle,
  lockedHint,
  certificateParams,
  filenameBase
}: CertificateCardProps) {
  const [busyFormat, setBusyFormat] = useState<CertificateFormat | 'preview' | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState('');

  const safeTarget = Math.max(1, progressTarget);
  const pct = Math.min(100, Math.round((progressCurrent * 100) / safeTarget));

  const handleDownload = async (format: CertificateFormat) => {
    setBusyFormat(format);
    setError('');
    try {
      await downloadCertificate(certificateParams, format, filenameBase);
    } catch {
      setError('Unable to generate certificate right now. Please try again.');
    } finally {
      setBusyFormat(null);
    }
  };

  const handlePreview = async () => {
    setBusyFormat('preview');
    setError('');
    try {
      const url = await renderCertificateToDataUrl(certificateParams, 'png');
      setPreviewUrl(url);
    } catch {
      setError('Unable to preview certificate right now.');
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
                Completion Certificate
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
        className="rounded-[28px] bg-gradient-to-br from-[#E2F3BD] via-[#F2F9E4] to-white border border-lime-300/80 p-5 space-y-4 shadow-sm"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-2xl bg-[#111315] text-lime-300 flex items-center justify-center shrink-0 shadow-sm">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-lime-900">
                <Sparkles className="w-3 h-3 text-lime-600" /> Certificate Unlocked
              </span>
              <h3 className="mt-1 font-display text-base font-extrabold text-[#111315]">
                {certificateParams.programTitle}
              </h3>
              <p className="text-xs text-slate-600">
                Awarded to <span className="font-semibold text-[#111315]">{certificateParams.recipientName}</span>
              </p>
            </div>
          </div>
        </div>

        {error && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
            {error}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={busyFormat !== null}
            onClick={handlePreview}
            className="flex-1 min-w-[120px] rounded-full bg-white border border-slate-200 px-4 py-2.5 text-xs font-bold text-[#111315] hover:bg-slate-50 transition flex items-center justify-center gap-1.5 disabled:opacity-60"
          >
            <Eye className="w-3.5 h-3.5" />
            {busyFormat === 'preview' ? 'Rendering...' : 'Preview'}
          </button>

          <button
            type="button"
            disabled={busyFormat !== null}
            onClick={() => handleDownload('png')}
            className="flex-1 min-w-[130px] wellness-btn-primary px-4 py-2.5 text-xs flex items-center justify-center gap-1.5 disabled:opacity-60"
          >
            <Download className="w-3.5 h-3.5 text-lime-300" />
            {busyFormat === 'png' ? 'Generating...' : 'Download PNG'}
          </button>

          <button
            type="button"
            disabled={busyFormat !== null}
            onClick={() => handleDownload('jpeg')}
            className="flex-1 min-w-[130px] rounded-full bg-[#14532D] text-white px-4 py-2.5 text-xs font-bold hover:bg-[#166534] transition flex items-center justify-center gap-1.5 disabled:opacity-60"
          >
            <Download className="w-3.5 h-3.5 text-lime-300" />
            {busyFormat === 'jpeg' ? 'Generating...' : 'Download JPEG'}
          </button>
        </div>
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
                  Certificate Preview
                </p>
                <h4 className="font-display font-bold text-base text-[#111315]">
                  {certificateParams.programTitle}
                </h4>
              </div>
              <button
                type="button"
                aria-label="Close preview"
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
                {busyFormat === 'png' ? 'Generating...' : 'Download PNG'}
              </button>
              <button
                type="button"
                disabled={busyFormat !== null}
                onClick={() => handleDownload('jpeg')}
                className="rounded-full bg-[#14532D] text-white px-5 py-2.5 text-xs font-bold hover:bg-[#166534] transition flex items-center gap-1.5 disabled:opacity-60"
              >
                <Download className="w-3.5 h-3.5 text-lime-300" />
                {busyFormat === 'jpeg' ? 'Generating...' : 'Download JPEG'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
