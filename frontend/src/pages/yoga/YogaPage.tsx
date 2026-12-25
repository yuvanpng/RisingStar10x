import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  CalendarCheck,
  Check,
  CheckCircle2,
  Clock,
  Compass,
  Flame,
  Home,
  Sparkles,
  User as UserIcon,
  X
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { yogaService } from '../../services/yogaService';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { LanguageSwitcher } from '../../components/common/LanguageSwitcher';
import { MediaPlayer } from '../../components/common/MediaPlayer';
import { SessionFeedbackModal } from '../../components/common/SessionFeedbackModal';
import { CertificateCard } from '../../components/common/CertificateCard';
import { formatCertificateDate } from '../../utils/certificateGenerator';
import { getCurrentWeekDaysUpToDate, summarizeYogaWeeks, YOGA_WEEK_REQUIRED_DAYS } from '../../utils/yogaWeeks';
import type { YogaLogItem, YogaSessionCard, YogaTodayResponse, YogaWeekdayTitleItem } from '../../types';
import axios from 'axios';

export function YogaPage() {
  const { user } = useAuth();
  const { t, tc } = useLanguage();
  const navigate = useNavigate();
  const [todayData, setTodayData] = useState<YogaTodayResponse | null>(null);
  const [history, setHistory] = useState<YogaLogItem[]>([]);
  const [scheduleTitles, setScheduleTitles] = useState<YogaWeekdayTitleItem[]>([]);
  const [selectedEarnedWeekIso, setSelectedEarnedWeekIso] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [completingDate, setCompletingDate] = useState<string | null>(null);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  const [promptSession, setPromptSession] = useState<YogaSessionCard | null>(null);
  const [videoWatchedByDate, setVideoWatchedByDate] = useState<Record<string, boolean>>({});
  const [videoWarningByDate, setVideoWarningByDate] = useState<Record<string, string>>({});
  const completingDateRef = useRef<string | null>(null);

  const loadAll = async () => {
    setError('');
    try {
      const [td, hist, titles] = await Promise.all([
        yogaService.getToday(),
        yogaService.getHistory(0, 50),
        yogaService.getScheduleTitles().catch(() => [])
      ]);
      setTodayData(td);
      setHistory(hist.content);
      setScheduleTitles(titles);
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 403) {
        if (err.response.data?.error === 'CATEGORY_LOCKED') {
          setError(err.response.data?.message || t('categories.lockedError'));
          return;
        }
        navigate('/membership', { replace: true });
      } else {
        setError(t('yoga.loadError'));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const completeYogaSession = async (session: YogaSessionCard) => {
    if (
      completingDateRef.current === session.sessionDate ||
      completingDate === session.sessionDate ||
      session.state === 'COMPLETED'
    ) {
      return;
    }
    completingDateRef.current = session.sessionDate;
    setCompletingDate(session.sessionDate);
    setFeedback('');
    setVideoWarningByDate((prev) => ({ ...prev, [session.sessionDate]: '' }));
    try {
      await yogaService.completeSession(session.sessionDate);
      setFeedback(t('yoga.completedSuccess', { date: session.sessionDate }));
      setPromptSession(session);
      await loadAll();
    } catch {
      setFeedback(t('yoga.completeError'));
    } finally {
      completingDateRef.current = null;
      setCompletingDate(null);
    }
  };

  const handleCompleteClick = (session: YogaSessionCard) => {
    const hasVideo = session.mediaType === 'VIDEO' && !!session.videoUrl?.trim();
    if (hasVideo && !videoWatchedByDate[session.sessionDate]) {
      setVideoWarningByDate((prev) => ({
        ...prev,
        [session.sessionDate]: t('yoga.watchFullVideoError')
      }));
      return;
    }
    void completeYogaSession(session);
  };

  const handleVideoEnded = (session: YogaSessionCard) => {
    setVideoWatchedByDate((prev) => ({ ...prev, [session.sessionDate]: true }));
    setVideoWarningByDate((prev) => ({ ...prev, [session.sessionDate]: '' }));
    if (session.state !== 'COMPLETED') {
      void completeYogaSession(session);
    }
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
                  <CheckCircle2 className="w-3.5 h-3.5" /> {t('common.completed')}
                </>
              ) : isYesterday ? (
                <>
                  <Clock className="w-3.5 h-3.5" /> {t('yoga.pendingYesterday')}
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5 text-lime-600" /> {t('yoga.availableToday')}
                </>
              )}
            </span>

            <span className="rounded-full bg-slate-900/80 text-white px-2.5 py-1 text-[10px] font-semibold">
              {tc(session.weekdayName)} • {session.sessionDate}
            </span>
          </div>
          <MediaPlayer
            mediaType={session.mediaType}
            thumbnailUrl={session.thumbnailUrl}
            videoUrl={session.videoUrl}
            title={tc(session.title)}
            className="aspect-[16/10]"
            lockSeek
            onVideoEnded={() => handleVideoEnded(session)}
          />
        </div>

        <div className="p-5 space-y-3">
          <div>
            <h2 className="font-display text-lg font-extrabold text-[#111315]">{tc(session.title)}</h2>
            <p className="text-xs text-slate-500 mt-0.5">{tc(session.description)}</p>
          </div>

          <div className="rounded-2xl bg-[#F2F4EE] p-3.5 text-xs text-slate-700 leading-relaxed">
            {tc(session.educationalText)}
          </div>

          {!isCompleted ? (
            (() => {
              const hasVideo = session.mediaType === 'VIDEO' && !!session.videoUrl?.trim();
              const isLockedByVideo = hasVideo && !videoWatchedByDate[session.sessionDate];
              return (
                <div className="space-y-2">
                  {(videoWarningByDate[session.sessionDate] || isLockedByVideo) && (
                    <div className="rounded-2xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs font-semibold text-amber-900">
                      {videoWarningByDate[session.sessionDate] || t('yoga.watchFullVideoHint')}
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
                      ? t('yoga.loggingCompletion')
                      : isYesterday
                        ? t('yoga.markYesterdayComplete')
                        : t('yoga.markTodayComplete')}
                  </motion.button>
                </div>
              );
            })()
          ) : (
            <div className="rounded-2xl bg-[#E9F5D0] px-4 py-3 text-xs font-semibold text-lime-950 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-lime-700 shrink-0" />
              <span>
                {t('yoga.completedForDate', { date: session.sessionDate })}
                {!isYesterday && session.mediaType === 'VIDEO' && session.videoUrl
                  ? t('yoga.rewatchAnytime')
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
        <div className="mx-auto max-w-2xl flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/dashboard"
              aria-label={t('common.backToDashboard')}
              className="h-10 w-10 rounded-full bg-white border border-slate-200 flex items-center justify-center text-[#111315] shadow-sm shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{t('yoga.dailyPractice')}</p>
              <h1 className="font-display text-xl font-extrabold text-[#111315] truncate">{t('yoga.title')}</h1>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {todayData && (
              <span className="hidden sm:inline-flex rounded-full bg-white border border-slate-200 px-3 py-1 text-xs font-bold text-slate-700">
                {t('yoga.istLabel', { date: todayData.businessDateIst })}
              </span>
            )}
            <LanguageSwitcher />
          </div>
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
                      lockedTitle={t('yoga.weeklyCertTitle', { week: currentWeek.weekLabel })}
                      lockedHint={t('yoga.weeklyCertLockedHint', { range: currentWeek.fullWeekDisplay })}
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
                            {t('yoga.earnedCertsCount', { count: earnedWeeks.length })}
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
                        lockedTitle={t('yoga.weeklyCertTitle', { week: activeEarnedWeek.weekLabel })}
                        lockedHint=""
                        completedAt={activeEarnedWeek.latestCompletedAt}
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
            <h3 className="font-display font-bold text-base text-[#111315]">{t('yoga.completionHistory')}</h3>
          </div>
          {(() => {
            const completedByDate = new Map<string, YogaLogItem>();
            for (const log of history) {
              if (log.status === 'COMPLETED') {
                completedByDate.set(log.sessionDate, log);
              }
            }

            const titleByWeekday = new Map<number, string>();
            for (const item of scheduleTitles) {
              titleByWeekday.set(item.weekday, item.title);
            }

            const titleByDate = new Map<string, string>();
            if (todayData?.todaySession) {
              titleByDate.set(todayData.todaySession.sessionDate, todayData.todaySession.title);
            }
            if (todayData?.yesterdayPendingSession) {
              titleByDate.set(
                todayData.yesterdayPendingSession.sessionDate,
                todayData.yesterdayPendingSession.title
              );
            }

            const weekDays = getCurrentWeekDaysUpToDate(todayData?.businessDateIst);

            return (
              <div className="space-y-2">
                {weekDays.map((day) => {
                  const completedLog = completedByDate.get(day.sessionDate);
                  const isDone = Boolean(completedLog);
                  const title =
                    completedLog?.title ||
                    titleByDate.get(day.sessionDate) ||
                    titleByWeekday.get(day.weekdayNumber) ||
                    `${day.weekdayName} Yoga`;

                  return (
                    <div
                      key={day.sessionDate}
                      className="flex items-center justify-between rounded-2xl bg-[#F2F4EE] px-4 py-3"
                    >
                      <div>
                        <p className="text-xs font-bold text-[#111315]">{tc(title)}</p>
                        <p className="text-[11px] text-slate-500">
                          {tc(day.weekdayName)} • {day.sessionDate}
                        </p>
                      </div>
                      {isDone ? (
                        <span
                          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-600"
                          title={t('common.completed')}
                          aria-label={t('common.completed')}
                        >
                          <Check className="w-4 h-4 stroke-[2.5]" />
                        </span>
                      ) : (
                        <span
                          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-rose-100 text-rose-600"
                          title={t('yoga.notCompleted')}
                          aria-label={t('yoga.notCompleted')}
                        >
                          <X className="w-4 h-4 stroke-[2.5]" />
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })()}
        </section>
      </main>

      {promptSession && (
        <SessionFeedbackModal
          sessionType="YOGA"
          referenceId={promptSession.sessionDate}
          sessionTitle={`${tc(promptSession.title)} (${promptSession.sessionDate})`}
          onSubmitted={() => {
            setPromptSession(null);
            setFeedback(t('yoga.thankYouFeedback'));
          }}
          onClose={() => setPromptSession(null)}
        />
      )}

      {/* Mobile Bottom Navigation */}
      <nav className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-md rounded-full bg-[#111315] text-white px-5 py-2.5 shadow-xl shadow-black/20 flex items-center justify-around">
        <Link to="/dashboard" className="flex flex-col items-center gap-0.5 text-slate-300 hover:text-white">
          <Home className="w-5 h-5" />
          <span className="text-[10px] font-semibold">{t('dashboard.nav.today')}</span>
        </Link>
        <Link to="/yoga" className="flex flex-col items-center gap-0.5 text-lime-300">
          <Flame className="w-5 h-5" />
          <span className="text-[10px] font-semibold">{t('dashboard.nav.yoga')}</span>
        </Link>
        <Link to="/mastery/life-mastery" className="flex flex-col items-center gap-0.5 text-slate-300 hover:text-white">
          <Compass className="w-5 h-5" />
          <span className="text-[10px] font-semibold">{t('dashboard.nav.mastery')}</span>
        </Link>
        <Link to="/membership" className="flex flex-col items-center gap-0.5 text-slate-300 hover:text-white">
          <UserIcon className="w-5 h-5" />
          <span className="text-[10px] font-semibold">{t('dashboard.nav.account')}</span>
        </Link>
      </nav>
    </div>
  );
}
