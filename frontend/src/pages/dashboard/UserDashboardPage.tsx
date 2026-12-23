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
  ChevronRight,
  Compass,
  Flame,
  Home,
  Sparkles,
  User as UserIcon
} from 'lucide-react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { dashboardService } from '../../services/dashboardService';
import { useAuth } from '../../context/AuthContext';
import type { UserDashboardResponse } from '../../types';
import axios from 'axios';

const TONE_CLASSES: Record<string, string> = {
  lime: 'bg-[#DFF5B2] text-lime-950',
  peach: 'bg-[#FDE2C8] text-amber-950',
  sky: 'bg-[#DCF2FA] text-sky-950'
};

export function UserDashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState<UserDashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showNotifications, setShowNotifications] = useState(false);
  const [togglingHabitId, setTogglingHabitId] = useState<string | null>(null);
  const [showOffDayHabits, setShowOffDayHabits] = useState(false);

  const loadDashboard = () => {
    if (user && user.accountStatus !== 'ACTIVE') {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    dashboardService
      .getDashboard()
      .then(setData)
      .catch((err) => {
        if (axios.isAxiosError(err) && err.response?.status === 403) {
          navigate('/membership', { replace: true });
        } else {
          setError('Unable to load your dashboard right now.');
        }
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadDashboard();
  }, [navigate, user?.accountStatus]);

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
    if (!data || togglingHabitId) return;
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
      setData((curr) =>
        curr
          ? {
              ...curr,
              todayHabits: curr.todayHabits.map((h) =>
                h.id === habitId
                  ? {
                      ...h,
                      completedToday: res.completedToday,
                      completedThisWeek: res.completedThisWeek,
                      weeklyTarget: res.weeklyTarget
                    }
                  : h
              )
            }
          : curr
      );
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
          <p className="text-sm font-semibold text-rose-700">{error || 'Dashboard unavailable.'}</p>
          <button onClick={loadDashboard} className="wellness-btn-primary px-5 py-2.5 text-xs">
            Retry
          </button>
        </div>
      </div>
    );
  }

  const firstName = data.user.fullName.split(' ')[0];
  const today = data.businessDateIst ? new Date(`${data.businessDateIst}T00:00:00`) : new Date();
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() - today.getDay() + i);
    return {
      label: d.toLocaleDateString('en-US', { weekday: 'short' }),
      num: d.getDate(),
      isToday: d.toDateString() === today.toDateString()
    };
  });

  return (
    <div className="min-h-screen bg-[#F7F8F5] pb-28">
      {/* Top Mobile Header ("Hi, James" + circular action icons) */}
      <header className="sticky top-0 z-30 bg-[#F7F8F5]/90 backdrop-blur-md px-4 pt-4 pb-3">
        <div className="mx-auto max-w-2xl flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              to="/membership"
              className="h-11 w-11 rounded-full bg-gradient-to-br from-lime-300 to-emerald-400 flex items-center justify-center font-display font-extrabold text-[#111315] shadow-sm"
            >
              {firstName.charAt(0).toUpperCase()}
            </Link>
            <div>
              <p className="font-display font-bold text-[#111315] text-base leading-tight">
                Hi, {firstName}
              </p>
              <p className="text-[11px] font-medium text-slate-500">
                {data.membership ? `${data.membership.daysRemaining} days left` : 'Active Member'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/membership"
              className="h-10 w-10 rounded-full bg-white border border-slate-200/80 flex items-center justify-center text-[#111315] shadow-sm"
              aria-label="Membership Calendar"
            >
              <Calendar className="w-4 h-4" />
            </Link>
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="relative h-10 w-10 rounded-full bg-white border border-slate-200/80 flex items-center justify-center text-[#111315] shadow-sm"
              aria-label="Notifications"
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
              <h3 className="font-display font-bold text-sm text-[#111315]">Notifications</h3>
              <div className="flex items-center gap-3">
                {data.unreadNotificationsCount > 0 && (
                  <button
                    onClick={handleMarkAllRead}
                    className="text-xs font-semibold text-emerald-700 hover:underline"
                  >
                    Mark all read
                  </button>
                )}
                <button
                  onClick={() => setShowNotifications(false)}
                  className="text-xs font-semibold text-slate-400 hover:text-slate-600"
                >
                  Close
                </button>
              </div>
            </div>
            {data.recentNotifications.length === 0 ? (
              <p className="text-xs text-slate-500">You are all caught up.</p>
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
          <div className="flex items-end justify-between">
            <h1 className="font-display text-3xl font-extrabold text-[#111315] tracking-tight">
              Today&apos;s plan
            </h1>
            <span className="text-xs font-semibold text-slate-400">
              {today.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}
            </span>
          </div>

          <div className="grid grid-cols-7 gap-1.5 pt-1">
            {weekDays.map((d) => (
              <div key={d.label} className="flex flex-col items-center gap-1">
                <span className="text-[11px] font-medium text-slate-400">{d.label}</span>
                <div
                  className={`h-9 w-9 rounded-full flex items-center justify-center text-xs font-bold transition ${
                    d.isToday
                      ? 'bg-[#111315] text-white shadow-md'
                      : 'bg-white text-slate-600 border border-slate-200/60'
                  }`}
                >
                  {d.num}
                </div>
              </div>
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
                    aria-label="Completed"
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
                    <p className="font-display font-bold text-sm text-[#111315] truncate">{act.title}</p>
                    <p className="text-xs text-slate-500 truncate">{act.subtitle}</p>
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
                        {act.progressLabel === 'Explore' ? 'Explore' : `${act.progressPercent}%`}
                      </span>
                    </div>
                  </div>
                </div>

                {act.actionLabel === 'Start' ? (
                  <span className="wellness-btn-primary px-4 py-2 text-xs shrink-0">Start</span>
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
          const dayShortNames = ['', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

          const formatScheduleLabel = (h: (typeof allHabits)[number]) => {
            if (h.occurrenceType === 'TIMES_PER_WEEK') {
              return `${h.completedThisWeek}/${h.weeklyTarget} this week`;
            }
            if (h.specificDays.length === 7) return 'Daily';
            return h.specificDays.map((d) => dayShortNames[d]).join(', ');
          };

          if (allHabits.length === 0) return null;

          return (
            <section className="space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <div className="flex items-center gap-2">
                  <CheckSquare className="w-4 h-4 text-lime-600" />
                  <h2 className="font-display font-bold text-base text-[#111315]">
                    Habit Checklist
                  </h2>
                </div>
                {dueHabits.length > 0 && (
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold tabular-nums ${
                      completedDueCount === dueHabits.length
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-[#EAECE6] text-slate-700'
                    }`}
                  >
                    {completedDueCount}/{dueHabits.length} done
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
                      disabled={togglingHabitId === habit.id}
                      onClick={() => handleToggleHabit(habit.id)}
                      className={`w-full text-left rounded-[22px] bg-white border p-3.5 shadow-sm flex items-center gap-3.5 transition active:scale-[0.99] min-h-[60px] ${
                        habit.completedToday
                          ? 'border-emerald-200/90 bg-emerald-50/30'
                          : 'border-slate-200/70 hover:border-lime-300'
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
                          {habit.title}
                        </p>
                        {habit.description && (
                          <p className="text-xs text-slate-500 truncate mt-0.5">{habit.description}</p>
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
                    Scheduled other days ({offDayHabits.length})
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
                              {habit.title}
                            </p>
                            {habit.description && (
                              <p className="text-[11px] text-slate-400 truncate">{habit.description}</p>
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
              30-Day Wellness Pass
            </span>
            <h2 className="font-display font-extrabold text-lg text-[#111315]">
              {data.learningProgress.overallPercent}% Mastery Progress
            </h2>
            <p className="text-xs text-slate-700">
              {data.membership
                ? `${data.membership.daysRemaining} days remaining in your current cycle`
                : 'Active membership'}
            </p>
          </div>
          <Link
            to="/membership"
            className="h-10 w-10 rounded-full bg-white/90 flex items-center justify-center text-[#111315] shadow-sm shrink-0"
            aria-label="View membership"
          >
            <ChevronRight className="w-5 h-5" />
          </Link>
        </motion.section>

        {/* 9 Learning & Mastery Categories */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-extrabold text-[#111315]">
              Explore 9 Categories
            </h2>
            <span className="text-xs font-semibold text-slate-400">All unlocked</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {data.categories.map((cat, idx) => {
              const targetRoute =
                cat.moduleType === 'YOGA'
                  ? '/yoga'
                  : cat.moduleType === 'MASTERY'
                    ? `/mastery/${cat.slug}`
                    : `/categories/${cat.slug}`;

              return (
                <motion.div
                  key={cat.slug}
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.03 * idx }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => navigate(targetRoute)}
                  className="cursor-pointer rounded-[24px] bg-white border border-slate-200/70 overflow-hidden shadow-sm hover:shadow-md transition flex flex-col"
                >
                  <div className="relative aspect-[16/10] bg-slate-100 overflow-hidden">
                    <img
                      src={cat.thumbnailUrl}
                      alt={cat.title}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute top-2 left-2 rounded-full bg-black/65 backdrop-blur-sm text-white px-2 py-0.5 text-[10px] font-semibold">
                      {cat.moduleType === 'MASTERY' ? 'Course' : cat.moduleType === 'YOGA' ? 'Daily' : 'Guide'}
                    </span>
                  </div>
                  <div className="p-3 flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="font-display font-bold text-sm text-[#111315] leading-snug">
                        {cat.title}
                      </h3>
                      <p className="mt-1 text-[11px] text-slate-500 line-clamp-2">{cat.description}</p>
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
          <span className="text-[10px] font-semibold">Today</span>
        </Link>
        <Link to="/yoga" className="flex flex-col items-center gap-0.5 text-slate-300 hover:text-white">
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
