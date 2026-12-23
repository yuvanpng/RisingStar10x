package com.risingstar10x.mastery;

import com.risingstar10x.content.MediaType;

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
}
