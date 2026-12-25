package com.risingstar10x.mastery;

import com.risingstar10x.content.MediaType;
import com.risingstar10x.content.PublicationStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

public final class MasteryDtos {

    private MasteryDtos() {}

    public enum SessionUnlockStatus {
        COMPLETED,
        UNLOCKED,
        LOCKED
    }

    public record CourseSummaryDto(
            UUID id,
            String slug,
            String title,
            String description,
            String thumbnailUrl,
            int totalSessions,
            int completedSessions,
            int progressPercent
    ) {}

    public record SessionSummaryDto(
            UUID id,
            int sessionNumber,
            String title,
            String description,
            MediaType mediaType,
            String thumbnailUrl,
            SessionUnlockStatus unlockStatus,
            OffsetDateTime completedAt
    ) {}

    public record CourseDetailDto(
            UUID id,
            String slug,
            String title,
            String description,
            String thumbnailUrl,
            int totalSessions,
            int completedSessions,
            int progressPercent,
            List<SessionSummaryDto> sessions
    ) {}

    public record SessionDetailDto(
            UUID id,
            UUID courseId,
            String courseSlug,
            String courseTitle,
            int sessionNumber,
            String title,
            String description,
            String educationalText,
            MediaType mediaType,
            String thumbnailUrl,
            String videoUrl,
            SessionUnlockStatus unlockStatus,
            OffsetDateTime completedAt
    ) {}

    public record CourseProgressDto(
            UUID courseId,
            String courseSlug,
            int totalSessions,
            int completedSessions,
            int progressPercent,
            UUID nextUnlockedSessionId
    ) {}

    public record AdminMasterySessionDto(
            UUID id,
            UUID courseId,
            String courseSlug,
            String courseTitle,
            int sessionNumber,
            String title,
            String description,
            String educationalText,
            MediaType mediaType,
            String thumbnailUrl,
            String videoUrl,
            int displayOrder,
            PublicationStatus publicationStatus,
            OffsetDateTime updatedAt
    ) {}

    public record UpsertMasterySessionRequest(
            @NotBlank String courseSlug,
            Integer sessionNumber,
            @NotBlank @Size(max = 180) String title,
            @NotBlank String description,
            @NotBlank String educationalText,
            @NotNull MediaType mediaType,
            @NotBlank String thumbnailUrl,
            String videoUrl,
            Integer displayOrder,
            @NotNull PublicationStatus publicationStatus
    ) {}
}
