package com.risingstar10x.membership;

import com.risingstar10x.audit.AuditService;
import com.risingstar10x.common.dto.PageResponse;
import com.risingstar10x.common.exception.ApiException;
import com.risingstar10x.config.TimeConfig;
import com.risingstar10x.notification.NotificationService;
import com.risingstar10x.user.AccountStatus;
import com.risingstar10x.user.User;
import com.risingstar10x.user.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Duration;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

import static com.risingstar10x.membership.MembershipDtos.*;

@Service
public class MembershipService {

    public static final int MAX_DURATION_DAYS = 30;
    private static final Logger log = LoggerFactory.getLogger(MembershipService.class);

    private final MembershipRepository membershipRepository;
    private final ReactivationRequestRepository reactivationRequestRepository;
    private final UserRepository userRepository;
    private final AuditService auditService;
    private final NotificationService notificationService;
    private final Clock clock;

    public MembershipService(
            MembershipRepository membershipRepository,
            ReactivationRequestRepository reactivationRequestRepository,
            UserRepository userRepository,
            AuditService auditService,
            NotificationService notificationService,
            Clock clock
    ) {
        this.membershipRepository = membershipRepository;
        this.reactivationRequestRepository = reactivationRequestRepository;
        this.userRepository = userRepository;
        this.auditService = auditService;
        this.notificationService = notificationService;
        this.clock = clock;
    }

    @Transactional
    public MembershipResponse grantMembership(UUID userId, UUID adminId, int durationDays, String notes) {
        if (durationDays < 1 || durationDays > MAX_DURATION_DAYS) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_DURATION",
                    "Membership duration must be between 1 and " + MAX_DURATION_DAYS + " days.");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "USER_NOT_FOUND", "User not found."));

        if (!user.isEmailVerified()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "EMAIL_NOT_VERIFIED",
                    "Cannot activate membership before email verification.");
        }

        OffsetDateTime now = OffsetDateTime.now(clock).withOffsetSameInstant(TimeConfig.IST_ZONE.getRules().getOffset(clock.instant()));

        // Close any existing active memberships without deleting history
        List<Membership> activeMemberships = membershipRepository.findByUserIdAndStatus(userId, MembershipStatus.ACTIVE);
        for (Membership existing : activeMemberships) {
            existing.setStatus(MembershipStatus.EXPIRED);
            membershipRepository.save(existing);
        }

        // Expire at 23:59:59 IST on the final day of the period
        LocalDate endDate = LocalDate.now(clock).plusDays(durationDays - 1L);
        OffsetDateTime expiresAt = endDate.atTime(23, 59, 59).atZone(TimeConfig.IST_ZONE).toOffsetDateTime();

        Membership membership = new Membership();
        membership.setId(UUID.randomUUID());
        membership.setUserId(userId);
        membership.setStartAt(now);
        membership.setExpiresAt(expiresAt);
        membership.setStatus(MembershipStatus.ACTIVE);
        membership.setApprovedBy(adminId);
        membership.setNotes(notes);
        membership.setCreatedAt(now);
        membershipRepository.save(membership);

        user.setAccountStatus(AccountStatus.ACTIVE);
        user.setUpdatedAt(now);
        userRepository.save(user);

        // Close any open pending activation/reactivation requests
        List<ReactivationRequest> pendingRequests = reactivationRequestRepository.findByUserIdAndStatus(userId, ReactivationStatus.PENDING);
        for (ReactivationRequest pending : pendingRequests) {
            pending.setStatus(ReactivationStatus.APPROVED);
            pending.setReviewedBy(adminId);
            pending.setReviewedAt(now);
            pending.setAdminNote(notes != null && !notes.isBlank() ? notes : "Membership granted directly by administrator.");
            reactivationRequestRepository.save(pending);
        }

        auditService.record(adminId, "MEMBERSHIP_GRANTED", "MEMBERSHIP", membership.getId(),
                "Granted " + durationDays + " days to user " + userId);
        notificationService.notifyUser(userId, "Membership Activated",
                "Your RisingStar10x membership is now active for " + durationDays + " days.",
                "MEMBERSHIP_ACTIVE");

        return toResponse(membership, now);
    }

    @Transactional
    public void createInitialApprovalRequest(UUID userId) {
        if (reactivationRequestRepository.existsByUserIdAndStatus(userId, ReactivationStatus.PENDING)) {
            return;
        }
        OffsetDateTime now = OffsetDateTime.now(clock);
        ReactivationRequest request = new ReactivationRequest();
        request.setId(UUID.randomUUID());
        request.setUserId(userId);
        request.setRequestType(RequestType.INITIAL_ACTIVATION);
        request.setStatus(ReactivationStatus.PENDING);
        request.setUserNote("New account verified and awaiting initial admin approval.");
        request.setCreatedAt(now);
        reactivationRequestRepository.save(request);
    }

    @Transactional
    public ReactivationRequestResponse submitReactivationRequest(UUID userId, SubmitReactivationRequest dto) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "USER_NOT_FOUND", "User not found."));

        if (user.getAccountStatus() == AccountStatus.DEACTIVATED) {
            throw new ApiException(HttpStatus.FORBIDDEN, "ACCOUNT_DEACTIVATED",
                    "Deactivated accounts cannot submit reactivation requests. Please contact support.");
        }
        if (user.getAccountStatus() == AccountStatus.ACTIVE) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "ALREADY_ACTIVE",
                    "Your membership is already active.");
        }
        if (reactivationRequestRepository.existsByUserIdAndStatus(userId, ReactivationStatus.PENDING)) {
            throw new ApiException(HttpStatus.CONFLICT, "REQUEST_ALREADY_PENDING",
                    "You already have a pending activation/reactivation request.");
        }

        OffsetDateTime now = OffsetDateTime.now(clock);
        ReactivationRequest request = new ReactivationRequest();
        request.setId(UUID.randomUUID());
        request.setUserId(userId);
        request.setRequestType(RequestType.REACTIVATION);
        request.setStatus(ReactivationStatus.PENDING);
        request.setUserNote(dto != null ? dto.userNote() : null);
        request.setCreatedAt(now);
        reactivationRequestRepository.save(request);

        user.setAccountStatus(AccountStatus.REACTIVATION_PENDING);
        user.setUpdatedAt(now);
        userRepository.save(user);

        notificationService.notifyUser(userId, "Reactivation Requested",
                "Your reactivation request has been submitted and is awaiting administrator approval.",
                "REACTIVATION_PENDING");

        return toRequestResponse(request, user);
    }

    @Transactional
    public ReactivationRequestResponse reviewReactivationRequest(
            UUID requestId,
            UUID adminId,
            ReviewReactivationRequest dto
    ) {
        ReactivationRequest request = reactivationRequestRepository.findById(requestId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "REQUEST_NOT_FOUND", "Request not found."));

        if (request.getStatus() != ReactivationStatus.PENDING) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "REQUEST_ALREADY_REVIEWED",
                    "This request has already been reviewed.");
        }

        User user = userRepository.findById(request.getUserId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "USER_NOT_FOUND", "User not found."));

        if (dto.decision() == ReviewReactivationRequest.Decision.APPROVED
                && user.getAccountStatus() == AccountStatus.DEACTIVATED) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "ACCOUNT_DEACTIVATED",
                    "Deactivated accounts cannot be approved via reactivation request.");
        }

        OffsetDateTime now = OffsetDateTime.now(clock);
        request.setReviewedBy(adminId);
        request.setReviewedAt(now);
        request.setAdminNote(dto.adminNote());

        if (dto.decision() == ReviewReactivationRequest.Decision.APPROVED) {
            int days = dto.durationDays() != null ? dto.durationDays() : MAX_DURATION_DAYS;
            request.setStatus(ReactivationStatus.APPROVED);
            reactivationRequestRepository.save(request);

            grantMembership(user.getId(), adminId, days, dto.adminNote());
            auditService.record(adminId, "REACTIVATION_APPROVED", "REACTIVATION_REQUEST", request.getId(),
                    "Approved request for user " + user.getId() + " (" + days + " days)");
        } else {
            request.setStatus(ReactivationStatus.REJECTED);
            reactivationRequestRepository.save(request);

            user.setAccountStatus(AccountStatus.REJECTED);
            user.setUpdatedAt(now);
            userRepository.save(user);

            auditService.record(adminId, "REACTIVATION_REJECTED", "REACTIVATION_REQUEST", request.getId(),
                    "Rejected request for user " + user.getId() + ": " + dto.adminNote());
            notificationService.notifyUser(user.getId(), "Request Rejected",
                    "Your activation/reactivation request was not approved."
                            + (dto.adminNote() != null && !dto.adminNote().isBlank() ? " Note: " + dto.adminNote() : ""),
                    "REACTIVATION_REJECTED");
        }

        return toRequestResponse(request, user);
    }

    @Transactional(readOnly = true)
    public MembershipResponse getCurrentMembership(UUID userId) {
        OffsetDateTime now = OffsetDateTime.now(clock);
        return membershipRepository.findTopByUserIdOrderByCreatedAtDesc(userId)
                .map(m -> toResponse(m, now))
                .orElse(null);
    }

    @Transactional(readOnly = true)
    public PageResponse<MembershipResponse> getMembershipHistory(UUID userId, Pageable pageable) {
        OffsetDateTime now = OffsetDateTime.now(clock);
        return PageResponse.from(
                membershipRepository.findByUserIdOrderByCreatedAtDesc(userId, pageable)
                        .map(m -> toResponse(m, now))
        );
    }

    @Transactional(readOnly = true)
    public ReactivationRequestResponse getLatestReactivationStatus(UUID userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "USER_NOT_FOUND", "User not found."));
        return reactivationRequestRepository.findTopByUserIdOrderByCreatedAtDesc(userId)
                .map(r -> toRequestResponse(r, user))
                .orElse(null);
    }

    @Transactional(readOnly = true)
    public void requireActiveMembership(UUID userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "USER_NOT_FOUND", "User not found."));
        if (user.getAccountStatus() == AccountStatus.DEACTIVATED) {
            throw new ApiException(HttpStatus.FORBIDDEN, "ACCOUNT_DEACTIVATED", "Your account has been deactivated.");
        }
        if (user.getAccountStatus() != AccountStatus.ACTIVE) {
            throw new ApiException(HttpStatus.FORBIDDEN, "MEMBERSHIP_EXPIRED",
                    "An active membership is required to access this content.");
        }
        Membership latest = membershipRepository.findTopByUserIdOrderByCreatedAtDesc(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.FORBIDDEN, "MEMBERSHIP_EXPIRED", "No active membership found."));
        if (latest.getStatus() != MembershipStatus.ACTIVE || !latest.getExpiresAt().isAfter(OffsetDateTime.now(clock))) {
            throw new ApiException(HttpStatus.FORBIDDEN, "MEMBERSHIP_EXPIRED", "Your membership has expired.");
        }
    }

    /**
     * Scheduled job running every 15 minutes in Asia/Kolkata to expire overdue memberships.
     */
    @Scheduled(cron = "0 */15 * * * *", zone = "Asia/Kolkata")
    @Transactional
    public int expireDueMemberships() {
        OffsetDateTime now = OffsetDateTime.now(clock);
        List<Membership> overdue = membershipRepository.findByStatusAndExpiresAtLessThanEqual(MembershipStatus.ACTIVE, now);
        int count = 0;
        for (Membership membership : overdue) {
            membership.setStatus(MembershipStatus.EXPIRED);
            membershipRepository.save(membership);

            userRepository.findById(membership.getUserId()).ifPresent(user -> {
                if (user.getAccountStatus() == AccountStatus.ACTIVE) {
                    user.setAccountStatus(AccountStatus.EXPIRED);
                    user.setUpdatedAt(now);
                    userRepository.save(user);
                    notificationService.notifyUser(user.getId(), "Membership Expired",
                            "Your 30-day membership has expired. Submit a reactivation request to regain access.",
                            "MEMBERSHIP_EXPIRED");
                }
            });
            count++;
        }
        if (count > 0) {
            log.info("Expired {} overdue memberships", count);
        }
        return count;
    }

    private MembershipResponse toResponse(Membership m, OffsetDateTime now) {
        long days = 0;
        if (m.getStatus() == MembershipStatus.ACTIVE && m.getExpiresAt().isAfter(now)) {
            days = Math.max(1, Duration.between(now, m.getExpiresAt()).toDays() + 1);
        }
        return new MembershipResponse(
                m.getId(),
                m.getUserId(),
                m.getStartAt(),
                m.getExpiresAt(),
                m.getStatus(),
                days,
                m.getNotes(),
                m.getCreatedAt()
        );
    }

    public ReactivationRequestResponse toRequestResponse(ReactivationRequest r, User user) {
        return new ReactivationRequestResponse(
                r.getId(),
                r.getUserId(),
                user != null ? user.getFullName() : "",
                user != null ? user.getEmail() : "",
                r.getRequestType(),
                r.getStatus(),
                r.getUserNote(),
                r.getAdminNote(),
                r.getReviewedAt(),
                r.getCreatedAt()
        );
    }
}
