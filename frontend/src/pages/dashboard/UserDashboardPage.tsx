import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  Award,
  Bell,
  Calendar,
  Check,
  CheckSquare,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  Flame,
  Home,
  Lock,
  Sparkles,
  User as UserIcon
} from 'lucide-react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { dashboardService } from '../../services/dashboardService';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { LanguageSwitcher } from '../../components/common/LanguageSwitcher';
import { resolveMediaUrl } from '../../utils/mediaUrl';
import type { UserDashboardResponse } from '../../types';
import axios from 'axios';

const TONE_CLASSES: Record<string, string> = {
  lime: 'bg-[#DFF5B2] text-lime-950',
  peach: 'bg-[#FDE2C8] text-amber-950',
  sky: 'bg-[#DCF2FA] text-sky-950'
};

export function UserDashboardPage() {
  const { user } = useAuth();
  const { t, tc, locale } = useLanguage();
  const navigate = useNavigate();
  const [data, setData] = useState<UserDashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [switchingDate, setSwitchingDate] = useState(false);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [showNotifications, setShowNotifications] = useState(false);
  const [togglingHabitId, setTogglingHabitId] = useState<string | null>(null);
  const [showOffDayHabits, setShowOffDayHabits] = useState(false);

  const loadDashboard = (dateParam: string | null = selectedDate, isDateSwitch = false) => {
    if (user && user.accountStatus !== 'ACTIVE') {
      setLoading(false);
      return;
    }
    if (isDateSwitch) {
      setSwitchingDate(true);
    } else {
      setLoading(true);
    }
    setError('');
    dashboardService
      .getDashboard(dateParam ?? undefined)
      .then(setData)
      .catch((err) => {
        if (axios.isAxiosError(err) && err.response?.status === 403) {
          navigate('/membership', { replace: true });
        } else {
          setError(t('dashboard.loadError'));
        }
      })
      .finally(() => {
        setLoading(false);
        setSwitchingDate(false);
      });
  };

  useEffect(() => {
    loadDashboard(selectedDate, data !== null);
  }, [navigate, user?.accountStatus, selectedDate]);

  const handleMarkRead = async (id: string) => {
    if (!data) return;
    try {
      await dashboardService.markNotificationRead(id);
      setData({
        ...data,
        unreadNotificationsCount: Math.max(0, data.unreadNotificationsCount - 1),
        recentNotifications: data.recentNotifications.map((n) => (n.id === id ? { ...n, read: true } : n))
      });
    } catch {
      // Ignore transient error
    }
  };

  const handleMarkAllRead = async () => {
    if (!data || data.unreadNotificationsCount === 0) return;
    try {
      await dashboardService.markAllNotificationsRead();
      setData({
        ...data,
        unreadNotificationsCount: 0,
        recentNotifications: data.recentNotifications.map((n) => ({ ...n, read: true }))
      });
    } catch {
      // Ignore transient error
    }
  };

  const handleToggleHabit = async (habitId: string) => {
    if (!data || togglingHabitId || !isViewingToday) return;
    const prevHabits = data.todayHabits;
    const target = prevHabits.find((h) => h.id === habitId);
    if (!target || !target.scheduledToday) return;

    const nextCompleted = !target.completedToday;
    const nextWeekCount = Math.max(0, target.completedThisWeek + (nextCompleted ? 1 : -1));

    setTogglingHabitId(habitId);
    setData({
      ...data,
      todayHabits: prevHabits.map((h) =>
        h.id === habitId
          ? { ...h, completedToday: nextCompleted, completedThisWeek: nextWeekCount }
          : h
      )
    });

    try {
      const res = await dashboardService.toggleHabit(habitId);
      setData((curr) => {
        if (!curr) return curr;
        const updatedHabits = curr.todayHabits.map((h) =>
          h.id === habitId
            ? {
                ...h,
                completedToday: res.completedToday,
                completedThisWeek: res.completedThisWeek,
                weeklyTarget: res.weeklyTarget
              }
            : h
        );
        const dueHabits = updatedHabits.filter((h) => h.scheduledToday);
        const completedHabits = dueHabits.filter((h) => h.completedToday).length;
        const yogaDone = curr.todayActivities.some(
          (a) => a.id === 'yoga-today' && a.progressPercent >= 100
        );
        const completedTasks = (yogaDone ? 1 : 0) + completedHabits;
        const totalTasks = 1 + dueHabits.length;
        const allCompleted = totalTasks > 0 && completedTasks >= totalTasks;
        const targetDay = curr.selectedDate || curr.businessDateIst;

        return {
          ...curr,
          todayHabits: updatedHabits,
          weekSummaries: curr.weekSummaries?.map((s) =>
            s.date === targetDay
              ? { ...s, allCompleted, completedTasks, totalTasks }
              : s
          )
        };
      });
    } catch {
      setData((curr) => (curr ? { ...curr, todayHabits: prevHabits } : curr));
    } finally {
      setTogglingHabitId(null);
    }
  };

  if (user && user.accountStatus !== 'ACTIVE') {
    return <Navigate to="/membership" replace />;
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F7F8F5] px-4 pt-6 space-y-4 max-w-lg mx-auto">
        <div className="h-10 w-40 rounded-full bg-slate-200/70 animate-pulse" />
        <div className="h-24 rounded-[28px] bg-slate-200/70 animate-pulse" />
        <div className="h-24 rounded-[28px] bg-slate-200/70 animate-pulse" />
        <div className="h-44 rounded-[28px] bg-slate-200/70 animate-pulse" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-[#F7F8F5] flex items-center justify-center px-4">
        <div className="wellness-card p-6 max-w-sm w-full text-center space-y-3">
          <p className="text-sm font-semibold text-rose-700">{error || t('dashboard.loadError')}</p>
          <button onClick={() => loadDashboard(selectedDate)} className="wellness-btn-primary px-5 py-2.5 text-xs">
            {t('dashboard.retry')}
          </button>
        </div>
      </div>
    );
  }

  const formatIsoDate = (d: Date) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  const shiftIsoDate = (iso: string, deltaDays: number) => {
    const d = new Date(`${iso}T00:00:00`);
    d.setDate(d.getDate() + deltaDays);
    return formatIsoDate(d);
  };

  const firstName = data.user.fullName.split(' ')[0];
  const todayStr = data.businessDateIst || formatIsoDate(new Date());
  const activeDateStr = data.selectedDate || todayStr;
  const activeDateObj = new Date(`${activeDateStr}T00:00:00`);
  const yesterdayStr = shiftIsoDate(todayStr, -1);
  const isViewingToday = activeDateStr === todayStr;
  const isViewingYesterday = activeDateStr === yesterdayStr;

  const summaryByDate = new Map(
    (data.weekSummaries || []).map((s) => [s.date, s])
  );

  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(activeDateObj);
    d.setDate(activeDateObj.getDate() - activeDateObj.getDay() + i);
    const iso = formatIsoDate(d);
    const summary = summaryByDate.get(iso);
    return {
      iso,
      label: d.toLocaleDateString(locale, { weekday: 'short' }),
      num: d.getDate(),
      isToday: iso === todayStr,
      isSelected: iso === activeDateStr,
      isFuture: iso > todayStr,
      allCompleted: summary?.allCompleted ?? false,
      completedTasks: summary?.completedTasks ?? 0,
      totalTasks: summary?.totalTasks ?? 0
    };
  });

  const planHeading = isViewingToday
    ? t('dashboard.todaysPlan')
    : isViewingYesterday
      ? t('dashboard.yesterdaysPlan')
      : activeDateObj.toLocaleDateString(locale, {
          weekday: 'short',
          month: 'short',
          day: 'numeric'
        });

  return (
    <div className="min-h-screen bg-[#F7F8F5] pb-28">
      {/* Top Mobile Header ("Hi, James" + circular action icons) */}
      <header className="sticky top-0 z-30 bg-[#F7F8F5]/90 backdrop-blur-md px-4 pt-4 pb-3">
        <div className="mx-auto max-w-2xl flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/membership"
              className="h-11 w-11 rounded-full bg-gradient-to-br from-lime-300 to-emerald-400 flex items-center justify-center font-display font-extrabold text-[#111315] shadow-sm shrink-0"
            >
              {firstName.charAt(0).toUpperCase()}
            </Link>
            <div className="min-w-0">
              <p className="font-display font-bold text-[#111315] text-base leading-tight truncate">
                {t('dashboard.hi', { name: firstName })}
              </p>
              <p className="text-[11px] font-medium text-slate-500">
                {data.membership ? t('dashboard.daysLeft', { days: data.membership.daysRemaining }) : t('dashboard.activeMember')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <LanguageSwitcher />
            <Link
              to="/membership"
              className="h-10 w-10 rounded-full bg-white border border-slate-200/80 flex items-center justify-center text-[#111315] shadow-sm"
              aria-label={t('dashboard.membershipCalendar')}
            >
              <Calendar className="w-4 h-4" />
            </Link>
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="relative h-10 w-10 rounded-full bg-white border border-slate-200/80 flex items-center justify-center text-[#111315] shadow-sm"
              aria-label={t('dashboard.notifications')}
            >
              <Bell className="w-4 h-4" />
              {data.unreadNotificationsCount > 0 && (
                <span className="absolute top-2 right-2.5 h-2 w-2 rounded-full bg-lime-500 ring-2 ring-white" />
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 space-y-5">
        {/* Notifications Drawer */}
        {showNotifications && (
          <motion.section
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="wellness-card p-4 space-y-2.5"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-sm text-[#111315]">{t('dashboard.notifications')}</h3>
              <div className="flex items-center gap-3">
                {data.unreadNotificationsCount > 0 && (
                  <button
                    onClick={handleMarkAllRead}
                    className="text-xs font-semibold text-emerald-700 hover:underline"
                  >
                    {t('dashboard.markAllRead')}
                  </button>
                )}
                <button
                  onClick={() => setShowNotifications(false)}
                  className="text-xs font-semibold text-slate-400 hover:text-slate-600"
                >
                  {t('common.close')}
                </button>
              </div>
            </div>
            {data.recentNotifications.length === 0 ? (
              <p className="text-xs text-slate-500">{t('dashboard.caughtUp')}</p>
            ) : (
              data.recentNotifications.map((n) => (
                <div
                  key={n.id}
                  onClick={() => !n.read && handleMarkRead(n.id)}
                  className={`rounded-2xl p-3 transition ${
                    n.read ? 'bg-[#F2F4EE]/70 opacity-75' : 'bg-[#F2F4EE] border border-lime-300/70 cursor-pointer'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-[#111315]">{n.title}</p>
                    {!n.read && <span className="h-2 w-2 rounded-full bg-lime-500 shrink-0" />}
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5">{n.message}</p>
                </div>
              ))
            )}
          </motion.section>
        )}

        {/* Title + 7-Day Week Strip */}
        <section className="space-y-3">
          <div className="flex items-end justify-between gap-2">
            <div>
              <h1 className="font-display text-3xl font-extrabold text-[#111315] tracking-tight">
                {planHeading}
              </h1>
              {!isViewingToday && (
                <p className="text-xs font-medium text-slate-500 mt-0.5">
                  {t('dashboard.viewingPrevious')}
                </p>
              )}
            </div>
            <div className="flex items-center gap-1.5">
              {!isViewingToday && (
                <button
                  type="button"
                  onClick={() => setSelectedDate(null)}
                  className="rounded-full bg-[#111315] text-white px-2.5 py-1 text-[11px] font-bold hover:bg-slate-800 transition"
                >
                  {t('common.today')}
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelectedDate(shiftIsoDate(activeDateStr, -1))}
                disabled={switchingDate}
                aria-label={t('common.previousDay')}
                className="h-7 w-7 rounded-full bg-white border border-slate-200/80 flex items-center justify-center text-slate-600 hover:border-slate-300 disabled:opacity-40 transition"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = shiftIsoDate(activeDateStr, 1);
                  setSelectedDate(next >= todayStr ? null : next);
                }}
                disabled={isViewingToday || switchingDate}
                aria-label={t('common.nextDay')}
                className="h-7 w-7 rounded-full bg-white border border-slate-200/80 flex items-center justify-center text-slate-600 hover:border-slate-300 disabled:opacity-40 transition"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              <span className="text-xs font-semibold text-slate-400 pl-1">
                {activeDateObj.toLocaleDateString(locale, { month: 'short', year: 'numeric' })}
              </span>
            </div>
          </div>

          <div
            className={`grid grid-cols-7 gap-1.5 pt-1 transition-opacity ${
              switchingDate ? 'opacity-60' : 'opacity-100'
            }`}
          >
            {weekDays.map((d) => (
              <button
                key={d.iso}
                type="button"
                disabled={d.isFuture || switchingDate}
                onClick={() => setSelectedDate(d.isToday ? null : d.iso)}
                aria-label={`${d.label} ${d.num}${d.allCompleted ? `, ${t('dashboard.allTasksCompleted')}` : ''}`}
                className={`flex flex-col items-center gap-1 group ${
                  d.isFuture ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'
                }`}
              >
                <span
                  className={`text-[11px] font-medium ${
                    d.isSelected ? 'text-[#111315] font-bold' : 'text-slate-400'
                  }`}
                >
                  {d.label}
                </span>
                <div
                  className={`relative h-9 w-9 rounded-full flex items-center justify-center text-xs font-bold transition ${
                    d.isSelected
                      ? d.allCompleted
                        ? 'bg-[#111315] text-white shadow-md ring-2 ring-emerald-500'
                        : 'bg-[#111315] text-white shadow-md'
                      : d.allCompleted
                        ? 'bg-emerald-50 text-emerald-800 border-2 border-emerald-400 group-hover:border-emerald-500'
                        : 'bg-white text-slate-600 border border-slate-200/60 group-hover:border-lime-400'
                  }`}
                >
                  {d.num}
                  {d.allCompleted && (
                    <span
                      className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-sm ring-2 ring-[#F7F8F5]"
                      aria-hidden="true"
                    >
                      <Check className="w-2.5 h-2.5 stroke-[3.5]" />
                    </span>
                  )}
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Today's Activities (matching reference pill cards) */}
        <section className="space-y-2.5">
          {data.todayActivities.map((act, idx) => {
            const isCompleted = act.progressPercent >= 100 && act.progressLabel === 'Completed';
            const fillWidth =
              act.progressPercent <= 0 ? 0 : Math.min(100, Math.max(6, act.progressPercent));

            return (
              <motion.div
                key={act.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
                onClick={() => navigate(act.route)}
                className={`relative cursor-pointer rounded-[26px] bg-white border p-3.5 shadow-sm flex items-center justify-between gap-3 transition ${
                  isCompleted
                    ? 'border-emerald-200/80 hover:border-emerald-300'
                    : 'border-slate-200/60 hover:border-lime-300'
                }`}
              >
                {isCompleted && (
                  <span
                    className="absolute -top-1.5 -right-1.5 h-6 w-6 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-sm ring-2 ring-[#F7F8F5]"
                    aria-label={t('common.completed')}
                  >
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </span>
                )}

                <div className="flex items-center gap-3.5 min-w-0 flex-1">
                  <div
                    className={`h-12 w-12 rounded-full flex items-center justify-center shrink-0 ${
                      TONE_CLASSES[act.badgeTone] || TONE_CLASSES.lime
                    }`}
                  >
                    {idx === 0 ? (
                      <Flame className="w-5 h-5" />
                    ) : idx === 1 ? (
                      <Award className="w-5 h-5" />
                    ) : (
                      <Activity className="w-5 h-5" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-display font-bold text-sm text-[#111315] truncate">{tc(act.title)}</p>
                    <p className="text-xs text-slate-500 truncate">{tc(act.subtitle)}</p>
                    <div className="mt-2 flex items-center gap-2.5 max-w-[240px]">
                      <div className="h-2 flex-1 rounded-full bg-[#EAECE6] overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ease-out ${
                            isCompleted
                              ? 'bg-gradient-to-r from-lime-500 to-emerald-500'
                              : 'bg-lime-500'
                          }`}
                          style={{ width: `${fillWidth}%` }}
                        />
                      </div>
                      <span
                        className={`text-[11px] font-bold tabular-nums shrink-0 ${
                          isCompleted ? 'text-emerald-600' : 'text-slate-500'
                        }`}
                      >
                        {act.progressLabel === 'Explore' ? t('dashboard.explore') : `${act.progressPercent}%`}
                      </span>
                    </div>
                  </div>
                </div>

                {act.actionLabel === 'Start' ? (
                  <span className="wellness-btn-primary px-4 py-2 text-xs shrink-0">{t('common.start')}</span>
                ) : (
                  <span className="h-9 w-9 rounded-full bg-[#F2F4EE] flex items-center justify-center text-slate-600 shrink-0">
                    <ChevronRight className="w-4 h-4" />
                  </span>
                )}
              </motion.div>
            );
          })}
        </section>

        {/* Habit Tracker Checklist (Part of Today's Plan, mobile-first tap targets) */}
        {(() => {
          const allHabits = data.todayHabits || [];
          const dueHabits = allHabits.filter((h) => h.scheduledToday);
          const offDayHabits = allHabits.filter((h) => !h.scheduledToday);
          const completedDueCount = dueHabits.filter((h) => h.completedToday).length;
          const habitPercent =
            dueHabits.length === 0 ? 0 : Math.round((completedDueCount / dueHabits.length) * 100);

          const formatScheduleLabel = (h: (typeof allHabits)[number]) => {
            if (h.occurrenceType === 'TIMES_PER_WEEK') {
              return t('dashboard.habitWeeklyTarget', { done: h.completedThisWeek, target: h.weeklyTarget });
            }
            if (h.specificDays.length === 7) return t('dashboard.daily');
            return h.specificDays.map((d) => t(`dashboard.dayShort.${d}`)).join(', ');
          };

          if (allHabits.length === 0) return null;

          return (
            <section className="space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <div className="flex items-center gap-2">
                  <CheckSquare className="w-4 h-4 text-lime-600" />
                  <h2 className="font-display font-bold text-base text-[#111315]">
                    {t('dashboard.habitChecklist')}
                  </h2>
                  {!isViewingToday && (
                    <span className="rounded-full bg-slate-200/70 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                      {t('dashboard.readOnly')}
                    </span>
                  )}
                </div>
                {dueHabits.length > 0 && (
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold tabular-nums ${
                      completedDueCount === dueHabits.length
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-[#EAECE6] text-slate-700'
                    }`}
                  >
                    {t('dashboard.habitsFraction', { done: completedDueCount, total: dueHabits.length })}
                  </span>
                )}
              </div>

              {dueHabits.length > 0 && (
                <div className="h-1.5 w-full rounded-full bg-[#EAECE6] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      completedDueCount === dueHabits.length
                        ? 'bg-gradient-to-r from-lime-500 to-emerald-500'
                        : 'bg-lime-500'
                    }`}
                    style={{ width: `${habitPercent}%` }}
                  />
                </div>
              )}

              <div className="space-y-2">
                {dueHabits.map((habit) => {
                  const isWeeklyMet =
                    habit.occurrenceType === 'TIMES_PER_WEEK' &&
                    habit.completedThisWeek >= habit.weeklyTarget;

                  return (
                    <button
                      key={habit.id}
                      type="button"
                      disabled={togglingHabitId === habit.id || !isViewingToday}
                      onClick={() => handleToggleHabit(habit.id)}
                      className={`w-full text-left rounded-[22px] bg-white border p-3.5 shadow-sm flex items-center gap-3.5 transition min-h-[60px] ${
                        isViewingToday ? 'active:scale-[0.99]' : 'cursor-default opacity-90'
                      } ${
                        habit.completedToday
                          ? 'border-emerald-200/90 bg-emerald-50/30'
                          : isViewingToday
                            ? 'border-slate-200/70 hover:border-lime-300'
                            : 'border-slate-200/70'
                      }`}
                    >
                      <span
                        className={`h-7 w-7 rounded-full flex items-center justify-center shrink-0 border-2 transition ${
                          habit.completedToday
                            ? 'bg-emerald-500 border-emerald-500 text-white shadow-sm'
                            : 'bg-[#F7F8F5] border-slate-300 text-transparent'
                        }`}
                      >
                        <Check className="w-4 h-4 stroke-[3]" />
                      </span>

                      <div className="min-w-0 flex-1">
                        <p
                          className={`font-display font-bold text-sm leading-snug transition ${
                            habit.completedToday ? 'line-through text-slate-400' : 'text-[#111315]'
                          }`}
                        >
                          {tc(habit.title)}
                        </p>
                        {habit.description && (
                          <p className="text-xs text-slate-500 truncate mt-0.5">{tc(habit.description)}</p>
                        )}
                      </div>

                      <span
                        className={`rounded-full px-2.5 py-1 text-[10px] font-bold shrink-0 ${
                          habit.completedToday || isWeeklyMet
                            ? 'bg-[#E9F5D0] text-lime-950'
                            : 'bg-[#F2F4EE] text-slate-600'
                        }`}
                      >
                        {formatScheduleLabel(habit)}
                      </span>
                    </button>
                  );
                })}
              </div>

              {offDayHabits.length > 0 && (
                <div className="pt-0.5">
                  <button
                    type="button"
                    onClick={() => setShowOffDayHabits((prev) => !prev)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-700 px-1 py-1"
                  >
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform ${
                        showOffDayHabits ? 'rotate-180' : ''
                      }`}
                    />
                    {t('dashboard.scheduledOtherDays', { count: offDayHabits.length })}
                  </button>
                  {showOffDayHabits && (
                    <div className="mt-1.5 space-y-1.5">
                      {offDayHabits.map((habit) => (
                        <div
                          key={habit.id}
                          className="rounded-[20px] bg-white/70 border border-slate-200/60 px-3.5 py-2.5 flex items-center justify-between gap-3 opacity-75"
                        >
                          <div className="min-w-0">
                            <p className="font-display font-semibold text-xs text-slate-700 truncate">
                              {tc(habit.title)}
                            </p>
                            {habit.description && (
                              <p className="text-[11px] text-slate-400 truncate">{tc(habit.description)}</p>
                            )}
                          </div>
                          <span className="rounded-full bg-[#F2F4EE] px-2.5 py-0.5 text-[10px] font-semibold text-slate-500 shrink-0">
                            {formatScheduleLabel(habit)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </section>
          );
        })()}

        {/* Membership & Progress Highlight Card (matching reference lime-sage card) */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.12 }}
          className="rounded-[28px] bg-gradient-to-br from-[#DCF2A7] via-[#E8F6C8] to-[#F4F9E6] p-5 border border-lime-300/60 flex items-center justify-between gap-4"
        >
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/80 px-2.5 py-0.5 text-[11px] font-bold text-lime-950">
              <Sparkles className="w-3 h-3 text-lime-600" />
              {t('dashboard.wellnessPass')}
            </span>
            <h2 className="font-display font-extrabold text-lg text-[#111315]">
              {t('dashboard.masteryProgress', { percent: data.learningProgress.overallPercent })}
            </h2>
            <p className="text-xs text-slate-700">
              {data.membership
                ? t('dashboard.daysRemainingCycle', { days: data.membership.daysRemaining })
                : t('dashboard.activeMembership')}
            </p>
          </div>
          <Link
            to="/membership"
            className="h-10 w-10 rounded-full bg-white/90 flex items-center justify-center text-[#111315] shadow-sm shrink-0"
            aria-label={t('membership.title')}
          >
            <ChevronRight className="w-5 h-5" />
          </Link>
        </motion.section>

        {/* 9 Learning & Mastery Categories */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-extrabold text-[#111315]">
              {t('dashboard.exploreCountCategories', { count: data.categories.length })}
            </h2>
            {(() => {
              const lockedCount = data.categories.filter((c) => c.locked).length;
              return (
                <span className="text-xs font-semibold text-slate-400">
                  {lockedCount === 0
                    ? t('dashboard.allUnlocked')
                    : t('dashboard.someUnlocked', {
                        unlocked: data.categories.length - lockedCount,
                        total: data.categories.length
                      })}
                </span>
              );
            })()}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {data.categories.map((cat, idx) => {
              const targetRoute =
                cat.moduleType === 'YOGA'
                  ? '/yoga'
                  : cat.moduleType === 'MASTERY'
                    ? `/mastery/${cat.slug}`
                    : `/categories/${cat.slug}`;

              const isLocked = Boolean(cat.locked);

              return (
                <motion.div
                  key={cat.slug}
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.03 * idx }}
                  whileTap={isLocked ? undefined : { scale: 0.97 }}
                  onClick={() => {
                    if (!isLocked) navigate(targetRoute);
                  }}
                  aria-disabled={isLocked}
                  className={`rounded-[24px] overflow-hidden shadow-sm transition flex flex-col border ${
                    isLocked
                      ? 'cursor-not-allowed bg-slate-100 border-slate-300/80 grayscale opacity-85'
                      : 'cursor-pointer bg-white border-slate-200/70 hover:shadow-md'
                  }`}
                >
                  <div className="relative aspect-[16/10] bg-slate-100 overflow-hidden">
                    <img
                      src={resolveMediaUrl(cat.thumbnailUrl)}
                      alt={tc(cat.title)}
                      loading="lazy"
                      className={`w-full h-full object-cover ${isLocked ? 'grayscale contrast-90 brightness-90' : ''}`}
                    />
                    <span className="absolute top-2 left-2 rounded-full bg-black/65 backdrop-blur-sm text-white px-2 py-0.5 text-[10px] font-semibold">
                      {cat.moduleType === 'MASTERY'
                        ? t('dashboard.badge.course')
                        : cat.moduleType === 'YOGA'
                          ? t('dashboard.badge.daily')
                          : t('dashboard.badge.guide')}
                    </span>
                    {isLocked && (
                      <div className="absolute inset-0 bg-black/35 flex items-center justify-center">
                        <span className="h-10 w-10 rounded-full bg-black/80 text-white flex items-center justify-center shadow-md ring-2 ring-white/40">
                          <Lock className="w-4 h-4" />
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="p-3 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-1.5">
                        <h3
                          className={`font-display font-bold text-sm leading-snug ${
                            isLocked ? 'text-slate-600' : 'text-[#111315]'
                          }`}
                        >
                          {tc(cat.title)}
                        </h3>
                        {isLocked && (
                          <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" aria-label={t('common.locked')} />
                        )}
                      </div>
                      <p className="mt-1 text-[11px] text-slate-500 line-clamp-2">{tc(cat.description)}</p>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </section>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-md rounded-full bg-[#111315] text-white px-5 py-2.5 shadow-xl shadow-black/20 flex items-center justify-around">
        <Link to="/dashboard" className="flex flex-col items-center gap-0.5 text-lime-300">
          <Home className="w-5 h-5" />
          <span className="text-[10px] font-semibold">{t('dashboard.nav.today')}</span>
        </Link>
        <Link to="/yoga" className="flex flex-col items-center gap-0.5 text-slate-300 hover:text-white">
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
