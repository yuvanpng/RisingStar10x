package com.risingstar10x.mastery;

import com.risingstar10x.audit.AuditService;
import com.risingstar10x.common.exception.ApiException;
import com.risingstar10x.config.TimeConfig;
import com.risingstar10x.content.Category;
import com.risingstar10x.content.CategoryRepository;
import com.risingstar10x.content.PublicationStatus;
import com.risingstar10x.membership.MembershipService;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.OffsetDateTime;
import java.util.*;
import java.util.stream.Collectors;

import static com.risingstar10x.mastery.MasteryDtos.*;

@Service
public class MasteryService {

    private final MasteryCourseRepository courseRepository;
    private final MasterySessionRepository sessionRepository;
    private final MasteryProgressRepository progressRepository;
    private final CategoryRepository categoryRepository;
    private final MembershipService membershipService;
    private final AuditService auditService;
    private final Clock clock;

    public MasteryService(
            MasteryCourseRepository courseRepository,
            MasterySessionRepository sessionRepository,
            MasteryProgressRepository progressRepository,
            CategoryRepository categoryRepository,
            MembershipService membershipService,
            AuditService auditService,
            Clock clock
    ) {
        this.courseRepository = courseRepository;
        this.sessionRepository = sessionRepository;
        this.progressRepository = progressRepository;
        this.categoryRepository = categoryRepository;
        this.membershipService = membershipService;
        this.auditService = auditService;
        this.clock = clock;
    }

    private void requireCategoryUnlocked(String slug) {
        categoryRepository.findBySlug(slug)
                .filter(Category::isLocked)
                .ifPresent(c -> {
                    throw new ApiException(HttpStatus.FORBIDDEN, "CATEGORY_LOCKED",
                            "This category is currently locked by the administrator.");
                });
    }

    @Transactional(readOnly = true)
    public List<CourseSummaryDto> listCourses(UUID userId) {
        membershipService.requireActiveMembership(userId);
        return listCoursesForAdmin(userId);
    }

    @Transactional(readOnly = true)
    public List<CourseSummaryDto> listCoursesForAdmin(UUID userId) {
        List<MasteryCourse> courses = courseRepository.findByPublicationStatusOrderByDisplayOrderAsc(PublicationStatus.PUBLISHED);

        return courses.stream().map(course -> {
            List<MasterySession> sessions = sessionRepository
                    .findByCourseIdAndPublicationStatusOrderByDisplayOrderAscSessionNumberAsc(course.getId(), PublicationStatus.PUBLISHED);
            Set<UUID> completedIds = progressRepository.findByUserIdAndCourseId(userId, course.getId())
                    .stream().map(MasteryProgress::getSessionId).collect(Collectors.toSet());

            int total = sessions.size();
            int completed = (int) sessions.stream().filter(s -> completedIds.contains(s.getId())).count();
            int pct = total == 0 ? 0 : (completed * 100) / total;

            return new CourseSummaryDto(
                    course.getId(),
                    course.getSlug(),
                    course.getTitle(),
                    course.getDescription(),
                    course.getThumbnailUrl(),
                    total,
                    completed,
                    pct
            );
        }).toList();
    }

    @Transactional(readOnly = true)
    public CourseDetailDto getCourseDetail(UUID userId, String courseSlug) {
        membershipService.requireActiveMembership(userId);
        requireCategoryUnlocked(courseSlug);
        MasteryCourse course = getPublishedCourse(courseSlug);
        List<MasterySession> sessions = getPublishedSessions(course.getId());
        Map<UUID, OffsetDateTime> completedMap = getCompletedMap(userId, course.getId());

        List<SessionSummaryDto> sessionDtos = computeSessionStatuses(sessions, completedMap);
        int total = sessionDtos.size();
        int completed = (int) sessionDtos.stream().filter(s -> s.unlockStatus() == SessionUnlockStatus.COMPLETED).count();
        int pct = total == 0 ? 0 : (completed * 100) / total;

        return new CourseDetailDto(
                course.getId(),
                course.getSlug(),
                course.getTitle(),
                course.getDescription(),
                course.getThumbnailUrl(),
                total,
                completed,
                pct,
                sessionDtos
        );
    }

    @Transactional(readOnly = true)
    public SessionDetailDto getSessionDetail(UUID userId, String courseSlug, UUID sessionId) {
        membershipService.requireActiveMembership(userId);
        requireCategoryUnlocked(courseSlug);
        MasteryCourse course = getPublishedCourse(courseSlug);
        List<MasterySession> sessions = getPublishedSessions(course.getId());
        Map<UUID, OffsetDateTime> completedMap = getCompletedMap(userId, course.getId());

        MasterySession target = sessions.stream()
                .filter(s -> s.getId().equals(sessionId))
                .findFirst()
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "SESSION_NOT_FOUND", "Session not found."));

        SessionUnlockStatus status = computeStatusForTarget(sessions, completedMap, sessionId);
        if (status == SessionUnlockStatus.LOCKED) {
            throw new ApiException(HttpStatus.FORBIDDEN, "SESSION_LOCKED",
                    "Complete the previous session before accessing this session.");
        }

        return new SessionDetailDto(
                target.getId(),
                course.getId(),
                course.getSlug(),
                course.getTitle(),
                target.getSessionNumber(),
                target.getTitle(),
                target.getDescription(),
                target.getEducationalText(),
                target.getMediaType(),
                target.getThumbnailUrl(),
                target.getVideoUrl(),
                status,
                completedMap.get(target.getId())
        );
    }

    @Transactional
    public CourseProgressDto completeSession(UUID userId, UUID sessionId) {
        membershipService.requireActiveMembership(userId);

        MasterySession target = sessionRepository.findById(sessionId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "SESSION_NOT_FOUND", "Session not found."));
        if (target.getPublicationStatus() != PublicationStatus.PUBLISHED) {
            throw new ApiException(HttpStatus.NOT_FOUND, "SESSION_NOT_FOUND", "Session is not available.");
        }

        MasteryCourse course = courseRepository.findById(target.getCourseId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "COURSE_NOT_FOUND", "Course not found."));
        if (course.getPublicationStatus() != PublicationStatus.PUBLISHED) {
            throw new ApiException(HttpStatus.NOT_FOUND, "COURSE_NOT_FOUND", "Course is not available.");
        }
        requireCategoryUnlocked(course.getSlug());

        List<MasterySession> sessions = getPublishedSessions(course.getId());
        Map<UUID, OffsetDateTime> completedMap = getCompletedMap(userId, course.getId());
        SessionUnlockStatus status = computeStatusForTarget(sessions, completedMap, sessionId);

        if (status == SessionUnlockStatus.LOCKED) {
            throw new ApiException(HttpStatus.FORBIDDEN, "SESSION_LOCKED",
                    "You must complete the previous session before completing this one.");
        }
        if (status == SessionUnlockStatus.COMPLETED || progressRepository.existsByUserIdAndSessionId(userId, sessionId)) {
            throw new ApiException(HttpStatus.CONFLICT, "ALREADY_COMPLETED",
                    "This session has already been completed.");
        }

        OffsetDateTime now = OffsetDateTime.now(clock.withZone(TimeConfig.IST_ZONE));
        MasteryProgress progress = new MasteryProgress();
        progress.setId(UUID.randomUUID());
        progress.setUserId(userId);
        progress.setCourseId(course.getId());
        progress.setSessionId(sessionId);
        progress.setStatus("COMPLETED");
        progress.setCompletedAt(now);
        progressRepository.save(progress);

        completedMap.put(sessionId, now);
        return buildProgress(course, sessions, completedMap);
    }

    @Transactional(readOnly = true)
    public CourseProgressDto getCourseProgress(UUID userId, String courseSlug) {
        membershipService.requireActiveMembership(userId);
        MasteryCourse course = getPublishedCourse(courseSlug);
        List<MasterySession> sessions = getPublishedSessions(course.getId());
        Map<UUID, OffsetDateTime> completedMap = getCompletedMap(userId, course.getId());
        return buildProgress(course, sessions, completedMap);
    }

    private MasteryCourse getPublishedCourse(String slug) {
        return courseRepository.findBySlugAndPublicationStatus(slug, PublicationStatus.PUBLISHED)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "COURSE_NOT_FOUND", "Mastery course not found."));
    }

    private List<MasterySession> getPublishedSessions(UUID courseId) {
        return sessionRepository.findByCourseIdAndPublicationStatusOrderByDisplayOrderAscSessionNumberAsc(
                courseId, PublicationStatus.PUBLISHED
        );
    }

    private Map<UUID, OffsetDateTime> getCompletedMap(UUID userId, UUID courseId) {
        return progressRepository.findByUserIdAndCourseId(userId, courseId).stream()
                .collect(Collectors.toMap(MasteryProgress::getSessionId, MasteryProgress::getCompletedAt));
    }

    private List<SessionSummaryDto> computeSessionStatuses(
            List<MasterySession> sessions,
            Map<UUID, OffsetDateTime> completedMap
    ) {
        List<SessionSummaryDto> result = new ArrayList<>();
        boolean previousCompleted = true; // Session 1 is unlocked by default

        for (MasterySession session : sessions) {
            OffsetDateTime completedAt = completedMap.get(session.getId());
            SessionUnlockStatus status;
            if (completedAt != null) {
                status = SessionUnlockStatus.COMPLETED;
                previousCompleted = true;
            } else if (previousCompleted) {
                status = SessionUnlockStatus.UNLOCKED;
                previousCompleted = false;
            } else {
                status = SessionUnlockStatus.LOCKED;
            }

            result.add(new SessionSummaryDto(
                    session.getId(),
                    session.getSessionNumber(),
                    session.getTitle(),
                    session.getDescription(),
                    session.getMediaType(),
                    session.getThumbnailUrl(),
                    status,
                    completedAt
            ));
        }
        return result;
    }

    private SessionUnlockStatus computeStatusForTarget(
            List<MasterySession> sessions,
            Map<UUID, OffsetDateTime> completedMap,
            UUID targetSessionId
    ) {
        return computeSessionStatuses(sessions, completedMap).stream()
                .filter(s -> s.id().equals(targetSessionId))
                .map(SessionSummaryDto::unlockStatus)
                .findFirst()
                .orElse(SessionUnlockStatus.LOCKED);
    }

    private CourseProgressDto buildProgress(
            MasteryCourse course,
            List<MasterySession> sessions,
            Map<UUID, OffsetDateTime> completedMap
    ) {
        List<SessionSummaryDto> summaries = computeSessionStatuses(sessions, completedMap);
        int total = summaries.size();
        int completed = (int) summaries.stream().filter(s -> s.unlockStatus() == SessionUnlockStatus.COMPLETED).count();
        int pct = total == 0 ? 0 : (completed * 100) / total;
        UUID nextUnlocked = summaries.stream()
                .filter(s -> s.unlockStatus() == SessionUnlockStatus.UNLOCKED)
                .map(SessionSummaryDto::id)
                .findFirst()
                .orElse(null);

        return new CourseProgressDto(course.getId(), course.getSlug(), total, completed, pct, nextUnlocked);
    }

    // ---- Admin Mastery Session Management ----

    @Transactional(readOnly = true)
    public List<AdminMasterySessionDto> listAdminSessions(String courseSlug, PublicationStatus status) {
        Map<UUID, MasteryCourse> coursesById = courseRepository.findAll().stream()
                .collect(Collectors.toMap(MasteryCourse::getId, c -> c));

        List<MasterySession> sessions;
        if (courseSlug != null && !courseSlug.isBlank()) {
            MasteryCourse course = courseRepository.findBySlug(courseSlug.trim())
                    .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "COURSE_NOT_FOUND", "Mastery course not found."));
            sessions = sessionRepository.findByCourseIdOrderByDisplayOrderAscSessionNumberAsc(course.getId());
        } else {
            sessions = sessionRepository.findAllByOrderByCourseIdAscDisplayOrderAscSessionNumberAsc();
        }

        return sessions.stream()
                .filter(s -> status == null || s.getPublicationStatus() == status)
                .map(s -> toAdminSessionDto(s, coursesById.get(s.getCourseId())))
                .toList();
    }

    @Transactional
    public AdminMasterySessionDto createAdminSession(UUID adminId, UpsertMasterySessionRequest request) {
        MasteryCourse course = courseRepository.findBySlug(request.courseSlug().trim())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "COURSE_NOT_FOUND", "Mastery course not found."));

        List<MasterySession> existing = sessionRepository.findByCourseIdOrderByDisplayOrderAscSessionNumberAsc(course.getId());
        int nextNumber = existing.stream().mapToInt(MasterySession::getSessionNumber).max().orElse(0) + 1;

        OffsetDateTime now = OffsetDateTime.now(clock.withZone(TimeConfig.IST_ZONE));
        MasterySession session = new MasterySession();
        session.setId(UUID.randomUUID());
        session.setCourseId(course.getId());
        session.setSessionNumber(request.sessionNumber() != null && request.sessionNumber() > 0 ? request.sessionNumber() : nextNumber);
        session.setDisplayOrder(request.displayOrder() != null && request.displayOrder() > 0 ? request.displayOrder() : session.getSessionNumber());
        session.setCreatedAt(now);
        applyAdminSessionFields(session, request, now);
        sessionRepository.save(session);

        auditService.record(adminId, "MASTERY_SESSION_CREATED", "MASTERY_SESSION", session.getId(),
                course.getTitle() + " - Session " + session.getSessionNumber() + ": " + session.getTitle());
        return toAdminSessionDto(session, course);
    }

    @Transactional
    public AdminMasterySessionDto updateAdminSession(UUID adminId, UUID sessionId, UpsertMasterySessionRequest request) {
        MasterySession session = sessionRepository.findById(sessionId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "SESSION_NOT_FOUND", "Mastery session not found."));
        MasteryCourse course = courseRepository.findBySlug(request.courseSlug().trim())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "COURSE_NOT_FOUND", "Mastery course not found."));

        OffsetDateTime now = OffsetDateTime.now(clock.withZone(TimeConfig.IST_ZONE));
        session.setCourseId(course.getId());
        if (request.sessionNumber() != null && request.sessionNumber() > 0) {
            session.setSessionNumber(request.sessionNumber());
        }
        if (request.displayOrder() != null && request.displayOrder() > 0) {
            session.setDisplayOrder(request.displayOrder());
        }
        applyAdminSessionFields(session, request, now);
        sessionRepository.save(session);

        auditService.record(adminId, "MASTERY_SESSION_UPDATED", "MASTERY_SESSION", session.getId(),
                course.getTitle() + " - Session " + session.getSessionNumber() + ": " + session.getTitle());
        return toAdminSessionDto(session, course);
    }

    @Transactional
    public void archiveAdminSession(UUID adminId, UUID sessionId) {
        MasterySession session = sessionRepository.findById(sessionId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "SESSION_NOT_FOUND", "Mastery session not found."));
        session.setPublicationStatus(PublicationStatus.ARCHIVED);
        session.setUpdatedAt(OffsetDateTime.now(clock.withZone(TimeConfig.IST_ZONE)));
        sessionRepository.save(session);
        auditService.record(adminId, "MASTERY_SESSION_ARCHIVED", "MASTERY_SESSION", session.getId(), session.getTitle());
    }

    private void applyAdminSessionFields(MasterySession session, UpsertMasterySessionRequest request, OffsetDateTime now) {
        session.setTitle(request.title().trim());
        session.setDescription(request.description().trim());
        session.setEducationalText(request.educationalText().trim());
        session.setMediaType(request.mediaType());
        session.setThumbnailUrl(request.thumbnailUrl().trim());
        session.setVideoUrl(request.videoUrl() != null && !request.videoUrl().trim().isEmpty() ? request.videoUrl().trim() : null);
        session.setPublicationStatus(request.publicationStatus());
        session.setUpdatedAt(now);
    }

    private AdminMasterySessionDto toAdminSessionDto(MasterySession s, MasteryCourse course) {
        return new AdminMasterySessionDto(
                s.getId(),
                s.getCourseId(),
                course != null ? course.getSlug() : "",
                course != null ? course.getTitle() : "Mastery",
                s.getSessionNumber(),
                s.getTitle(),
                s.getDescription(),
                s.getEducationalText(),
                s.getMediaType(),
                s.getThumbnailUrl(),
                s.getVideoUrl(),
                s.getDisplayOrder(),
                s.getPublicationStatus(),
                s.getUpdatedAt()
        );
    }
}
