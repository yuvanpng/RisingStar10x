package com.risingstar10x.user;

import com.risingstar10x.habit.HabitDtos.TodayHabitItemDto;
import com.risingstar10x.membership.MembershipDtos.MembershipResponse;
import com.risingstar10x.notification.Notification;

import java.util.List;

public final class DashboardDtos {

    private DashboardDtos() {}

    public record CategorySummary(
            String slug,
            String title,
            String description,
            String moduleType,
            String thumbnailUrl,
            String accentColor,
            int displayOrder,
            boolean locked
    ) {}

    public record TodayActivityItem(
            String id,
            String title,
            String subtitle,
            String progressLabel,
            int progressPercent,
            String actionLabel,
            String route,
            String badgeTone
    ) {}

    public record LearningProgressSummary(
            int overallPercent,
            int completedSessions,
            int totalAvailableSessions,
            int yogaStreakDays
    ) {}

    public record DayCompletionSummary(
            String date,
            boolean allCompleted,
            int completedTasks,
            int totalTasks
    ) {}

    public record UserDashboardResponse(
            UserProfileResponse user,
            MembershipResponse membership,
            String businessDateIst,
            String selectedDate,
            List<TodayActivityItem> todayActivities,
            List<TodayHabitItemDto> todayHabits,
            List<DayCompletionSummary> weekSummaries,
            LearningProgressSummary learningProgress,
            List<CategorySummary> categories,
            long unreadNotificationsCount,
            List<Notification> recentNotifications
    ) {}
}
