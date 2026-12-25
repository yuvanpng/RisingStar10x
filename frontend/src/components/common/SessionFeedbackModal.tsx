import { useState } from 'react';
import { motion } from 'framer-motion';
import { MessageSquareHeart, Star, X } from 'lucide-react';
import { feedbackService } from '../../services/feedbackService';
import { useLanguage } from '../../context/LanguageContext';
import type { SessionFeedbackType } from '../../types';

interface SessionFeedbackModalProps {
  sessionType: SessionFeedbackType;
  referenceId: string;
  sessionTitle: string;
  onSubmitted: () => void;
  onClose: () => void;
}

export function SessionFeedbackModal({
  sessionType,
  referenceId,
  sessionTitle,
  onSubmitted,
  onClose
}: SessionFeedbackModalProps) {
  const { t } = useLanguage();
  const [rating, setRating] = useState<number>(5);
  const [hoveredRating, setHoveredRating] = useState<number>(0);
  const [feedbackText, setFeedbackText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const activeRating = hoveredRating || rating;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (rating < 1 || rating > 5) {
      setError(t('feedback.ratingRequired'));
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await feedbackService.submitFeedback({
        sessionType,
        referenceId,
        sessionTitle,
        rating,
        feedbackText: feedbackText.trim() || undefined
      });
      onSubmitted();
    } catch {
      setError(t('feedback.error'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="w-full max-w-md rounded-[28px] bg-white border border-slate-200 shadow-2xl p-6 space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="h-10 w-10 rounded-full bg-[#DFF5B2] text-lime-950 flex items-center justify-center shrink-0">
              <MessageSquareHeart className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                {sessionType === 'YOGA' ? t('feedback.yogaSubtitle') : t('feedback.masterySubtitle')}
              </p>
              <h2 className="font-display text-lg font-extrabold text-[#111315] leading-snug">
                {t('feedback.howWasSession')}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('feedback.skip')}
            className="h-8 w-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-slate-600 bg-[#F2F4EE] rounded-2xl px-3.5 py-2.5 font-medium">
          {sessionTitle}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#111315]">{t('feedback.ratingLabel')}</label>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  onMouseEnter={() => setHoveredRating(star)}
                  onMouseLeave={() => setHoveredRating(0)}
                  aria-label={`${star} / 5`}
                  className="p-1.5 rounded-full hover:bg-amber-50 transition cursor-pointer"
                >
                  <Star
                    className={`w-7 h-7 transition ${
                      star <= activeRating
                        ? 'text-amber-400 fill-amber-400'
                        : 'text-slate-300'
                    }`}
                  />
                </button>
              ))}
              <span className="ml-2 text-xs font-bold text-slate-600">{rating} / 5</span>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="session-feedback-text" className="text-xs font-bold text-[#111315]">
              {t('feedback.commentLabel')}
            </label>
            <textarea
              id="session-feedback-text"
              rows={3}
              maxLength={2000}
              value={feedbackText}
              onChange={(e) => setFeedbackText(e.target.value)}
              placeholder={t('feedback.commentPlaceholder')}
              className="w-full rounded-2xl bg-[#F7F8F5] border border-slate-200 px-3.5 py-2.5 text-sm text-[#111315] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-lime-400"
            />
          </div>

          {error && (
            <p className="text-xs font-semibold text-rose-600">{error}</p>
          )}

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 py-3 text-xs font-bold transition"
            >
              {t('feedback.skip')}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-[2] wellness-btn-primary py-3 text-xs font-bold disabled:opacity-60"
            >
              {submitting ? t('feedback.submitting') : t('feedback.submit')}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
