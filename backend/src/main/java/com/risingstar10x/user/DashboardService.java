package com.risingstar10x.user;

import com.risingstar10x.content.CategoryRepository;
import com.risingstar10x.content.PublicationStatus;
import com.risingstar10x.habit.HabitDtos.TodayHabitItemDto;
import com.risingstar10x.habit.HabitService;
import com.risingstar10x.mastery.*;
import com.risingstar10x.membership.MembershipService;
import com.risingstar10x.notification.Notification;
import com.risingstar10x.notification.NotificationRepository;
import com.risingstar10x.yoga.YogaLog;
import com.risingstar10x.yoga.YogaLogRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.time.format.TextStyle;
import java.util.*;
import java.util.stream.Collectors;

import static com.risingstar10x.user.DashboardDtos.*;

@Service
public class DashboardService {

    private final UserService userService;
    private final MembershipService membershipService;
    private final NotificationRepository notificationRepository;
    private final CategoryRepository categoryRepository;
    private final YogaLogRepository yogaLogRepository;
    private final MasteryCourseRepository masteryCourseRepository;
    private final MasterySessionRepository masterySessionRepository;
    private final MasteryProgressRepository masteryProgressRepository;
    private final HabitService habitService;
    private final Clock clock;

    public DashboardService(
            UserService userService,
            MembershipService membershipService,
            NotificationRepository notificationRepository,
            CategoryRepository categoryRepository,
            YogaLogRepository yogaLogRepository,
            MasteryCourseRepository masteryCourseRepository,
            MasterySessionRepository masterySessionRepository,
            MasteryProgressRepository masteryProgressRepository,
            HabitService habitService,
            Clock clock
    ) {
        this.userService = userService;
        this.membershipService = membershipService;
        this.notificationRepository = notificationRepository;
        this.categoryRepository = categoryRepository;
        this.yogaLogRepository = yogaLogRepository;
        this.masteryCourseRepository = masteryCourseRepository;
        this.masterySessionRepository = masterySessionRepository;
        this.masteryProgressRepository = masteryProgressRepository;
        this.habitService = habitService;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public UserDashboardResponse getDashboard(UUID userId) {
        membershipService.requireActiveMembership(userId);

        UserProfileResponse profile = userService.getProfile(userId);
        var membership = membershipService.getCurrentMembership(userId);

        LocalDate today = LocalDate.now(clock);
        String weekday = today.getDayOfWeek().getDisplayName(TextStyle.FULL, Locale.ENGLISH);

        boolean todayYogaDone = yogaLogRepository.existsByUserIdAndSessionDate(userId, today);
        int yogaStreakDays = calculateYogaStreak(userId, today);

        List<MasteryCourse> courses = masteryCourseRepository
                .findByPublicationStatusOrderByDisplayOrderAsc(PublicationStatus.PUBLISHED);

        int totalMasterySessions = 0;
        int completedMasterySessions = 0;
        String nextMasteryTitle = "Life Mastery";
        String nextMasterySubtitle = "All sessions completed!";
        String nextMasteryStatus = "Completed";
        int nextMasteryPercent = 100;
        String nextMasteryAction = "Review";
        String nextMasteryRoute = "/mastery/life-mastery";
        boolean foundNext = false;

        for (MasteryCourse course : courses) {
            List<MasterySession> sessions = masterySessionRepository
                    .findByCourseIdAndPublicationStatusOrderByDisplayOrderAscSessionNumberAsc(
                            course.getId(), PublicationStatus.PUBLISHED);
            Set<UUID> completedIds = masteryProgressRepository.findByUserIdAndCourseId(userId, course.getId())
                    .stream()
                    .map(MasteryProgress::getSessionId)
                    .collect(Collectors.toSet());

            totalMasterySessions += sessions.size();
            int courseCompleted = 0;
            MasterySession firstIncomplete = null;
            for (MasterySession session : sessions) {
                if (completedIds.contains(session.getId())) {
                    courseCompleted++;
                } else if (firstIncomplete == null) {
                    firstIncomplete = session;
                }
            }
            completedMasterySessions += courseCompleted;

            if (!foundNext && firstIncomplete != null) {
                foundNext = true;
                nextMasteryTitle = course.getTitle() + " · Session " + firstIncomplete.getSessionNumber();
                nextMasterySubtitle = firstIncomplete.getTitle();
                nextMasteryStatus = "Unlocked";
                nextMasteryPercent = sessions.isEmpty() ? 0 : (int) Math.round((courseCompleted * 100.0) / sessions.size());
                nextMasteryAction = "Open";
                nextMasteryRoute = "/mastery/" + course.getSlug() + "/sessions/" + firstIncomplete.getId();
            }
        }

        int overallPercent = totalMasterySessions == 0
                ? 0
                : (int) Math.round((completedMasterySessions * 100.0) / totalMasterySessions);

        List<TodayActivityItem> todayActivities = List.of(
                new TodayActivityItem(
                        "yoga-today",
                        weekday + " Yoga Flow",
                        "Daily guided posture & breathwork",
                        todayYogaDone ? "Completed" : "Ready",
                        todayYogaDone ? 100 : 0,
                        todayYogaDone ? "Review" : "Start",
                        "/yoga",
                        "lime"
                )
        );
        List<TodayHabitItemDto> todayHabits = habitService.getTodayHabitsForUser(userId);

        LearningProgressSummary progress = new LearningProgressSummary(
                overallPercent,
                completedMasterySessions,
                totalMasterySessions,
                yogaStreakDays
        );
        long unreadCount = notificationRepository.countByUserIdAndIsReadFalse(userId);
        List<Notification> notifications = notificationRepository
                .findByUserIdOrderByCreatedAtDesc(userId, PageRequest.of(0, 5))
                .getContent();

        return new UserDashboardResponse(
                profile,
                membership,
                today.toString(),
                todayActivities,
                todayHabits,
                progress,
                getAllCategories(),
                unreadCount,
                notifications
        );
    }

    private int calculateYogaStreak(UUID userId, LocalDate today) {
        List<YogaLog> recentLogs = yogaLogRepository
                .findByUserIdOrderBySessionDateDesc(userId, PageRequest.of(0, 60))
                .getContent();
        if (recentLogs.isEmpty()) {
            return 0;
        }
        Set<LocalDate> dates = recentLogs.stream()
                .map(YogaLog::getSessionDate)
                .collect(Collectors.toSet());

        LocalDate cursor = dates.contains(today) ? today : today.minusDays(1);
        int streak = 0;
        while (dates.contains(cursor)) {
            streak++;
            cursor = cursor.minusDays(1);
        }
        return streak;
    }

    public List<CategorySummary> getAllCategories() {
        return categoryRepository.findByIsActiveTrueOrderByDisplayOrderAsc().stream()
                .map(c -> new CategorySummary(
                        c.getSlug(),
                        c.getName(),
                        c.getDescription(),
                        c.getModuleType(),
                        c.getThumbnailUrl(),
                        c.getAccentColor(),
                        c.getDisplayOrder()
                ))
                .toList();
    }
}
