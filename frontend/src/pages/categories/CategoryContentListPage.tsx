import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, BookOpen, ChevronRight, Play } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { contentService } from '../../services/contentService';
import { useLanguage } from '../../context/LanguageContext';
import { LanguageSwitcher } from '../../components/common/LanguageSwitcher';
import { resolveMediaUrl } from '../../utils/mediaUrl';
import type { ContentItemSummary } from '../../types';
import axios from 'axios';

export function CategoryContentListPage() {
  const { slug = '' } = useParams();
  const navigate = useNavigate();
  const { t, tc } = useLanguage();
  const [items, setItems] = useState<ContentItemSummary[]>([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fallbackTitle = slug
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
  const categoryName = tc(items[0]?.categoryName || fallbackTitle);

  useEffect(() => {
    if (slug === 'yoga') {
      navigate('/yoga', { replace: true });
      return;
    }
    if (slug === 'life-mastery' || slug === 'money-mastery' || slug === 'health-mastery') {
      navigate(`/mastery/${slug}`, { replace: true });
      return;
    }
    setPage(0);
  }, [slug, navigate]);

  useEffect(() => {
    if (slug === 'yoga' || slug === 'life-mastery' || slug === 'money-mastery' || slug === 'health-mastery') {
      return;
    }
    setLoading(true);
    setError('');
    setItems([]);
    contentService
      .getCategoryContent(slug, page, 20)
      .then((res) => {
        setItems(res.content);
        setTotalPages(res.totalPages);
      })
      .catch((err) => {
        if (axios.isAxiosError(err) && err.response?.status === 403) {
          if (err.response.data?.error === 'CATEGORY_LOCKED') {
            setError(err.response.data?.message || t('categories.lockedError'));
            return;
          }
          navigate('/membership', { replace: true });
        } else {
          setError(t('categories.loadError'));
        }
      })
      .finally(() => setLoading(false));
  }, [slug, page, navigate, t]);

  return (
    <div className="min-h-screen bg-[#F7F8F5] pb-24">
      <header className="sticky top-0 z-30 bg-[#F7F8F5]/90 backdrop-blur-md px-4 py-4">
        <div className="mx-auto max-w-2xl flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/dashboard"
              className="h-10 w-10 rounded-full bg-white border border-slate-200 flex items-center justify-center text-[#111315] shadow-sm shrink-0"
              aria-label={t('common.backToDashboard')}
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{t('categories.wellnessLibrary')}</p>
              <h1 className="font-display text-xl font-extrabold text-[#111315] leading-tight truncate">{categoryName}</h1>
            </div>
          </div>
          <LanguageSwitcher className="shrink-0" />
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 pt-2 space-y-4">
        {loading && (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-32 rounded-[28px] bg-slate-200/70 animate-pulse" />
            ))}
          </div>
        )}

        {error && (
          <div className="wellness-card p-6 text-center text-sm text-rose-600">{error}</div>
        )}

        {!loading && !error && items.length === 0 && (
          <div className="wellness-card p-8 text-center space-y-2">
            <BookOpen className="w-8 h-8 text-slate-400 mx-auto" />
            <p className="font-display font-bold text-[#111315]">{t('categories.noContent')}</p>
            <p className="text-xs text-slate-500">{t('categories.noContentDesc', { category: categoryName })}</p>
          </div>
        )}

        {!loading &&
          !error &&
          items.map((item, idx) => (
            <motion.article
              key={item.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              whileTap={{ scale: 0.985 }}
              onClick={() => navigate(`/categories/${slug}/${item.id}`)}
              className="cursor-pointer wellness-card overflow-hidden flex flex-col sm:flex-row hover:border-lime-300 transition"
            >
              <div className="relative sm:w-44 aspect-[16/10] sm:aspect-auto bg-slate-100 shrink-0">
                <img
                  src={resolveMediaUrl(item.thumbnailUrl)}
                  alt={tc(item.title)}
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
                {item.mediaType === 'IMAGE_PLACEHOLDER' && (
                  <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full bg-black/70 backdrop-blur-sm text-white px-2.5 py-0.5 text-[10px] font-semibold">
                    <Play className="w-2.5 h-2.5 fill-white" /> {t('categories.videoComingSoon')}
                  </span>
                )}
              </div>
              <div className="p-4 flex-1 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="font-display font-bold text-base text-[#111315] leading-snug">
                    {tc(item.title)}
                  </h2>
                  <p className="mt-1 text-xs text-slate-500 line-clamp-2">{tc(item.shortDescription)}</p>
                </div>
                <span className="h-9 w-9 rounded-full bg-[#F2F4EE] flex items-center justify-center text-[#111315] shrink-0">
                  <ChevronRight className="w-4 h-4" />
                </span>
              </div>
            </motion.article>
          ))}

        {!loading && !error && totalPages > 1 && (
          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              disabled={page <= 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              className="rounded-full bg-white border border-slate-200 px-4 py-2 text-xs font-semibold disabled:opacity-50"
            >
              {t('common.previous')}
            </button>
            <span className="text-xs text-slate-500">
              {t('common.pageOf', { page: page + 1, total: totalPages })}
            </span>
            <button
              type="button"
              disabled={page + 1 >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-full bg-white border border-slate-200 px-4 py-2 text-xs font-semibold disabled:opacity-50"
            >
              {t('common.next')}
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
