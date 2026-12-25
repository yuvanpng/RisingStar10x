package com.risingstar10x.yoga;

import com.risingstar10x.audit.AuditService;
import com.risingstar10x.common.dto.PageResponse;
import com.risingstar10x.common.exception.ApiException;
import com.risingstar10x.config.TimeConfig;
import com.risingstar10x.content.Category;
import com.risingstar10x.content.CategoryRepository;
import com.risingstar10x.membership.MembershipService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.format.TextStyle;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

import static com.risingstar10x.yoga.YogaDtos.*;

@Service
public class YogaService {

    private final YogaScheduleRepository scheduleRepository;
    private final YogaLogRepository logRepository;
    private final CategoryRepository categoryRepository;
    private final MembershipService membershipService;
    private final AuditService auditService;
    private final Clock clock;

    public YogaService(
            YogaScheduleRepository scheduleRepository,
            YogaLogRepository logRepository,
            CategoryRepository categoryRepository,
            MembershipService membershipService,
            AuditService auditService,
            Clock clock
    ) {
        this.scheduleRepository = scheduleRepository;
        this.logRepository = logRepository;
        this.categoryRepository = categoryRepository;
        this.membershipService = membershipService;
        this.auditService = auditService;
        this.clock = clock;
    }

    private void requireYogaUnlocked() {
        categoryRepository.findBySlug("yoga")
                .filter(Category::isLocked)
                .ifPresent(c -> {
                    throw new ApiException(HttpStatus.FORBIDDEN, "CATEGORY_LOCKED",
                            "This category is currently locked by the administrator.");
                });
    }

    @Transactional(readOnly = true)
    public YogaTodayResponse getTodayAndPending(UUID userId) {
        membershipService.requireActiveMembership(userId);
        requireYogaUnlocked();

        LocalDate today = LocalDate.now(clock.withZone(TimeConfig.IST_ZONE));
        LocalDate yesterday = today.minusDays(1);

        YogaSchedule todaySchedule = getScheduleForDate(today);
        YogaLog todayLog = logRepository.findByUserIdAndSessionDate(userId, today).orElse(null);
        YogaSessionCardDto todayCard = toCard(
                todaySchedule,
                today,
                todayLog != null ? SessionEligibilityState.COMPLETED : SessionEligibilityState.AVAILABLE,
                todayLog != null ? todayLog.getCompletedAt() : null
        );

        // Previous-day grace rule: show yesterday ONLY if not completed
        YogaSessionCardDto yesterdayCard = null;
        if (!logRepository.existsByUserIdAndSessionDate(userId, yesterday)) {
            YogaSchedule yesterdaySchedule = getScheduleForDate(yesterday);
            yesterdayCard = toCard(yesterdaySchedule, yesterday, SessionEligibilityState.PENDING, null);
        }

        return new YogaTodayResponse(today, todayCard, yesterdayCard);
    }

    @Transactional
    public YogaLogDto completeSession(UUID userId, LocalDate sessionDate) {
        membershipService.requireActiveMembership(userId);
        requireYogaUnlocked();

        LocalDate today = LocalDate.now(clock.withZone(TimeConfig.IST_ZONE));
        LocalDate yesterday = today.minusDays(1);

        if (sessionDate.isAfter(today)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "FUTURE_SESSION_NOT_ALLOWED",
                    "Future Yoga sessions cannot be completed early.");
        }
        if (sessionDate.isBefore(yesterday)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "MISSED_SESSION_EXPIRED",
                    "Sessions older than yesterday are no longer eligible for completion.");
        }
        if (logRepository.existsByUserIdAndSessionDate(userId, sessionDate)) {
            throw new ApiException(HttpStatus.CONFLICT, "ALREADY_COMPLETED",
                    "You have already completed the Yoga session for " + sessionDate + ".");
        }

        YogaSchedule schedule = getScheduleForDate(sessionDate);
        OffsetDateTime now = OffsetDateTime.now(clock.withZone(TimeConfig.IST_ZONE));

        YogaLog log = new YogaLog();
        log.setId(UUID.randomUUID());
        log.setUserId(userId);
        log.setSessionDate(sessionDate);
        log.setScheduleId(schedule.getId());
        log.setStatus("COMPLETED");
        log.setCompletedAt(now);
        logRepository.save(log);

        return toLogDto(log, schedule);
    }

    @Transactional(readOnly = true)
    public PageResponse<YogaLogDto> getHistory(UUID userId, Pageable pageable) {
        membershipService.requireActiveMembership(userId);
        requireYogaUnlocked();
        return getHistoryForAdmin(userId, pageable);
    }

    @Transactional(readOnly = true)
    public PageResponse<YogaLogDto> getHistoryForAdmin(UUID userId, Pageable pageable) {
        Map<UUID, YogaSchedule> schedules = scheduleRepository.findAll().stream()
                .collect(Collectors.toMap(YogaSchedule::getId, Function.identity()));
        Page<YogaLog> page = logRepository.findByUserIdOrderBySessionDateDesc(userId, pageable);
        return PageResponse.from(page.map(l -> toLogDto(l, schedules.get(l.getScheduleId()))));
    }

    @Transactional(readOnly = true)
    public List<YogaSchedule> getAllSchedules() {
        return scheduleRepository.findAllByOrderByWeekdayAsc();
    }

    @Transactional(readOnly = true)
    public List<YogaWeekdayTitleDto> getScheduleTitlesForMember(UUID userId) {
        membershipService.requireActiveMembership(userId);
        requireYogaUnlocked();
        return scheduleRepository.findAllByOrderByWeekdayAsc().stream()
                .map(s -> new YogaWeekdayTitleDto(s.getWeekday(), s.getTitle()))
                .toList();
    }

    @Transactional
    public YogaSchedule updateSchedule(UUID adminId, short weekday, UpdateYogaScheduleRequest req) {
        YogaSchedule schedule = scheduleRepository.findByWeekday(weekday)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "SCHEDULE_NOT_FOUND",
                        "No Yoga schedule found for weekday " + weekday));

        schedule.setTitle(req.title().trim());
        schedule.setDescription(req.description().trim());
        schedule.setEducationalText(req.educationalText().trim());
        schedule.setMediaType(req.mediaType());
        schedule.setThumbnailUrl(req.thumbnailUrl().trim());
        schedule.setVideoUrl(req.videoUrl() != null && !req.videoUrl().isBlank() ? req.videoUrl().trim() : null);
        schedule.setUpdatedAt(OffsetDateTime.now(clock.withZone(TimeConfig.IST_ZONE)));
        scheduleRepository.save(schedule);

        auditService.record(adminId, "YOGA_SCHEDULE_UPDATED", "YOGA_SCHEDULE", schedule.getId(),
                "Updated weekday " + weekday + ": " + schedule.getTitle());
        return schedule;
    }

    private YogaSchedule getScheduleForDate(LocalDate date) {
        short weekday = (short) date.getDayOfWeek().getValue();
        YogaSchedule schedule = scheduleRepository.findByWeekday(weekday)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "SCHEDULE_NOT_FOUND",
                        "Yoga schedule not configured for weekday " + weekday));
        if (!schedule.isActive()) {
            throw new ApiException(HttpStatus.NOT_FOUND, "SCHEDULE_INACTIVE",
                    "Yoga schedule for weekday " + weekday + " is currently inactive.");
        }
        return schedule;
    }

    private YogaSessionCardDto toCard(
            YogaSchedule s,
            LocalDate date,
            SessionEligibilityState state,
            OffsetDateTime completedAt
    ) {
        return new YogaSessionCardDto(
                s.getId(),
                date,
                date.getDayOfWeek().getDisplayName(TextStyle.FULL, Locale.ENGLISH),
                s.getTitle(),
                s.getDescription(),
                s.getEducationalText(),
                s.getMediaType(),
                s.getThumbnailUrl(),
                s.getVideoUrl(),
                state,
                completedAt
        );
    }

    private YogaLogDto toLogDto(YogaLog log, YogaSchedule schedule) {
        return new YogaLogDto(
                log.getId(),
                log.getSessionDate(),
                log.getSessionDate().getDayOfWeek().getDisplayName(TextStyle.FULL, Locale.ENGLISH),
                schedule != null ? schedule.getTitle() : "Daily Yoga",
                log.getStatus(),
                log.getCompletedAt()
        );
    }
}
