package com.risingstar10x.habit;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

public final class HabitDtos {

    private HabitDtos() {}

    public record HabitAdminDto(
            UUID id,
            String title,
            String description,
            HabitOccurrenceType occurrenceType,
            List<Integer> specificDays,
            Integer targetPerWeek,
            int displayOrder,
            boolean active,
            OffsetDateTime updatedAt
    ) {}

    public record CreateOrUpdateHabitRequest(
            @NotBlank @Size(max = 160) String title,
            @Size(max = 400) String description,
            @NotNull HabitOccurrenceType occurrenceType,
            List<Integer> specificDays,
            Integer targetPerWeek,
            Integer displayOrder,
            Boolean active
    ) {}

    public record TodayHabitItemDto(
            UUID id,
            String title,
            String description,
            HabitOccurrenceType occurrenceType,
            List<Integer> specificDays,
            Integer targetPerWeek,
            boolean scheduledToday,
            boolean completedToday,
            int completedThisWeek,
            int weeklyTarget
    ) {}

    public record ToggleHabitResponse(
            UUID habitId,
            String date,
            boolean completedToday,
            int completedThisWeek,
            int weeklyTarget
    ) {}

    public record AdminUserHabitProgressDto(
            UUID habitId,
            String title,
            HabitOccurrenceType occurrenceType,
            List<Integer> specificDays,
            Integer targetPerWeek,
            boolean active,
            boolean scheduledToday,
            boolean completedToday,
            int completedThisWeek,
            int weeklyTarget,
            List<Boolean> weekDayStatuses
    ) {}
}
