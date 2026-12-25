import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  CheckCircle2,
  Compass,
  Flame,
  Home,
  Lock,
  Play,
  Sparkles,
  User as UserIcon
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { masteryService } from '../../services/masteryService';
import { useAuth } from '../../context/AuthContext';
import { CertificateCard } from '../../components/common/CertificateCard';
import { formatCertificateDate } from '../../utils/certificateGenerator';
import { resolveMediaUrl } from '../../utils/mediaUrl';
import type { MasteryCourseDetail } from '../../types';
import axios from 'axios';

const COURSE_TABS = [
  { slug: 'life-mastery', label: 'Life' },
  { slug: 'money-mastery', label: 'Money' },
  { slug: 'health-mastery', label: 'Health' }
];

export function MasteryCoursePage() {
  const { user } = useAuth();
  const { slug = 'life-mastery' } = useParams();
  const navigate = useNavigate();
  const [course, setCourse] = useState<MasteryCourseDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    setCourse(null);
    masteryService
      .getCourseDetail(slug)
      .then(setCourse)
      .catch((err) => {
        if (axios.isAxiosError(err) && err.response?.status === 403) {
          navigate('/membership', { replace: true });
        } else {
          setError('Unable to load mastery course.');
        }
      })
      .finally(() => setLoading(false));
  }, [slug, navigate]);

  return (
    <div className="min-h-screen bg-[#F7F8F5] pb-28">
      <header className="sticky top-0 z-30 bg-[#F7F8F5]/90 backdrop-blur-md px-4 py-4">
        <div className="mx-auto max-w-2xl flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              to="/dashboard"
              aria-label="Back to dashboard"
              className="h-10 w-10 rounded-full bg-white border border-slate-200 flex items-center justify-center text-[#111315] shadow-sm"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Sequential Mastery</p>
              <h1 className="font-display text-xl font-extrabold text-[#111315]">
                {course?.title || 'Mastery'}
              </h1>
            </div>
          </div>
        </div>

        {/* Course Switcher Pills */}
        <div className="mx-auto max-w-2xl mt-3 flex rounded-full bg-[#EAECE6] p-1">
          {COURSE_TABS.map((t) => (
            <button
              key={t.slug}
              onClick={() => navigate(`/mastery/${t.slug}`)}
              className={`flex-1 rounded-full py-2 text-xs font-bold transition ${
                slug === t.slug ? 'bg-[#111315] text-white shadow-sm' : 'text-slate-600'
              }`}
            >
              {t.label} Mastery
            </button>
          ))}
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 space-y-4">
        {loading && (
          <div className="space-y-3">
            <div className="h-44 rounded-[28px] bg-slate-200/70 animate-pulse" />
            <div className="h-24 rounded-[24px] bg-slate-200/70 animate-pulse" />
            <div className="h-24 rounded-[24px] bg-slate-200/70 animate-pulse" />
          </div>
        )}

        {error && <div className="wellness-card p-6 text-center text-sm text-rose-600">{error}</div>}

        {!loading && course && (
          <>
            {/* Course Hero + Progress */}
            <motion.section
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-[28px] bg-gradient-to-br from-[#E2F3BD] via-[#EEF7D9] to-white border border-lime-200/80 p-5 space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/85 px-2.5 py-0.5 text-[11px] font-bold text-lime-950">
                    <Sparkles className="w-3 h-3 text-lime-600" />
                    {course.completedSessions} / {course.totalSessions} Completed
                  </span>
                  <h2 className="mt-2 font-display text-xl font-extrabold text-[#111315]">{course.title}</h2>
                  <p className="text-xs text-slate-600 mt-0.5">{course.description}</p>
                </div>
                <img
                  src={resolveMediaUrl(course.thumbnailUrl)}
                  alt={course.title}
                  className="h-16 w-16 rounded-2xl object-cover border border-white shadow-sm shrink-0"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px] font-bold text-slate-600">
                  <span>Course Progress</span>
                  <span>{course.progressPercent}%</span>
                </div>
                <div className="h-2 w-full rounded-full bg-white/90 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#111315] transition-all duration-500"
                    style={{ width: `${course.progressPercent}%` }}
                  />
                </div>
              </div>
            </motion.section>

            {/* Mastery Completion Certificate (100% completion only) */}
            {(() => {
              const isMasteryComplete =
                course.totalSessions > 0 && course.completedSessions >= course.totalSessions;
              const completedDates = course.sessions
                .map((s) => s.completedAt)
                .filter((d): d is string => Boolean(d))
                .sort();
              const latestCompletedAt = completedDates[completedDates.length - 1];

              return (
                <CertificateCard
                  unlocked={isMasteryComplete}
                  progressCurrent={course.completedSessions}
                  progressTarget={course.totalSessions}
                  lockedTitle={`${course.title} Certificate`}
                  lockedHint={`Complete 100% of ${course.title} (all ${course.totalSessions} sessions) to unlock your downloadable certificate.`}
                  certificateParams={{
                    recipientName: user?.fullName || 'RisingStar Member',
                    certificateType: 'MASTERY',
                    programTitle: course.title,
                    subtitle: '100% Mastery Curriculum Completion',
                    description: `for successfully completing all ${course.totalSessions} sequential sessions and achieving 100% mastery in ${course.title} on RisingStar10x.`,
                    completionDate: formatCertificateDate(latestCompletedAt),
                    certificateId: `RS10X-${course.slug.replace(/-mastery$/i, '').toUpperCase()}-${(user?.id || 'MEMBER').slice(0, 8).toUpperCase()}`
                  }}
                  filenameBase={`risingstar10x-${course.slug}-${user?.fullName || 'certificate'}`}
                />
              );
            })()}

            {/* Ordered Sessions */}
            <section className="space-y-2.5">
              {course.sessions.map((session, idx) => {
                const isLocked = session.unlockStatus === 'LOCKED';
                const isCompleted = session.unlockStatus === 'COMPLETED';

                return (
                  <motion.div
                    key={session.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    onClick={() => {
                      if (!isLocked) {
                        navigate(`/mastery/${course.slug}/sessions/${session.id}`);
                      }
                    }}
                    className={`wellness-card p-4 flex items-center justify-between gap-3 transition ${
                      isLocked
                        ? 'opacity-65 cursor-not-allowed bg-slate-100/80'
                        : 'cursor-pointer hover:border-lime-300'
                    }`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div
                        className={`h-11 w-11 rounded-full flex items-center justify-center shrink-0 font-display font-bold text-sm ${
                          isCompleted
                            ? 'bg-[#DFF5B2] text-lime-950'
                            : isLocked
                              ? 'bg-slate-200 text-slate-500'
                              : 'bg-[#111315] text-lime-300'
                        }`}
                      >
                        {isCompleted ? (
                          <CheckCircle2 className="w-5 h-5" />
                        ) : isLocked ? (
                          <Lock className="w-4 h-4" />
                        ) : (
                          session.sessionNumber
                        )}
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-display font-bold text-sm text-[#111315] truncate">
                          {session.title}
                        </h3>
                        <p className="text-xs text-slate-500 line-clamp-1">
                          {isLocked ? 'Complete previous session to unlock' : session.description}
                        </p>
                      </div>
                    </div>

                    {!isLocked && (
                      <span
                        className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold ${
                          isCompleted
                            ? 'bg-[#F2F4EE] text-slate-700'
                            : 'bg-[#111315] text-white inline-flex items-center gap-1'
                        }`}
                      >
                        {isCompleted ? (
                          'Review'
                        ) : (
                          <>
                            <Play className="w-3 h-3 fill-white" /> Start
                          </>
                        )}
                      </span>
                    )}
                  </motion.div>
                );
              })}
            </section>
          </>
        )}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-md rounded-full bg-[#111315] text-white px-5 py-2.5 shadow-xl shadow-black/20 flex items-center justify-around">
        <Link to="/dashboard" className="flex flex-col items-center gap-0.5 text-slate-300 hover:text-white">
          <Home className="w-5 h-5" />
          <span className="text-[10px] font-semibold">Today</span>
        </Link>
        <Link to="/yoga" className="flex flex-col items-center gap-0.5 text-slate-300 hover:text-white">
          <Flame className="w-5 h-5" />
          <span className="text-[10px] font-semibold">Yoga</span>
        </Link>
        <Link to={`/mastery/${slug}`} className="flex flex-col items-center gap-0.5 text-lime-300">
          <Compass className="w-5 h-5" />
          <span className="text-[10px] font-semibold">Mastery</span>
        </Link>
        <Link to="/membership" className="flex flex-col items-center gap-0.5 text-slate-300 hover:text-white">
          <UserIcon className="w-5 h-5" />
          <span className="text-[10px] font-semibold">Account</span>
        </Link>
      </nav>
    </div>
  );
}
