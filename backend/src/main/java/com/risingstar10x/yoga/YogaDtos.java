package com.risingstar10x.yoga;

import com.risingstar10x.content.MediaType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.UUID;

public final class YogaDtos {

    private YogaDtos() {}

    public enum SessionEligibilityState {
        AVAILABLE,
        PENDING,
        COMPLETED,
        NOT_AVAILABLE
    }

    public record YogaSessionCardDto(
            UUID scheduleId,
            LocalDate sessionDate,
            String weekdayName,
            String title,
            String description,
            String educationalText,
            MediaType mediaType,
            String thumbnailUrl,
            String videoUrl,
            SessionEligibilityState state,
            OffsetDateTime completedAt
    ) {}

    public record YogaTodayResponse(
            LocalDate businessDateIst,
            YogaSessionCardDto todaySession,
            YogaSessionCardDto yesterdayPendingSession
    ) {}

    public record CompleteYogaRequest(
            @NotNull(message = "Session date is required")
            LocalDate sessionDate
    ) {}

    public record YogaLogDto(
            UUID id,
            LocalDate sessionDate,
            String weekdayName,
            String title,
            String status,
            OffsetDateTime completedAt
    ) {}

    public record YogaWeekdayTitleDto(
            short weekday,
            String title
    ) {}

    public record UpdateYogaScheduleRequest(
            @NotBlank @Size(max = 160) String title,
            @NotBlank String description,
            @NotBlank String educationalText,
            @NotNull MediaType mediaType,
            @NotBlank String thumbnailUrl,
            String videoUrl
    ) {}
}
