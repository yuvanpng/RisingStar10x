package com.risingstar10x.membership;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.OffsetDateTime;
import java.util.UUID;

public final class MembershipDtos {

    private MembershipDtos() {}

    public record MembershipResponse(
            UUID id,
            UUID userId,
            OffsetDateTime startAt,
            OffsetDateTime expiresAt,
            MembershipStatus status,
            long daysRemaining,
            String notes,
            OffsetDateTime createdAt
    ) {}

    public record ReactivationRequestResponse(
            UUID id,
            UUID userId,
            String userFullName,
            String userEmail,
            RequestType requestType,
            ReactivationStatus status,
            String userNote,
            String adminNote,
            OffsetDateTime reviewedAt,
            OffsetDateTime createdAt
    ) {}

    public record SubmitReactivationRequest(
            @Size(max = 500, message = "Note cannot exceed 500 characters")
            String userNote
    ) {}

    public record ReviewReactivationRequest(
            @NotNull(message = "Decision is required")
            Decision decision,
            @Min(value = 1, message = "Duration must be at least 1 day")
            @Max(value = 30, message = "Duration cannot exceed 30 days")
            Integer durationDays,
            @Size(max = 500, message = "Admin note cannot exceed 500 characters")
            String adminNote
    ) {
        public enum Decision {
            APPROVED,
            REJECTED
        }
    }

    public record GrantMembershipRequest(
            @Min(value = 1, message = "Duration must be at least 1 day")
            @Max(value = 30, message = "Duration cannot exceed 30 days")
            int durationDays,
            @Size(max = 500, message = "Notes cannot exceed 500 characters")
            String notes
    ) {}
}
