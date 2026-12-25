import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, BookOpen, ExternalLink } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { contentService } from '../../services/contentService';
import { useLanguage } from '../../context/LanguageContext';
import { LanguageSwitcher } from '../../components/common/LanguageSwitcher';
import { MediaPlayer } from '../../components/common/MediaPlayer';
import type { ContentItemDetail } from '../../types';
import axios from 'axios';

export function ContentDetailPage() {
  const { slug = '', contentId = '' } = useParams();
  const navigate = useNavigate();
  const { t, tc } = useLanguage();
  const [item, setItem] = useState<ContentItemDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!contentId) return;
    setLoading(true);
    setError('');
    setItem(null);
    contentService
      .getContentDetail(contentId)
      .then(setItem)
      .catch((err) => {
        if (axios.isAxiosError(err) && err.response?.status === 403) {
          if (err.response.data?.error === 'CATEGORY_LOCKED') {
            setError(err.response.data?.message || t('categories.lockedError'));
            return;
          }
          navigate('/membership', { replace: true });
        } else if (axios.isAxiosError(err) && err.response?.status === 404) {
          setError(t('content.notFound'));
        } else {
          setError(t('content.detailLoadError'));
        }
      })
      .finally(() => setLoading(false));
  }, [contentId, navigate, t]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F7F8F5] px-4 pt-6 max-w-2xl mx-auto space-y-4">
        <div className="h-10 w-32 rounded-full bg-slate-200/70 animate-pulse" />
        <div className="h-60 rounded-[28px] bg-slate-200/70 animate-pulse" />
        <div className="h-40 rounded-[28px] bg-slate-200/70 animate-pulse" />
      </div>
    );
  }

  if (error || !item) {
    return (
      <div className="min-h-screen bg-[#F7F8F5] px-4 py-12 text-center space-y-4">
        <p className="font-display font-bold text-[#111315]">{error || t('content.notFound')}</p>
        <Link to={`/categories/${slug}`} className="inline-flex wellness-btn-primary px-5 py-2.5 text-xs">
          {t('common.backToCategory')}
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F8F5] pb-20">
      <header className="sticky top-0 z-30 bg-[#F7F8F5]/90 backdrop-blur-md px-4 py-4">
        <div className="mx-auto max-w-2xl flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to={`/categories/${slug}`}
              className="h-10 w-10 rounded-full bg-white border border-slate-200 flex items-center justify-center text-[#111315] shadow-sm shrink-0"
              aria-label={t('common.backToCategory')}
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 truncate">
              {tc(item.categoryName)}
            </span>
          </div>
          <LanguageSwitcher className="shrink-0" />
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 space-y-5">
        {/* Media Player / Thumbnail */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="wellness-card overflow-hidden"
        >
          <div className="p-2 sm:p-3 pb-0">
            <MediaPlayer
              mediaType={item.mediaType}
              thumbnailUrl={item.thumbnailUrl}
              videoUrl={item.videoUrl}
              title={tc(item.title)}
              className="aspect-video"
              lockSeek
            />
          </div>

          <div className="p-5 sm:p-6 space-y-3">
            <h1 className="font-display text-2xl font-extrabold text-[#111315] leading-tight">
              {tc(item.title)}
            </h1>
            <p className="text-sm font-medium text-slate-600">{tc(item.detailedDescription)}</p>
          </div>
        </motion.div>

        {/* Educational Guide */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08 }}
          className="wellness-card p-5 sm:p-6 space-y-3"
        >
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-full bg-[#DFF5B2] flex items-center justify-center text-lime-950">
              <BookOpen className="w-4 h-4" />
            </div>
            <h2 className="font-display font-bold text-base text-[#111315]">{t('content.educationalGuide')}</h2>
          </div>
          <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
            {tc(item.educationalText)}
          </p>
        </motion.section>

        {item.supportingResources && (
          <section className="wellness-card p-5 space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
              <ExternalLink className="w-3.5 h-3.5" /> {t('content.supportingResources')}
            </div>
            <p className="text-sm text-slate-700 whitespace-pre-line">{item.supportingResources}</p>
          </section>
        )}
      </main>
    </div>
  );
}
