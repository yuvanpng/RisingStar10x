import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, BookOpen, CheckCircle2 } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { masteryService } from '../../services/masteryService';
import { MediaPlayer } from '../../components/common/MediaPlayer';
import { SessionFeedbackModal } from '../../components/common/SessionFeedbackModal';
import type { MasterySessionDetail } from '../../types';
import axios from 'axios';

export function MasterySessionPage() {
  const { slug = 'life-mastery', sessionId = '' } = useParams();
  const navigate = useNavigate();
  const [session, setSession] = useState<MasterySessionDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [completing, setCompleting] = useState(false);
  const [showFeedbackPrompt, setShowFeedbackPrompt] = useState(false);
  const [videoWatched, setVideoWatched] = useState(false);
  const [videoWarning, setVideoWarning] = useState('');
  const [error, setError] = useState('');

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
          setError(err.response.data?.message || 'This session is locked.');
        } else {
          setError('Unable to load session.');
        }
      })
      .finally(() => setLoading(false));
  }, [slug, sessionId, navigate]);

  const completeMasterySession = async () => {
    if (!session || completing || session.unlockStatus === 'COMPLETED') return;
    setCompleting(true);
    setVideoWarning('');
    try {
      await masteryService.completeSession(session.id);
      setSession((prev) => (prev ? { ...prev, unlockStatus: 'COMPLETED' } : prev));
      setShowFeedbackPrompt(true);
    } catch {
      setError('Unable to complete session.');
    } finally {
      setCompleting(false);
    }
  };

  const handleCompleteClick = () => {
    if (!session) return;
    const hasVideo = session.mediaType === 'VIDEO' && !!session.videoUrl?.trim();
    if (hasVideo && !videoWatched) {
      setVideoWarning('Please finish watching the full video before completing this session.');
      return;
    }
    void completeMasterySession();
  };

  const handleVideoEnded = () => {
    setVideoWatched(true);
    setVideoWarning('');
  };

  return (
    <div className="min-h-screen bg-[#F7F8F5] pb-20">
      <header className="sticky top-0 z-30 bg-[#F7F8F5]/90 backdrop-blur-md px-4 py-4">
        <div className="mx-auto max-w-2xl flex items-center gap-3">
          <Link
            to={`/mastery/${slug}`}
            aria-label="Back to course"
            className="h-10 w-10 rounded-full bg-white border border-slate-200 flex items-center justify-center text-[#111315] shadow-sm"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
            {session?.courseTitle || 'Mastery Session'}
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 space-y-5">
        {loading && <div className="h-64 rounded-[28px] bg-slate-200/70 animate-pulse" />}

        {error && (
          <div className="wellness-card p-6 text-center space-y-3">
            <p className="text-sm font-semibold text-rose-600">{error}</p>
            <Link to={`/mastery/${slug}`} className="inline-flex wellness-btn-primary px-5 py-2.5 text-xs">
              Back to Course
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
                  title={session.title}
                  className="aspect-video"
                  lockSeek
                  onVideoEnded={handleVideoEnded}
                />
              </div>

              <div className="p-5 sm:p-6 space-y-2">
                <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[#111315]">
                  {session.title}
                </h1>
                <p className="text-sm text-slate-600">{session.description}</p>
              </div>
            </motion.div>

            <section className="wellness-card p-5 sm:p-6 space-y-3">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-full bg-[#DFF5B2] flex items-center justify-center text-lime-950">
                  <BookOpen className="w-4 h-4" />
                </div>
                <h2 className="font-display font-bold text-base text-[#111315]">Session Lesson</h2>
              </div>
              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                {session.educationalText}
              </p>
            </section>

            {session.unlockStatus === 'COMPLETED' ? (
              <div className="rounded-3xl bg-[#E9F5D0] border border-lime-300 p-4 flex items-center justify-center gap-2 text-sm font-bold text-lime-950">
                <CheckCircle2 className="w-5 h-5 text-lime-700" />
                Session Completed
              </div>
            ) : (
              (() => {
                const hasVideo = session.mediaType === 'VIDEO' && !!session.videoUrl?.trim();
                const isLockedByVideo = hasVideo && !videoWatched;
                return (
                  <div className="space-y-2">
                    {(videoWarning || isLockedByVideo) && (
                      <div className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs font-semibold text-amber-900">
                        {videoWarning || 'Watch the full video above to unlock the Complete Session button.'}
                      </div>
                    )}
                    <motion.button
                      whileTap={isLockedByVideo ? undefined : { scale: 0.98 }}
                      disabled={completing || isLockedByVideo}
                      onClick={handleCompleteClick}
                      className="w-full wellness-btn-primary py-4 text-sm flex items-center justify-center gap-2 shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <CheckCircle2 className="w-4 h-4 text-lime-300" />
                      {completing ? 'Completing...' : 'Complete Session & Unlock Next'}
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
          sessionTitle={`${session.courseTitle} — ${session.title}`}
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
