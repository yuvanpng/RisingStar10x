package com.risingstar10x.habit;

import com.risingstar10x.audit.AuditService;
import com.risingstar10x.common.exception.ApiException;
import com.risingstar10x.config.TimeConfig;
import com.risingstar10x.membership.MembershipService;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.temporal.TemporalAdjusters;
import java.util.*;
import java.util.stream.Collectors;

import static com.risingstar10x.habit.HabitDtos.*;

@Service
public class HabitService {

    private final HabitRepository habitRepository;
    private final HabitLogRepository habitLogRepository;
    private final MembershipService membershipService;
    private final AuditService auditService;
    private final Clock clock;

    public HabitService(
            HabitRepository habitRepository,
            HabitLogRepository habitLogRepository,
            MembershipService membershipService,
            AuditService auditService,
            Clock clock
    ) {
        this.habitRepository = habitRepository;
        this.habitLogRepository = habitLogRepository;
        this.membershipService = membershipService;
        this.auditService = auditService;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<HabitAdminDto> listAllForAdmin() {
        return habitRepository.findAllByOrderByDisplayOrderAscCreatedAtAsc().stream()
                .map(this::toAdminDto)
                .toList();
    }

    @Transactional
    public HabitAdminDto createHabit(UUID adminId, CreateOrUpdateHabitRequest request) {
        OffsetDateTime now = OffsetDateTime.now(clock.withZone(TimeConfig.IST_ZONE));
        Habit habit = new Habit();
        habit.setId(UUID.randomUUID());
        habit.setCreatedAt(now);
        applyRequest(habit, request, now);
        habitRepository.save(habit);
        auditService.record(adminId, "HABIT_CREATED", "HABIT", habit.getId(), habit.getTitle());
        return toAdminDto(habit);
    }

    @Transactional
    public HabitAdminDto updateHabit(UUID adminId, UUID habitId, CreateOrUpdateHabitRequest request) {
        Habit habit = habitRepository.findById(habitId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "HABIT_NOT_FOUND", "Habit not found."));
        OffsetDateTime now = OffsetDateTime.now(clock.withZone(TimeConfig.IST_ZONE));
        applyRequest(habit, request, now);
        habitRepository.save(habit);
        auditService.record(adminId, "HABIT_UPDATED", "HABIT", habit.getId(), habit.getTitle());
        return toAdminDto(habit);
    }

    @Transactional
    public void deleteHabit(UUID adminId, UUID habitId) {
        Habit habit = habitRepository.findById(habitId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "HABIT_NOT_FOUND", "Habit not found."));
        String title = habit.getTitle();
        habitRepository.delete(habit);
        auditService.record(adminId, "HABIT_DELETED", "HABIT", habitId, title);
    }

    @Transactional(readOnly = true)
    public List<TodayHabitItemDto> getTodayHabitsForUser(UUID userId) {
        LocalDate today = LocalDate.now(clock.withZone(TimeConfig.IST_ZONE));
        return getHabitsForUserOnDate(userId, today);
    }

    @Transactional(readOnly = true)
    public List<TodayHabitItemDto> getHabitsForUserOnDate(UUID userId, LocalDate targetDate) {
        LocalDate weekStart = targetDate.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        LocalDate weekEnd = weekStart.plusDays(6);

        List<Habit> habits = habitRepository.findByActiveTrueOrderByDisplayOrderAscCreatedAtAsc();
        Map<UUID, Set<LocalDate>> logsByHabit = loadWeekLogs(userId, weekStart, weekEnd);

        int targetWeekday = targetDate.getDayOfWeek().getValue();
        return habits.stream()
                .map(habit -> {
                    List<Integer> days = parseSpecificDays(habit.getSpecificDays());
                    Set<LocalDate> dates = logsByHabit.getOrDefault(habit.getId(), Set.of());
                    boolean scheduledOnDate = isScheduledOnDay(habit, days, targetWeekday);
                    boolean completedOnDate = dates.contains(targetDate);
                    int weeklyTarget = resolveWeeklyTarget(habit, days);
                    return new TodayHabitItemDto(
                            habit.getId(),
                            habit.getTitle(),
                            habit.getDescription(),
                            habit.getOccurrenceType(),
                            days,
                            habit.getTargetPerWeek(),
                            scheduledOnDate,
                            completedOnDate,
                            dates.size(),
                            weeklyTarget
                    );
                })
                .toList();
    }

    @Transactional(readOnly = true)
    public Map<LocalDate, int[]> getDailyHabitCompletionCounts(UUID userId, LocalDate startDate, LocalDate endDate) {
        List<Habit> habits = habitRepository.findByActiveTrueOrderByDisplayOrderAscCreatedAtAsc();
        Map<UUID, Set<LocalDate>> logsByHabit = loadWeekLogs(userId, startDate, endDate);

        Map<LocalDate, int[]> counts = new LinkedHashMap<>();
        for (LocalDate d = startDate; !d.isAfter(endDate); d = d.plusDays(1)) {
            int weekday = d.getDayOfWeek().getValue();
            int scheduled = 0;
            int completed = 0;
            for (Habit habit : habits) {
                List<Integer> days = parseSpecificDays(habit.getSpecificDays());
                if (isScheduledOnDay(habit, days, weekday)) {
                    scheduled++;
                    if (logsByHabit.getOrDefault(habit.getId(), Set.of()).contains(d)) {
                        completed++;
                    }
                }
            }
            counts.put(d, new int[]{completed, scheduled});
        }
        return counts;
    }

    @Transactional
    public ToggleHabitResponse toggleTodayHabit(UUID userId, UUID habitId) {
        membershipService.requireActiveMembership(userId);

        Habit habit = habitRepository.findById(habitId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "HABIT_NOT_FOUND", "Habit not found."));
        if (!habit.isActive()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "HABIT_INACTIVE", "This habit is currently paused.");
        }

        LocalDate today = LocalDate.now(clock.withZone(TimeConfig.IST_ZONE));
        List<Integer> days = parseSpecificDays(habit.getSpecificDays());
        if (!isScheduledOnDay(habit, days, today.getDayOfWeek().getValue())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "HABIT_NOT_SCHEDULED_TODAY",
                    "This habit is not scheduled for today.");
        }

        Optional<HabitLog> existing = habitLogRepository.findByHabitIdAndUserIdAndLogDate(habitId, userId, today);
        boolean completedToday;
        if (existing.isPresent()) {
            habitLogRepository.delete(existing.get());
            habitLogRepository.flush();
            completedToday = false;
        } else {
            HabitLog log = new HabitLog();
            log.setId(UUID.randomUUID());
            log.setHabitId(habitId);
            log.setUserId(userId);
            log.setLogDate(today);
            log.setCompletedAt(OffsetDateTime.now(clock.withZone(TimeConfig.IST_ZONE)));
            habitLogRepository.save(log);
            completedToday = true;
        }

        LocalDate weekStart = today.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        LocalDate weekEnd = weekStart.plusDays(6);
        int completedThisWeek = (int) habitLogRepository.findByUserIdAndLogDateBetween(userId, weekStart, weekEnd)
                .stream()
                .filter(l -> l.getHabitId().equals(habitId))
                .count();

        return new ToggleHabitResponse(
                habitId,
                today.toString(),
                completedToday,
                completedThisWeek,
                resolveWeeklyTarget(habit, days)
        );
    }

    @Transactional(readOnly = true)
    public List<AdminUserHabitProgressDto> getUserHabitProgressForAdmin(UUID userId) {
        LocalDate today = LocalDate.now(clock.withZone(TimeConfig.IST_ZONE));
        LocalDate weekStart = today.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        LocalDate weekEnd = weekStart.plusDays(6);

        List<Habit> habits = habitRepository.findByActiveTrueOrderByDisplayOrderAscCreatedAtAsc();
        Map<UUID, Set<LocalDate>> logsByHabit = loadWeekLogs(userId, weekStart, weekEnd);
        int todayWeekday = today.getDayOfWeek().getValue();

        return habits.stream()
                .map(habit -> {
                    List<Integer> days = parseSpecificDays(habit.getSpecificDays());
                    Set<LocalDate> dates = logsByHabit.getOrDefault(habit.getId(), Set.of());
                    List<Boolean> weekDayStatuses = new ArrayList<>(7);
                    for (int i = 0; i < 7; i++) {
                        weekDayStatuses.add(dates.contains(weekStart.plusDays(i)));
                    }
                    return new AdminUserHabitProgressDto(
                            habit.getId(),
                            habit.getTitle(),
                            habit.getOccurrenceType(),
                            days,
                            habit.getTargetPerWeek(),
                            habit.isActive(),
                            isScheduledOnDay(habit, days, todayWeekday),
                            dates.contains(today),
                            dates.size(),
                            resolveWeeklyTarget(habit, days),
                            weekDayStatuses
                    );
                })
                .toList();
    }

    private Map<UUID, Set<LocalDate>> loadWeekLogs(UUID userId, LocalDate weekStart, LocalDate weekEnd) {
        return habitLogRepository.findByUserIdAndLogDateBetween(userId, weekStart, weekEnd).stream()
                .collect(Collectors.groupingBy(
                        HabitLog::getHabitId,
                        Collectors.mapping(HabitLog::getLogDate, Collectors.toSet())
                ));
    }

    private void applyRequest(Habit habit, CreateOrUpdateHabitRequest request, OffsetDateTime now) {
        habit.setTitle(request.title().trim());
        String desc = request.description() != null ? request.description().trim() : null;
        habit.setDescription(desc != null && !desc.isEmpty() ? desc : null);
        habit.setOccurrenceType(request.occurrenceType());

        if (request.occurrenceType() == HabitOccurrenceType.SPECIFIC_DAYS) {
            List<Integer> days = request.specificDays() == null ? List.of() : request.specificDays().stream()
                    .filter(Objects::nonNull)
                    .distinct()
                    .sorted()
                    .toList();
            if (days.isEmpty() || days.stream().anyMatch(d -> d < 1 || d > 7)) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_SPECIFIC_DAYS",
                        "Select at least one valid day of the week (1-7).");
            }
            habit.setSpecificDays(days.stream().map(String::valueOf).collect(Collectors.joining(",")));
            habit.setTargetPerWeek(null);
        } else {
            Integer target = request.targetPerWeek();
            if (target == null || target < 1 || target > 7) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_WEEKLY_TARGET",
                        "Weekly target must be between 1 and 7 days.");
            }
            habit.setTargetPerWeek(target);
            habit.setSpecificDays(null);
        }

        if (request.displayOrder() != null) {
            habit.setDisplayOrder(Math.max(0, request.displayOrder()));
        }
        if (request.active() != null) {
            habit.setActive(request.active());
        }
        habit.setUpdatedAt(now);
    }

    private boolean isScheduledOnDay(Habit habit, List<Integer> specificDays, int isoWeekday) {
        if (habit.getOccurrenceType() == HabitOccurrenceType.TIMES_PER_WEEK) {
            return true;
        }
        return specificDays.contains(isoWeekday);
    }

    private int resolveWeeklyTarget(Habit habit, List<Integer> specificDays) {
        if (habit.getOccurrenceType() == HabitOccurrenceType.TIMES_PER_WEEK) {
            return habit.getTargetPerWeek() != null ? habit.getTargetPerWeek() : 1;
        }
        return Math.max(1, specificDays.size());
    }

    private List<Integer> parseSpecificDays(String raw) {
        if (raw == null || raw.isBlank()) {
            return List.of();
        }
        return Arrays.stream(raw.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .map(Integer::parseInt)
                .sorted()
                .toList();
    }

    private HabitAdminDto toAdminDto(Habit habit) {
        return new HabitAdminDto(
                habit.getId(),
                habit.getTitle(),
                habit.getDescription(),
                habit.getOccurrenceType(),
                parseSpecificDays(habit.getSpecificDays()),
                habit.getTargetPerWeek(),
                habit.getDisplayOrder(),
                habit.isActive(),
                habit.getUpdatedAt()
        );
    }
}
