import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Compass,
  Flame,
  Home,
  Sparkles,
  User as UserIcon
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { yogaService } from '../../services/yogaService';
import { useAuth } from '../../context/AuthContext';
import { MediaPlayer } from '../../components/common/MediaPlayer';
import { SessionFeedbackModal } from '../../components/common/SessionFeedbackModal';
import { CertificateCard } from '../../components/common/CertificateCard';
import { formatCertificateDate } from '../../utils/certificateGenerator';
import { summarizeYogaWeeks, YOGA_WEEK_REQUIRED_DAYS } from '../../utils/yogaWeeks';
import type { YogaLogItem, YogaSessionCard, YogaTodayResponse } from '../../types';
import axios from 'axios';

export function YogaPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [todayData, setTodayData] = useState<YogaTodayResponse | null>(null);
  const [history, setHistory] = useState<YogaLogItem[]>([]);
  const [selectedEarnedWeekIso, setSelectedEarnedWeekIso] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [completingDate, setCompletingDate] = useState<string | null>(null);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  const [promptSession, setPromptSession] = useState<YogaSessionCard | null>(null);
  const [videoWatchedByDate, setVideoWatchedByDate] = useState<Record<string, boolean>>({});
  const [videoWarningByDate, setVideoWarningByDate] = useState<Record<string, string>>({});

  const loadAll = async () => {
    setError('');
    try {
      const [td, hist] = await Promise.all([yogaService.getToday(), yogaService.getHistory(0, 50)]);
      setTodayData(td);
      setHistory(hist.content);
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 403) {
        navigate('/membership', { replace: true });
      } else {
        setError('Unable to load Yoga schedule. Please make sure the backend is running.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const completeYogaSession = async (session: YogaSessionCard) => {
    if (completingDate === session.sessionDate || session.state === 'COMPLETED') return;
    setCompletingDate(session.sessionDate);
    setFeedback('');
    setVideoWarningByDate((prev) => ({ ...prev, [session.sessionDate]: '' }));
    try {
      await yogaService.completeSession(session.sessionDate);
      setFeedback(`Completed Yoga session for ${session.sessionDate}!`);
      setPromptSession(session);
      await loadAll();
    } catch {
      setFeedback('Unable to log completion. Please try again.');
    } finally {
      setCompletingDate(null);
    }
  };

  const handleCompleteClick = (session: YogaSessionCard) => {
    const hasVideo = session.mediaType === 'VIDEO' && !!session.videoUrl?.trim();
    if (hasVideo && !videoWatchedByDate[session.sessionDate]) {
      setVideoWarningByDate((prev) => ({
        ...prev,
        [session.sessionDate]: 'Please finish watching the full video before marking this session complete.'
      }));
      return;
    }
    void completeYogaSession(session);
  };

  const handleVideoEnded = (session: YogaSessionCard) => {
    setVideoWatchedByDate((prev) => ({ ...prev, [session.sessionDate]: true }));
    setVideoWarningByDate((prev) => ({ ...prev, [session.sessionDate]: '' }));
  };

  const renderSessionCard = (session: YogaSessionCard, isYesterday: boolean) => {
    const isCompleted = session.state === 'COMPLETED';
    const isBusy = completingDate === session.sessionDate;

    return (
      <motion.section
        key={session.sessionDate}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className={`wellness-card overflow-hidden ${isYesterday ? 'border-amber-500' : 'border-[#111315]'}`}
      >
        <div className="p-2 pb-0 space-y-2">
          <div className="flex items-center justify-between px-2 pt-1">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold ${
                isCompleted
                  ? 'bg-lime-200 text-lime-950'
                  : isYesterday
                    ? 'bg-amber-100 text-amber-950'
                    : 'bg-slate-100 text-[#111315]'
              }`}
            >
              {isCompleted ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" /> Completed
                </>
              ) : isYesterday ? (
                <>
                  <Clock className="w-3.5 h-3.5" /> Pending (Yesterday)
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5 text-lime-600" /> Available Today
                </>
              )}
            </span>

            <span className="rounded-full bg-slate-900/80 text-white px-2.5 py-1 text-[10px] font-semibold">
              {session.weekdayName} • {session.sessionDate}
            </span>
          </div>
          <MediaPlayer
            mediaType={session.mediaType}
            thumbnailUrl={session.thumbnailUrl}
            videoUrl={session.videoUrl}
            title={session.title}
            className="aspect-[16/10]"
            lockSeek
            onVideoEnded={() => handleVideoEnded(session)}
          />
        </div>

        <div className="p-5 space-y-3">
          <div>
            <h2 className="font-display text-lg font-extrabold text-[#111315]">{session.title}</h2>
            <p className="text-xs text-slate-500 mt-0.5">{session.description}</p>
          </div>

          <div className="rounded-2xl bg-[#F2F4EE] p-3.5 text-xs text-slate-700 leading-relaxed">
            {session.educationalText}
          </div>

          {!isCompleted ? (
            (() => {
              const hasVideo = session.mediaType === 'VIDEO' && !!session.videoUrl?.trim();
              const isLockedByVideo = hasVideo && !videoWatchedByDate[session.sessionDate];
              return (
                <div className="space-y-2">
                  {(videoWarningByDate[session.sessionDate] || isLockedByVideo) && (
                    <div className="rounded-2xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs font-semibold text-amber-900">
                      {videoWarningByDate[session.sessionDate] ||
                        'Watch the full video above to unlock the completion button.'}
                    </div>
                  )}
                  <motion.button
                    whileTap={isLockedByVideo ? undefined : { scale: 0.98 }}
                    disabled={isBusy || isLockedByVideo}
                    onClick={() => handleCompleteClick(session)}
                    className="w-full wellness-btn-primary py-3.5 text-sm flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <CheckCircle2 className="w-4 h-4 text-lime-300" />
                    {isBusy
                      ? 'Logging completion...'
                      : isYesterday
                        ? 'Mark Yesterday Completed'
                        : 'Mark Today Completed'}
                  </motion.button>
                </div>
              );
            })()
          ) : (
            <div className="rounded-2xl bg-[#E9F5D0] px-4 py-3 text-xs font-semibold text-lime-950 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-lime-700 shrink-0" />
              <span>
                Completed for {session.sessionDate}
                {!isYesterday && session.mediaType === 'VIDEO' && session.videoUrl
                  ? ' — you can rewatch today’s video anytime.'
                  : ''}
              </span>
            </div>
          )}
        </div>
      </motion.section>
    );
  };

  return (
    <div className="min-h-screen bg-[#F7F8F5] pb-28">
      <header className="sticky top-0 z-30 bg-[#F7F8F5]/90 backdrop-blur-md px-4 py-4">
        <div className="mx-auto max-w-2xl flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              to="/dashboard"
              aria-label="Back to dashboard"
              className="h-10 w-10 rounded-full bg-white border border-slate-200 flex items-center justify-center text-[#111315] shadow-sm"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Daily Practice</p>
              <h1 className="font-display text-xl font-extrabold text-[#111315]">Yoga Schedule</h1>
            </div>
          </div>
          {todayData && (
            <span className="rounded-full bg-white border border-slate-200 px-3 py-1 text-xs font-bold text-slate-700">
              IST {todayData.businessDateIst}
            </span>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 space-y-5">
        {error && (
          <div className="wellness-card p-4 text-sm text-rose-600 text-center">
            {error}
          </div>
        )}

        {feedback && (
          <div className="rounded-2xl bg-[#E9F5D0] border border-lime-300 px-4 py-3 text-sm font-medium text-lime-950">
            {feedback}
          </div>
        )}

        {loading && (
          <div className="space-y-4">
            <div className="h-72 rounded-[28px] bg-slate-200/70 animate-pulse" />
            <div className="h-40 rounded-[28px] bg-slate-200/70 animate-pulse" />
          </div>
        )}

        {!loading && todayData && (
          <>
            {todayData.yesterdayPendingSession &&
              renderSessionCard(todayData.yesterdayPendingSession, true)}

            {renderSessionCard(todayData.todaySession, false)}

            {(() => {
              const { currentWeek, earnedWeeks } = summarizeYogaWeeks(history, todayData.businessDateIst);
              const activeEarnedWeek =
                earnedWeeks.find((w) => w.weekStartIso === selectedEarnedWeekIso) || earnedWeeks[0];

              return (
                <div className="space-y-4">
                  {!currentWeek.eligible && (
                    <CertificateCard
                      unlocked={false}
                      progressCurrent={currentWeek.completedDays}
                      progressTarget={YOGA_WEEK_REQUIRED_DAYS}
                      lockedTitle={`Weekly Yoga Certificate • ${currentWeek.weekLabel}`}
                      lockedHint={`Complete at least 6 of 7 days (Mon–Sun, 1 miss allowed) for ${currentWeek.fullWeekDisplay} to unlock this week's certificate.`}
                      certificateParams={{
                        recipientName: user?.fullName || 'RisingStar Member',
                        certificateType: 'YOGA_WEEK',
                        programTitle: `Weekly Yoga Practice — ${currentWeek.weekLabel}`,
                        subtitle: `${currentWeek.dateRangeLabel} (Monday – Sunday)`,
                        description: `in recognition of completing Yoga for the ${currentWeek.fullWeekDisplay} (${currentWeek.completedDays} of 7 days) on RisingStar10x.`,
                        completionDate: formatCertificateDate(currentWeek.latestCompletedAt),
                        certificateId: `RS10X-YOGA-${currentWeek.weekStartIso.replace(/-/g, '')}`
                      }}
                      filenameBase={`risingstar10x-yoga-${currentWeek.weekStartIso}`}
                    />
                  )}

                  {activeEarnedWeek && (
                    <div className="space-y-2.5">
                      {earnedWeeks.length > 1 && (
                        <div className="flex items-center justify-between gap-2 px-1">
                          <span className="text-xs font-bold text-slate-600">
                            Earned Weekly Certificates ({earnedWeeks.length})
                          </span>
                          <select
                            value={activeEarnedWeek.weekStartIso}
                            onChange={(e) => setSelectedEarnedWeekIso(e.target.value)}
                            className="rounded-full bg-white border border-slate-200 px-3 py-1.5 text-xs font-semibold text-[#111315]"
                          >
                            {earnedWeeks.map((w) => (
                              <option key={w.weekStartIso} value={w.weekStartIso}>
                                {w.weekLabel} ({w.dateRangeLabel})
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      <CertificateCard
                        unlocked
                        progressCurrent={activeEarnedWeek.completedDays}
                        progressTarget={YOGA_WEEK_REQUIRED_DAYS}
                        lockedTitle={`Weekly Yoga Certificate • ${activeEarnedWeek.weekLabel}`}
                        lockedHint=""
                        certificateParams={{
                          recipientName: user?.fullName || 'RisingStar Member',
                          certificateType: 'YOGA_WEEK',
                          programTitle: `Weekly Yoga Practice — ${activeEarnedWeek.weekLabel}`,
                          subtitle: `${activeEarnedWeek.dateRangeLabel} (Monday – Sunday)`,
                          description: `in recognition of completing Yoga for the ${activeEarnedWeek.fullWeekDisplay} (${activeEarnedWeek.completedDays} of 7 days completed) on RisingStar10x.`,
                          completionDate: formatCertificateDate(activeEarnedWeek.latestCompletedAt),
                          certificateId: `RS10X-YOGA-${activeEarnedWeek.weekStartIso.replace(/-/g, '')}-${(user?.id || 'MEMBER').slice(0, 6).toUpperCase()}`
                        }}
                        filenameBase={`risingstar10x-yoga-${activeEarnedWeek.weekStartIso}-${user?.fullName || 'certificate'}`}
                      />
                    </div>
                  )}
                </div>
              );
            })()}
          </>
        )}

        {/* Completion History */}
        <section className="wellness-card p-5 space-y-3">
          <div className="flex items-center gap-2">
            <CalendarCheck className="w-4 h-4 text-lime-700" />
            <h3 className="font-display font-bold text-base text-[#111315]">Completion History</h3>
          </div>
          {history.length === 0 ? (
            <p className="text-xs text-slate-500">No completed Yoga sessions yet. Complete today&apos;s flow above!</p>
          ) : (
            <div className="space-y-2">
              {history.map((log) => (
                <div
                  key={log.id}
                  className="flex items-center justify-between rounded-2xl bg-[#F2F4EE] px-4 py-3"
                >
                  <div>
                    <p className="text-xs font-bold text-[#111315]">{log.title}</p>
                    <p className="text-[11px] text-slate-500">
                      {log.weekdayName} • {log.sessionDate}
                    </p>
                  </div>
                  <span className="rounded-full bg-lime-200 text-lime-950 px-2.5 py-0.5 text-[11px] font-bold">
                    {log.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      {promptSession && (
        <SessionFeedbackModal
          sessionType="YOGA"
          referenceId={promptSession.sessionDate}
          sessionTitle={`${promptSession.title} (${promptSession.sessionDate})`}
          onSubmitted={() => {
            setPromptSession(null);
            setFeedback('Thank you for your feedback!');
          }}
          onClose={() => setPromptSession(null)}
        />
      )}

      {/* Mobile Bottom Navigation */}
      <nav className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-md rounded-full bg-[#111315] text-white px-5 py-2.5 shadow-xl shadow-black/20 flex items-center justify-around">
        <Link to="/dashboard" className="flex flex-col items-center gap-0.5 text-slate-300 hover:text-white">
          <Home className="w-5 h-5" />
          <span className="text-[10px] font-semibold">Today</span>
        </Link>
        <Link to="/yoga" className="flex flex-col items-center gap-0.5 text-lime-300">
          <Flame className="w-5 h-5" />
          <span className="text-[10px] font-semibold">Yoga</span>
        </Link>
        <Link to="/mastery/life-mastery" className="flex flex-col items-center gap-0.5 text-slate-300 hover:text-white">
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
