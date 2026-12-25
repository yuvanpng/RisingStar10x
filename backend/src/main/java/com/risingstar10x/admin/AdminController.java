package com.risingstar10x.admin;

import com.risingstar10x.audit.AuditLog;
import com.risingstar10x.audit.AuditLogRepository;
import com.risingstar10x.audit.AuditService;
import com.risingstar10x.common.dto.PageResponse;
import com.risingstar10x.common.exception.ApiException;
import com.risingstar10x.habit.HabitDtos.AdminUserHabitProgressDto;
import com.risingstar10x.habit.HabitService;
import com.risingstar10x.mastery.MasteryCourseRepository;
import com.risingstar10x.mastery.MasteryDtos.CourseSummaryDto;
import com.risingstar10x.mastery.MasteryProgressRepository;
import com.risingstar10x.mastery.MasteryService;
import com.risingstar10x.membership.*;
import com.risingstar10x.notification.NotificationService;
import com.risingstar10x.security.AuthenticatedUser;
import com.risingstar10x.user.*;
import com.risingstar10x.user.CoachApDtos.*;
import com.risingstar10x.yoga.YogaDtos.YogaLogDto;
import com.risingstar10x.yoga.YogaLogRepository;
import com.risingstar10x.yoga.YogaService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Clock;
import java.time.OffsetDateTime;
import java.util.UUID;

import static com.risingstar10x.membership.MembershipDtos.*;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final UserRepository userRepository;
    private final MembershipService membershipService;
    private final MembershipRepository membershipRepository;
    private final ReactivationRequestRepository reactivationRequestRepository;
    private final AuditLogRepository auditLogRepository;
    private final AuditService auditService;
    private final NotificationService notificationService;
    private final YogaLogRepository yogaLogRepository;
    private final YogaService yogaService;
    private final MasteryCourseRepository masteryCourseRepository;
    private final MasteryProgressRepository masteryProgressRepository;
    private final MasteryService masteryService;
    private final CoachApRepository coachApRepository;
    private final RoleRepository roleRepository;
    private final HabitService habitService;
    private final Clock clock;

    public AdminController(
            UserRepository userRepository,
            MembershipService membershipService,
            MembershipRepository membershipRepository,
            ReactivationRequestRepository reactivationRequestRepository,
            AuditLogRepository auditLogRepository,
            AuditService auditService,
            NotificationService notificationService,
            YogaLogRepository yogaLogRepository,
            YogaService yogaService,
            MasteryCourseRepository masteryCourseRepository,
            MasteryProgressRepository masteryProgressRepository,
            MasteryService masteryService,
            CoachApRepository coachApRepository,
            RoleRepository roleRepository,
            HabitService habitService,
            Clock clock
    ) {
        this.userRepository = userRepository;
        this.membershipService = membershipService;
        this.membershipRepository = membershipRepository;
        this.reactivationRequestRepository = reactivationRequestRepository;
        this.auditLogRepository = auditLogRepository;
        this.auditService = auditService;
        this.notificationService = notificationService;
        this.yogaLogRepository = yogaLogRepository;
        this.yogaService = yogaService;
        this.masteryCourseRepository = masteryCourseRepository;
        this.masteryProgressRepository = masteryProgressRepository;
        this.masteryService = masteryService;
        this.coachApRepository = coachApRepository;
        this.roleRepository = roleRepository;
        this.habitService = habitService;
        this.clock = clock;
    }

    public record AdminOverviewResponse(
            long totalUsers,
            long activeUsers,
            long expiredUsers,
            long pendingVerificationUsers,
            long pendingApprovalUsers,
            long reactivationPendingUsers,
            long deactivatedUsers,
            long pendingRequests,
            long totalMasteryCourses,
            long totalLearningCompletions
    ) {}

    public record AdminUserProgressResponse(
            UserProfileResponse profile,
            MembershipResponse currentMembership,
            java.util.List<MembershipResponse> membershipHistory,
            java.util.List<YogaLogDto> recentYogaLogs,
            java.util.List<CourseSummaryDto> masteryProgress,
            java.util.List<AdminUserHabitProgressDto> habitProgress
    ) {}

    public record SendNotificationRequest(
            @NotNull UUID userId,
            @NotBlank @Size(max = 160) String title,
            @NotBlank @Size(max = 1000) String message
    ) {}

    public record UpdateUserStatusRequest(
            @NotNull AccountStatus status,
            @Size(max = 500) String reason
    ) {}

    public record UpdateUserRequest(
            @NotBlank @Size(max = 120) String fullName,
            @Size(max = 120) String coachName,
            @Size(max = 120) String apName,
            @NotEmpty java.util.List<RoleName> roles
    ) {}

    public record AdminUserDetailResponse(
            UserProfileResponse profile,
            MembershipResponse currentMembership,
            PageResponse<MembershipResponse> membershipHistory
    ) {}

    @GetMapping("/dashboard")
    public ResponseEntity<AdminOverviewResponse> getDashboard() {
        long totalCompletions = yogaLogRepository.count() + masteryProgressRepository.count();
        return ResponseEntity.ok(new AdminOverviewResponse(
                userRepository.count(),
                userRepository.countByAccountStatus(AccountStatus.ACTIVE),
                userRepository.countByAccountStatus(AccountStatus.EXPIRED),
                userRepository.countByAccountStatus(AccountStatus.PENDING_VERIFICATION),
                userRepository.countByAccountStatus(AccountStatus.PENDING_APPROVAL),
                userRepository.countByAccountStatus(AccountStatus.REACTIVATION_PENDING),
                userRepository.countByAccountStatus(AccountStatus.DEACTIVATED),
                reactivationRequestRepository.countByStatus(ReactivationStatus.PENDING),
                masteryCourseRepository.count(),
                totalCompletions
        ));
    }

    @GetMapping("/users")
    public ResponseEntity<PageResponse<UserProfileResponse>> listUsers(
            @RequestParam(required = false) AccountStatus status,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        int safePage = Math.max(0, page);
        int safeSize = Math.max(1, Math.min(size, 50));
        Page<UserProfileResponse> result = userRepository.searchUsers(
                status,
                search != null ? search.trim() : null,
                PageRequest.of(safePage, safeSize, Sort.by(Sort.Direction.DESC, "createdAt"))
        ).map(UserProfileResponse::from);
        return ResponseEntity.ok(PageResponse.from(result));
    }

    @GetMapping("/users/{userId}")
    public ResponseEntity<AdminUserDetailResponse> getUserDetail(@PathVariable UUID userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "USER_NOT_FOUND", "User not found."));
        return ResponseEntity.ok(new AdminUserDetailResponse(
                UserProfileResponse.from(user),
                membershipService.getCurrentMembership(userId),
                membershipService.getMembershipHistory(userId, PageRequest.of(0, 20))
        ));
    }

    @PutMapping("/users/{userId}")
    @Transactional
    public ResponseEntity<UserProfileResponse> updateUser(
            @AuthenticationPrincipal AuthenticatedUser admin,
            @PathVariable UUID userId,
            @Valid @RequestBody UpdateUserRequest request
    ) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "USER_NOT_FOUND", "User not found."));

        if (userId.equals(admin.userId()) && !request.roles().contains(RoleName.ROLE_ADMIN)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "SELF_DEMOTION_BLOCKED",
                    "Administrators cannot remove their own admin role.");
        }

        String resolvedCoach = null;
        if (request.coachName() != null && !request.coachName().isBlank()) {
            String cleanCoach = request.coachName().trim();
            resolvedCoach = coachApRepository.findByEntryTypeAndNameIgnoreCase(CoachApType.COACH, cleanCoach)
                    .map(CoachApEntry::getName)
                    .orElseGet(() -> {
                        if (user.getCoachName() != null && cleanCoach.equalsIgnoreCase(user.getCoachName())) {
                            return user.getCoachName();
                        }
                        throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_COACH",
                                "Please select a valid Coach from the list.");
                    });
        }

        String resolvedAp = null;
        if (request.apName() != null && !request.apName().isBlank()) {
            String cleanAp = request.apName().trim();
            resolvedAp = coachApRepository.findByEntryTypeAndNameIgnoreCase(CoachApType.AP, cleanAp)
                    .map(CoachApEntry::getName)
                    .orElseGet(() -> {
                        if (user.getApName() != null && cleanAp.equalsIgnoreCase(user.getApName())) {
                            return user.getApName();
                        }
                        throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_AP",
                                "Please select a valid AP from the list.");
                    });
        }

        java.util.Set<Role> resolvedRoles = new java.util.HashSet<>();
        for (RoleName roleName : request.roles()) {
            Role role = roleRepository.findByName(roleName)
                    .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "INVALID_ROLE",
                            "Role not found: " + roleName));
            resolvedRoles.add(role);
        }

        user.setFullName(request.fullName().trim());
        user.setCoachName(resolvedCoach);
        user.setApName(resolvedAp);
        user.setRoles(resolvedRoles);
        user.setUpdatedAt(OffsetDateTime.now(clock));
        userRepository.save(user);

        String roleSummary = resolvedRoles.stream()
                .map(r -> r.getName().name())
                .sorted()
                .collect(java.util.stream.Collectors.joining(", "));
        auditService.record(admin.userId(), "USER_UPDATED", "USER", userId,
                "Updated profile/roles (" + roleSummary + ")");

        return ResponseEntity.ok(UserProfileResponse.from(user));
    }

    @PatchMapping("/users/{userId}/status")
    @Transactional
    public ResponseEntity<UserProfileResponse> updateUserStatus(
            @AuthenticationPrincipal AuthenticatedUser admin,
            @PathVariable UUID userId,
            @Valid @RequestBody UpdateUserStatusRequest request
    ) {
        if (userId.equals(admin.userId()) && request.status() == AccountStatus.DEACTIVATED) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "SELF_DEACTIVATION_BLOCKED",
                    "Administrators cannot deactivate their own account.");
        }
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "USER_NOT_FOUND", "User not found."));

        OffsetDateTime now = OffsetDateTime.now(clock);
        if (request.status() == AccountStatus.DEACTIVATED) {
            user.setAccountStatus(AccountStatus.DEACTIVATED);
            user.setUpdatedAt(now);
            userRepository.save(user);

            membershipRepository.findByUserIdAndStatus(userId, MembershipStatus.ACTIVE).forEach(m -> {
                m.setStatus(MembershipStatus.DEACTIVATED);
                membershipRepository.save(m);
            });

            auditService.record(admin.userId(), "USER_DEACTIVATED", "USER", userId, request.reason());
            notificationService.notifyUser(userId, "Account Deactivated",
                    "Your account has been deactivated by an administrator.", "ACCOUNT_DEACTIVATED");
        } else if (request.status() == AccountStatus.ACTIVE) {
            membershipService.grantMembership(userId, admin.userId(), MembershipService.MAX_DURATION_DAYS, request.reason());
            user = userRepository.findById(userId).orElseThrow();
        } else {
            throw new ApiException(HttpStatus.BAD_REQUEST, "UNSUPPORTED_STATUS_CHANGE",
                    "Use membership or reactivation endpoints for other status transitions.");
        }

        return ResponseEntity.ok(UserProfileResponse.from(user));
    }

    @PostMapping("/users/{userId}/membership")
    public ResponseEntity<MembershipResponse> grantMembership(
            @AuthenticationPrincipal AuthenticatedUser admin,
            @PathVariable UUID userId,
            @Valid @RequestBody GrantMembershipRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(membershipService.grantMembership(userId, admin.userId(), request.durationDays(), request.notes()));
    }

    @GetMapping("/reactivations")
    public ResponseEntity<PageResponse<ReactivationRequestResponse>> listReactivations(
            @RequestParam(required = false) ReactivationStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        int safePage = Math.max(0, page);
        int safeSize = Math.max(1, Math.min(size, 50));
        PageRequest pageable = PageRequest.of(safePage, safeSize);
        Page<ReactivationRequest> requests = status != null
                ? reactivationRequestRepository.findByStatusOrderByCreatedAtAsc(status, pageable)
                : reactivationRequestRepository.findAllByOrderByCreatedAtDesc(pageable);

        java.util.Set<UUID> userIds = requests.getContent().stream()
                .map(ReactivationRequest::getUserId)
                .collect(java.util.stream.Collectors.toSet());
        java.util.Map<UUID, User> usersById = userRepository.findAllById(userIds).stream()
                .collect(java.util.stream.Collectors.toMap(User::getId, u -> u));

        return ResponseEntity.ok(PageResponse.from(requests.map(r ->
                membershipService.toRequestResponse(r, usersById.get(r.getUserId()))
        )));
    }

    @PatchMapping("/reactivations/{requestId}")
    public ResponseEntity<ReactivationRequestResponse> reviewReactivation(
            @AuthenticationPrincipal AuthenticatedUser admin,
            @PathVariable UUID requestId,
            @Valid @RequestBody ReviewReactivationRequest request
    ) {
        return ResponseEntity.ok(membershipService.reviewReactivationRequest(requestId, admin.userId(), request));
    }

    @GetMapping("/audit-logs")
    public ResponseEntity<PageResponse<AuditLog>> listAuditLogs(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        int safePage = Math.max(0, page);
        int safeSize = Math.max(1, Math.min(size, 50));
        return ResponseEntity.ok(PageResponse.from(
                auditLogRepository.findAllByOrderByCreatedAtDesc(PageRequest.of(safePage, safeSize))
        ));
    }

    @GetMapping("/users/{userId}/progress")
    public ResponseEntity<AdminUserProgressResponse> getUserProgress(@PathVariable UUID userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "USER_NOT_FOUND", "User not found."));

        java.util.List<YogaLogDto> yogaLogs = yogaService.getHistoryForAdmin(userId, PageRequest.of(0, 10)).content();
        java.util.List<CourseSummaryDto> mastery = masteryService.listCoursesForAdmin(userId);
        java.util.List<AdminUserHabitProgressDto> habitProgress = habitService.getUserHabitProgressForAdmin(userId);

        return ResponseEntity.ok(new AdminUserProgressResponse(
                UserProfileResponse.from(user),
                membershipService.getCurrentMembership(userId),
                membershipService.getMembershipHistory(userId, PageRequest.of(0, 10)).content(),
                yogaLogs,
                mastery,
                habitProgress
        ));
    }

    @PostMapping("/notifications")
    @Transactional
    public ResponseEntity<Void> sendNotification(
            @AuthenticationPrincipal AuthenticatedUser admin,
            @Valid @RequestBody SendNotificationRequest request
    ) {
        userRepository.findById(request.userId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "USER_NOT_FOUND", "User not found."));
        notificationService.notifyUser(request.userId(), request.title().trim(), request.message().trim(), "ADMIN_MESSAGE");
        auditService.record(admin.userId(), "NOTIFICATION_SENT", "USER", request.userId(), request.title().trim());
        return ResponseEntity.status(HttpStatus.CREATED).build();
    }

    @DeleteMapping("/users/{userId}")
    @Transactional
    public ResponseEntity<Void> deleteUser(
            @AuthenticationPrincipal AuthenticatedUser admin,
            @PathVariable UUID userId
    ) {
        if (userId.equals(admin.userId())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "SELF_DELETE_BLOCKED",
                    "Administrators cannot delete their own account.");
        }
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "USER_NOT_FOUND", "User not found."));

        boolean isAdmin = user.getRoles().stream().anyMatch(r -> r.getName() == RoleName.ROLE_ADMIN);
        if (isAdmin) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "ADMIN_DELETE_BLOCKED",
                    "Administrator accounts cannot be deleted.");
        }

        String deletedEmail = user.getEmail();
        userRepository.delete(user);
        userRepository.flush();

        auditService.record(admin.userId(), "USER_DELETED", "USER", userId, deletedEmail);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/coaches-aps")
    public ResponseEntity<CoachApOptionsResponse> listCoachesAndAps() {
        var coaches = coachApRepository.findByEntryTypeOrderByNameAsc(CoachApType.COACH).stream()
                .map(CoachApItem::from)
                .toList();
        var aps = coachApRepository.findByEntryTypeOrderByNameAsc(CoachApType.AP).stream()
                .map(CoachApItem::from)
                .toList();
        return ResponseEntity.ok(new CoachApOptionsResponse(coaches, aps));
    }

    @PostMapping("/coaches-aps")
    @Transactional
    public ResponseEntity<CoachApItem> createCoachOrAp(
            @AuthenticationPrincipal AuthenticatedUser admin,
            @Valid @RequestBody CreateCoachApRequest request
    ) {
        String cleanName = request.name().trim();
        if (coachApRepository.existsByEntryTypeAndNameIgnoreCase(request.type(), cleanName)) {
            String label = request.type() == CoachApType.COACH ? "Coach" : "AP";
            throw new ApiException(HttpStatus.CONFLICT, "COACH_AP_EXISTS",
                    label + " \"" + cleanName + "\" already exists.");
        }

        CoachApEntry entry = new CoachApEntry();
        entry.setId(UUID.randomUUID());
        entry.setEntryType(request.type());
        entry.setName(cleanName);
        entry.setCreatedAt(OffsetDateTime.now(clock));
        coachApRepository.save(entry);

        auditService.record(admin.userId(), "COACH_AP_ADDED", request.type().name(), entry.getId(), cleanName);
        return ResponseEntity.status(HttpStatus.CREATED).body(CoachApItem.from(entry));
    }

    @DeleteMapping("/coaches-aps/{id}")
    @Transactional
    public ResponseEntity<Void> deleteCoachOrAp(
            @AuthenticationPrincipal AuthenticatedUser admin,
            @PathVariable UUID id
    ) {
        CoachApEntry entry = coachApRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "COACH_AP_NOT_FOUND", "Entry not found."));
        String name = entry.getName();
        CoachApType type = entry.getEntryType();
        coachApRepository.delete(entry);
        auditService.record(admin.userId(), "COACH_AP_DELETED", type.name(), id, name);
        return ResponseEntity.noContent().build();
    }
}
