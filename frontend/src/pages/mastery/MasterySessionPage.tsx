import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, BookOpen, CheckCircle2 } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { masteryService } from '../../services/masteryService';
import { useLanguage } from '../../context/LanguageContext';
import { LanguageSwitcher } from '../../components/common/LanguageSwitcher';
import { MediaPlayer } from '../../components/common/MediaPlayer';
import { SessionFeedbackModal } from '../../components/common/SessionFeedbackModal';
import type { MasterySessionDetail } from '../../types';
import axios from 'axios';

export function MasterySessionPage() {
  const { slug = 'life-mastery', sessionId = '' } = useParams();
  const navigate = useNavigate();
  const { t, tc } = useLanguage();
  const [session, setSession] = useState<MasterySessionDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [completing, setCompleting] = useState(false);
  const [showFeedbackPrompt, setShowFeedbackPrompt] = useState(false);
  const [videoWatched, setVideoWatched] = useState(false);
  const [videoWarning, setVideoWarning] = useState('');
  const [error, setError] = useState('');
  const completingRef = useRef(false);

  useEffect(() => {
    if (!sessionId) return;
    setLoading(true);
    setError('');
    setSession(null);
    setVideoWatched(false);
    setVideoWarning('');
    masteryService
      .getSessionDetail(slug, sessionId)
      .then(setSession)
      .catch((err) => {
        if (axios.isAxiosError(err) && err.response?.status === 403) {
          const code = err.response.data?.error;
          if (code === 'MEMBERSHIP_REQUIRED' || code === 'MEMBERSHIP_EXPIRED' || code === 'ACCOUNT_DEACTIVATED') {
            navigate('/membership', { replace: true });
            return;
          }
          setError(err.response.data?.message || t('mastery.sessionLocked'));
        } else {
          setError(t('mastery.sessionLoadError'));
        }
      })
      .finally(() => setLoading(false));
  }, [slug, sessionId, navigate, t]);

  const completeMasterySession = async () => {
    if (!session || completingRef.current || completing || session.unlockStatus === 'COMPLETED') return;
    completingRef.current = true;
    setCompleting(true);
    setVideoWarning('');
    try {
      await masteryService.completeSession(session.id);
      setSession((prev) => (prev ? { ...prev, unlockStatus: 'COMPLETED' } : prev));
      setShowFeedbackPrompt(true);
    } catch {
      setError(t('mastery.sessionCompleteError'));
    } finally {
      completingRef.current = false;
      setCompleting(false);
    }
  };

  const handleCompleteClick = () => {
    if (!session) return;
    const hasVideo = session.mediaType === 'VIDEO' && !!session.videoUrl?.trim();
    if (hasVideo && !videoWatched) {
      setVideoWarning(t('mastery.watchFullVideoError'));
      return;
    }
    void completeMasterySession();
  };

  const handleVideoEnded = () => {
    setVideoWatched(true);
    setVideoWarning('');
    if (session && session.unlockStatus !== 'COMPLETED') {
      void completeMasterySession();
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F8F5] pb-20">
      <header className="sticky top-0 z-30 bg-[#F7F8F5]/90 backdrop-blur-md px-4 py-4">
        <div className="mx-auto max-w-2xl flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to={`/mastery/${slug}`}
              aria-label={t('common.backToCourse')}
              className="h-10 w-10 rounded-full bg-white border border-slate-200 flex items-center justify-center text-[#111315] shadow-sm shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 truncate">
              {session ? tc(session.courseTitle) : t('mastery.sessionTitleFallback')}
            </span>
          </div>
          <LanguageSwitcher className="shrink-0" />
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 space-y-5">
        {loading && <div className="h-64 rounded-[28px] bg-slate-200/70 animate-pulse" />}

        {error && (
          <div className="wellness-card p-6 text-center space-y-3">
            <p className="text-sm font-semibold text-rose-600">{error}</p>
            <Link to={`/mastery/${slug}`} className="inline-flex wellness-btn-primary px-5 py-2.5 text-xs">
              {t('mastery.backToCourseOverview')}
            </Link>
          </div>
        )}

        {!loading && session && (
          <>
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="wellness-card overflow-hidden"
            >
              <div className="p-2 sm:p-3 pb-0">
                <MediaPlayer
                  mediaType={session.mediaType}
                  thumbnailUrl={session.thumbnailUrl}
                  videoUrl={session.videoUrl}
                  title={tc(session.title)}
                  className="aspect-video"
                  lockSeek
                  onVideoEnded={handleVideoEnded}
                />
              </div>

              <div className="p-5 sm:p-6 space-y-2">
                <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[#111315]">
                  {tc(session.title)}
                </h1>
                <p className="text-sm text-slate-600">{tc(session.description)}</p>
              </div>
            </motion.div>

            <section className="wellness-card p-5 sm:p-6 space-y-3">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-full bg-[#DFF5B2] flex items-center justify-center text-lime-950">
                  <BookOpen className="w-4 h-4" />
                </div>
                <h2 className="font-display font-bold text-base text-[#111315]">{t('mastery.sessionLesson')}</h2>
              </div>
              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                {tc(session.educationalText)}
              </p>
            </section>

            {session.unlockStatus === 'COMPLETED' ? (
              <div className="rounded-3xl bg-[#E9F5D0] border border-lime-300 p-4 flex items-center justify-center gap-2 text-sm font-bold text-lime-950">
                <CheckCircle2 className="w-5 h-5 text-lime-700" />
                {t('mastery.sessionCompleted')}
              </div>
            ) : (
              (() => {
                const hasVideo = session.mediaType === 'VIDEO' && !!session.videoUrl?.trim();
                const isLockedByVideo = hasVideo && !videoWatched;
                return (
                  <div className="space-y-2">
                    {(videoWarning || isLockedByVideo) && (
                      <div className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs font-semibold text-amber-900">
                        {videoWarning || t('mastery.watchFullVideoHint')}
                      </div>
                    )}
                    <motion.button
                      whileTap={isLockedByVideo ? undefined : { scale: 0.98 }}
                      disabled={completing || isLockedByVideo}
                      onClick={handleCompleteClick}
                      className="w-full wellness-btn-primary py-4 text-sm flex items-center justify-center gap-2 shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <CheckCircle2 className="w-4 h-4 text-lime-300" />
                      {completing ? t('mastery.completingSession') : t('mastery.completeAndUnlock')}
                    </motion.button>
                  </div>
                );
              })()
            )}
          </>
        )}
      </main>

      {showFeedbackPrompt && session && (
        <SessionFeedbackModal
          sessionType="MASTERY"
          referenceId={session.id}
          sessionTitle={`${tc(session.courseTitle)} — ${tc(session.title)}`}
          onSubmitted={() => {
            setShowFeedbackPrompt(false);
            navigate(`/mastery/${slug}`);
          }}
          onClose={() => {
            setShowFeedbackPrompt(false);
            navigate(`/mastery/${slug}`);
          }}
        />
      )}
    </div>
  );
}
